import type { Editor } from "@tiptap/core";
import { type ReactNode, type RefObject, useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";

import {
  filterSlashItems,
  isColorSlashItem,
  runSlashCommand,
  SLASH_CATEGORIES,
  slashCategoryOf,
  type SlashCategory,
  type SlashHandlers,
  type SlashItem,
} from "@gogum4/editor-core";
import type { AnchorRect } from "@gogum4/editor-schema/menuPosition";
import { useEditorStrings } from "../context";
import { Icon, type IconName } from "../icons/Icon";
import { slashHint, slashIcon } from "../icons/slashIcons";
import { SHORTCUTS, withShortcut } from "../lib/shortcut";
import { chainOf } from "../parts/chain";
import { ColorPanel } from "../parts/ColorPanel";
import { anchorOf, FloatingPanel } from "../parts/FloatingPanel";
import { LinkForm } from "../parts/LinkForm";
import { useListNav } from "../parts/useListNav";

type MarkName = "bold" | "italic" | "strike" | "underline" | "code" | "highlight";

/** 서식 막대의 글자 서식 단추: 스키마에 그 마크가 있어야 보인다. */
const MARKS: ReadonlyArray<{ name: MarkName; icon: IconName; toggle: string }> = [
  { name: "bold", icon: "bold", toggle: "toggleBold" },
  { name: "italic", icon: "italic", toggle: "toggleItalic" },
  { name: "strike", icon: "strike", toggle: "toggleStrike" },
  { name: "underline", icon: "underline", toggle: "toggleUnderline" },
  { name: "code", icon: "code", toggle: "toggleCode" },
  { name: "highlight", icon: "highlight", toggle: "toggleHighlight" },
];

/** 막대에 바로 놓는 블록(슬래시 항목 id). 나머지는 "삽입" 메뉴에 들어간다. */
const BLOCK_BUTTONS: ReadonlyArray<{ id: string; icon: IconName; node: string }> = [
  { id: "bulletList", icon: "bulletList", node: "bulletList" },
  { id: "orderedList", icon: "orderedList", node: "orderedList" },
  { id: "taskList", icon: "taskList", node: "taskList" },
  { id: "blockquote", icon: "quote", node: "blockquote" },
];

/** 문단 정렬 단추(슬래시 항목 id → `textAlign` 값). 정렬 항목이 없으면 보이지 않는다. */
const ALIGN_BUTTONS: ReadonlyArray<{ id: string; icon: IconName; value: "left" | "center" | "right" }> = [
  { id: "alignLeft", icon: "alignLeft", value: "left" },
  { id: "alignCenter", icon: "alignCenter", value: "center" },
  { id: "alignRight", icon: "alignRight", value: "right" },
];

/** 블록 종류 선택에 들어가는 항목. */
const BLOCK_TYPES = ["paragraph", "heading1", "heading2", "heading3"] as const;
/** 막대에 이미 있어서 "삽입" 메뉴에서는 뺀다. */
const IN_BAR = new Set<string>([...BLOCK_TYPES, ...BLOCK_BUTTONS.map((button) => button.id), ...ALIGN_BUTTONS.map((button) => button.id)]);

type PopupKind = "block" | "insert" | "link" | "color";

/** `/` 메뉴 확장이 가진 항목과 앱의 동작. 막대는 슬래시 메뉴와 **같은 항목·같은 동작**을 쓴다(앱이 더한 항목도 그대로 보인다). */
function slashConfig(editor: Editor): { items: readonly SlashItem[]; handlers: SlashHandlers } | null {
  const extension = editor.extensionManager.extensions.find((candidate) => candidate.name === "slashCommand");
  const options = extension?.options as { items?: readonly SlashItem[]; handlers?: SlashHandlers } | undefined;
  return options?.items ? { items: options.items, handlers: options.handlers ?? {} } : null;
}

/** 지금 커서가 있는 블록의 종류(슬래시 항목 id). 알 수 없으면(카드·임베드 같은 노드 선택 등) "". */
function currentBlockType(editor: Editor): string {
  for (let level = 1; level <= 6; level += 1) if (editor.isActive("heading", { level })) return `heading${level}`;
  if (editor.isActive("codeBlock")) return "codeBlock";
  return editor.isActive("paragraph") ? "paragraph" : "";
}

/** `editor.can()`의 undo·redo가 지금 실행될 수 있는가. */
function canRun(editor: Editor, command: "undo" | "redo"): boolean {
  const can = editor.can() as unknown as Record<string, (() => boolean) | undefined>;
  return can[command]?.() ?? false;
}

/**
 * 에디터 위에 늘 보이는 서식 막대: 실행 취소·다시 실행, 블록 종류(제목 크기를 미리 보여 주는 목록), 굵게·기울임·취소선·밑줄·코드·하이라이트,
 * 글자색·링크, 문단 정렬, 목록·체크리스트·인용, "삽입" 메뉴(찾기 칸·분류 구역·키보드 탐색).
 * "삽입"은 `/` 메뉴의 나머지 항목(표·이미지·코드 블록·수식·콜아웃 …, 앱이 더한 항목 포함)을 마우스로 고르게 한다 — 슬래시 메뉴를 모르는 사람을 위한 것이다.
 * 스키마에 없는 서식·블록의 단추는 보이지 않는다. 눌러도 에디터의 선택이 풀리지 않게 mousedown을 막는다.
 * 막대가 좁아 가로로 넘치면 넘친 쪽 끝에 옅은 그늘이 보인다.
 * 에디터 바로 위에 둔다: `<FixedToolbar editor={editor} />`. 위치는 `position: sticky`라 스크롤하는 칸 안에서 위에 붙는다.
 */
export function FixedToolbar({ editor }: { editor: Editor | null }) {
  const strings = useEditorStrings();
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  /** 열린 패널과 그 패널을 붙일 단추의 화면 위치. 막대가 가로로 스크롤되는 칸이라 패널을 막대 안에 두면 잘려서, 단추 위치에서 `fixed`로 띄운다. */
  const [popup, setPopup] = useState<{ kind: PopupKind; anchor: AnchorRect } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [fade, setFade] = useState({ left: false, right: false });
  const shown = editor !== null && editor.isEditable;

  useEffect(() => {
    if (!editor) return;
    editor.on("selectionUpdate", refresh);
    editor.on("transaction", refresh);
    editor.on("update", refresh);
    return () => {
      editor.off("selectionUpdate", refresh);
      editor.off("transaction", refresh);
      editor.off("update", refresh);
    };
  }, [editor]);

  // 가로로 넘치는 쪽 끝에 그늘을 보인다.
  useLayoutEffect(() => {
    const element = scrollRef.current;
    if (!element) return;
    const measure = () => {
      const left = element.scrollLeft > 1;
      const right = element.scrollLeft + element.clientWidth < element.scrollWidth - 1;
      setFade((previous) => (previous.left === left && previous.right === right ? previous : { left, right }));
    };
    measure();
    element.addEventListener("scroll", measure, { passive: true });
    window.addEventListener("resize", measure);
    return () => {
      element.removeEventListener("scroll", measure);
      window.removeEventListener("resize", measure);
    };
  }, [shown]);

  if (!editor || !editor.isEditable) return null;

  const config = slashConfig(editor);
  const labelOf = (item: SlashItem) => strings.slash.items[item.id]?.label ?? item.label;
  const itemById = (id: string) => config?.items.find((item) => item.id === id);
  const run = (id: string) => {
    if (!config) return;
    // 줄에 입력한 `/검색어`가 없으므로 지울 범위는 비어 있다.
    const { from } = editor.state.selection;
    runSlashCommand(editor, { from, to: from }, id, config.handlers);
  };
  const hasMark = (name: string) => editor.schema.marks[name] !== undefined;
  const hasNode = (name: string) => editor.schema.nodes[name] !== undefined;
  const inCode = editor.isActive("codeBlock");
  const blockTypes = BLOCK_TYPES.filter((id) => itemById(id));
  const blockValue = currentBlockType(editor);
  const insertItems = (config?.items ?? []).filter((item) => !IN_BAR.has(item.id));
  const aligns = ALIGN_BUTTONS.filter((button) => itemById(button.id));
  const activeAlign = ALIGN_BUTTONS.find((button) => button.value !== "left" && editor.isActive({ textAlign: button.value }))?.value ?? "left";

  const toggle = (kind: PopupKind, target: Element) => setPopup((current) => (current?.kind === kind ? null : { kind, anchor: anchorOf(target) }));
  const close = () => setPopup(null);
  const closeAndFocus = () => {
    setPopup(null);
    editor.commands.focus();
  };
  const currentItem = blockValue !== "" ? itemById(blockValue) : undefined;
  const currentBlockLabel = currentItem ? labelOf(currentItem) : "—";

  const iconButton = (props: { title: string; label?: string; icon: IconName; action: string; pressed?: boolean; disabled?: boolean; onClick: (target: Element) => void }): ReactNode => (
    <button
      type="button"
      title={props.title}
      aria-label={props.label ?? props.title}
      aria-pressed={props.pressed}
      disabled={props.disabled}
      data-action={props.action}
      onClick={(event) => props.onClick(event.currentTarget)}
    >
      <Icon name={props.icon} />
    </button>
  );

  return (
    <div
      ref={rootRef}
      role="toolbar"
      aria-label={strings.fixed.toolbar}
      data-testid="fixed-toolbar"
      className="fixed-toolbar"
      data-fade-left={fade.left || undefined}
      data-fade-right={fade.right || undefined}
      onMouseDown={(event) => {
        // 찾기 칸은 포커스를 받아야 하므로 막지 않는다.
        if (!(event.target instanceof HTMLInputElement)) event.preventDefault();
      }}
    >
      <div ref={scrollRef} className="fixed-toolbar-scroll">
        {iconButton({ title: withShortcut(strings.fixed.undo, SHORTCUTS.undo), label: strings.fixed.undo, icon: "undo", action: "undo", disabled: !canRun(editor, "undo"), onClick: () => chainOf(editor).undo?.().run() })}
        {iconButton({ title: withShortcut(strings.fixed.redo, SHORTCUTS.redo), label: strings.fixed.redo, icon: "redo", action: "redo", disabled: !canRun(editor, "redo"), onClick: () => chainOf(editor).redo?.().run() })}
        <span className="fixed-toolbar-sep" aria-hidden />
        {blockTypes.length > 0 && (
          <button
            type="button"
            className="fixed-toolbar-block"
            title={strings.fixed.blockType}
            aria-label={`${strings.fixed.blockType}: ${currentBlockLabel}`}
            aria-haspopup="listbox"
            aria-expanded={popup?.kind === "block"}
            data-action="block-type"
            data-value={blockValue}
            disabled={inCode}
            onClick={(event) => toggle("block", event.currentTarget)}
          >
            <span className="fixed-toolbar-block-label">{currentBlockLabel}</span>
            <Icon name="chevronDown" size={14} />
          </button>
        )}
        <span className="fixed-toolbar-sep" aria-hidden />
        {MARKS.filter((mark) => hasMark(mark.name)).map((mark) => (
          <button
            key={mark.name}
            type="button"
            title={withShortcut(strings.selection.marks[mark.name], SHORTCUTS[mark.name])}
            aria-label={strings.selection.marks[mark.name]}
            aria-pressed={editor.isActive(mark.name)}
            disabled={inCode && mark.name !== "code"}
            data-mark={mark.name}
            onClick={() => chainOf(editor)[mark.toggle]?.().run()}
          >
            <Icon name={mark.icon} />
          </button>
        ))}
        {hasMark("textColor") &&
          iconButton({
            title: strings.selection.textColor,
            icon: "textColor",
            action: "color",
            disabled: inCode,
            pressed: popup?.kind === "color" ? true : undefined,
            onClick: (target) => toggle("color", target),
          })}
        {hasMark("link") &&
          iconButton({
            title: strings.selection.link,
            icon: "link",
            action: "link",
            disabled: inCode,
            pressed: editor.isActive("link"),
            onClick: (target) => toggle("link", target),
          })}
        {aligns.length > 0 && <span className="fixed-toolbar-sep" aria-hidden />}
        {aligns.map((align) => {
          const item = itemById(align.id)!;
          return (
            <button
              key={align.id}
              type="button"
              title={withShortcut(labelOf(item), SHORTCUTS[align.id])}
              aria-label={labelOf(item)}
              aria-pressed={activeAlign === align.value}
              disabled={inCode}
              data-align={align.value}
              onClick={() => run(align.id)}
            >
              <Icon name={align.icon} />
            </button>
          );
        })}
        <span className="fixed-toolbar-sep" aria-hidden />
        {BLOCK_BUTTONS.filter((blockButton) => hasNode(blockButton.node) && itemById(blockButton.id)).map((blockButton) => (
          <button
            key={blockButton.id}
            type="button"
            title={withShortcut(labelOf(itemById(blockButton.id)!), SHORTCUTS[blockButton.id])}
            aria-label={labelOf(itemById(blockButton.id)!)}
            aria-pressed={editor.isActive(blockButton.node)}
            data-block={blockButton.id}
            onClick={() => run(blockButton.id)}
          >
            <Icon name={blockButton.icon} />
          </button>
        ))}
        {insertItems.length > 0 && (
          <button
            type="button"
            className="fixed-toolbar-insert-button"
            aria-haspopup="menu"
            aria-expanded={popup?.kind === "insert"}
            data-action="insert"
            onClick={(event) => toggle("insert", event.currentTarget)}
          >
            <Icon name="plus" size={14} />
            {strings.fixed.insert}
          </button>
        )}
      </div>
      <span className="fixed-toolbar-fade" data-side="left" aria-hidden />
      <span className="fixed-toolbar-fade" data-side="right" aria-hidden />

      {popup?.kind === "block" && (
        <BlockTypeMenu
          anchor={popup.anchor}
          options={blockTypes.map((id) => ({ id, label: labelOf(itemById(id)!), hint: slashHint(id) }))}
          current={blockValue}
          label={strings.fixed.blockType}
          insideRefs={[rootRef]}
          onClose={close}
          onPick={(id) => {
            close();
            run(id);
            editor.commands.focus();
          }}
          onEscape={closeAndFocus}
        />
      )}
      {popup?.kind === "insert" && (
        <InsertMenu
          anchor={popup.anchor}
          items={insertItems}
          labelOf={labelOf}
          descriptionOf={(item) => strings.slash.items[item.id]?.description ?? item.description}
          categories={strings.slash.categories}
          label={strings.fixed.insertMenu}
          filterLabel={strings.fixed.filterLabel}
          filterPlaceholder={strings.fixed.filterPlaceholder}
          noMatch={strings.fixed.noMatch}
          insideRefs={[rootRef]}
          onClose={close}
          onEscape={closeAndFocus}
          onPick={(id) => {
            close();
            run(id);
          }}
        />
      )}
      {popup?.kind === "color" && (
        <FloatingPanel anchor={popup.anchor} insideRefs={[rootRef]} onClose={close} className="md-floating-color" label={strings.selection.textColor}>
          <ColorPanel editor={editor} onApplied={close} />
        </FloatingPanel>
      )}
      {popup?.kind === "link" && (
        <FloatingPanel anchor={popup.anchor} insideRefs={[rootRef]} onClose={close} className="md-floating-link" label={strings.selection.link}>
          <LinkForm editor={editor} onDone={closeAndFocus} />
        </FloatingPanel>
      )}
    </div>
  );
}

/** 블록 종류 목록: 제목 크기를 미리 보여 주고 `#` 같은 Markdown 힌트를 오른쪽에 둔다. ↑↓ Home End Enter Esc. */
function BlockTypeMenu({
  anchor,
  options,
  current,
  label,
  insideRefs,
  onClose,
  onPick,
  onEscape,
}: {
  anchor: AnchorRect;
  options: ReadonlyArray<{ id: string; label: string; hint: string | null }>;
  current: string;
  label: string;
  insideRefs: ReadonlyArray<RefObject<Element | null>>;
  onClose: () => void;
  onPick: (id: string) => void;
  onEscape: () => void;
}) {
  const panelRef = useRef<HTMLDivElement>(null);
  const nav = useListNav({ count: options.length, onPick: (index) => options[index] && onPick(options[index]!.id), onEscape });
  const { setActive } = nav;

  // 열리면 지금 블록 종류가 활성이고, 키보드를 받도록 패널에 포커스를 준다.
  useEffect(() => {
    setActive(Math.max(0, options.findIndex((option) => option.id === current)));
    panelRef.current?.focus();
    // 열릴 때 한 번만.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <FloatingPanel
      anchor={anchor}
      insideRefs={insideRefs}
      onClose={onClose}
      className="fixed-toolbar-menu fixed-toolbar-blocks"
      role="listbox"
      label={label}
      panelRef={panelRef}
      panelProps={{ tabIndex: -1, onKeyDown: (event) => void nav.onKeyDown(event), "aria-activedescendant": `md-block-opt-${options[nav.active]?.id}` }}
    >
      {options.map((option, index) => (
        <div
          key={option.id}
          id={`md-block-opt-${option.id}`}
          role="option"
          aria-selected={option.id === current}
          data-active={index === nav.active}
          data-item={option.id}
          className="fixed-toolbar-block-option"
          onMouseDown={(event) => event.preventDefault()}
          onMouseMove={() => nav.hover(index)}
          onClick={() => onPick(option.id)}
        >
          <span className={`fixed-toolbar-block-preview is-${option.id}`}>{option.label}</span>
          {option.hint && <kbd className="md-menu-hint">{option.hint}</kbd>}
        </div>
      ))}
    </FloatingPanel>
  );
}

/** "삽입" 목록: 찾기 칸, 분류 구역(검색어가 없을 때), 키보드 탐색(↑↓ Home End Enter Esc). 글자색·배경색 항목은 검색할 때만 나온다. */
function InsertMenu({
  anchor,
  items,
  labelOf,
  descriptionOf,
  categories,
  label,
  filterLabel,
  filterPlaceholder,
  noMatch,
  insideRefs,
  onClose,
  onEscape,
  onPick,
}: {
  anchor: AnchorRect;
  items: readonly SlashItem[];
  labelOf: (item: SlashItem) => string;
  descriptionOf: (item: SlashItem) => string;
  categories: Readonly<Record<SlashCategory, string>>;
  label: string;
  filterLabel: string;
  filterPlaceholder: string;
  noMatch: string;
  insideRefs: ReadonlyArray<RefObject<Element | null>>;
  onClose: () => void;
  onEscape: () => void;
  onPick: (id: string) => void;
}) {
  const [query, setQuery] = useState("");
  const listRef = useRef<HTMLUListElement>(null);

  // 검색어가 없으면 분류 구역으로 묶고(색상 항목은 뺀다), 있으면 점수순 한 줄 목록.
  const sections: Array<{ category: SlashCategory | null; items: SlashItem[] }> = [];
  if (query.trim() === "") {
    for (const category of SLASH_CATEGORIES) {
      const inCategory = items.filter((item) => slashCategoryOf(item.id) === category && !isColorSlashItem(item.id));
      if (inCategory.length > 0) sections.push({ category, items: inCategory });
    }
  } else {
    const found = filterSlashItems(query, items);
    if (found.length > 0) sections.push({ category: null, items: found });
  }
  const flat = sections.flatMap((section) => section.items);
  const nav = useListNav({ count: flat.length, onPick: (index) => flat[index] && onPick(flat[index]!.id), onEscape });

  // 키보드로 옮긴 활성 항목이 목록 안에 보이게 한다(마우스로 올린 것은 스크롤하지 않는다).
  useEffect(() => {
    if (!nav.consumeScroll()) return;
    listRef.current?.querySelector("[data-active=true]")?.scrollIntoView({ block: "nearest" });
  });

  let index = -1;
  return (
    <FloatingPanel anchor={anchor} insideRefs={insideRefs} onClose={onClose} className="fixed-toolbar-menu fixed-toolbar-insert-menu" label={label}>
      <input
        autoFocus
        className="fixed-toolbar-filter"
        value={query}
        placeholder={filterPlaceholder}
        aria-label={filterLabel}
        aria-controls="md-insert-list"
        aria-activedescendant={flat[nav.active] ? `md-insert-opt-${flat[nav.active]!.id}` : undefined}
        onChange={(event) => {
          setQuery(event.target.value);
          nav.setActive(0);
        }}
        onKeyDown={(event) => {
          event.stopPropagation();
          nav.onKeyDown(event);
        }}
      />
      {flat.length === 0 ? (
        <p className="md-menu-empty">{noMatch}</p>
      ) : (
        <ul id="md-insert-list" ref={listRef} role="menu" aria-label={label}>
          {sections.map((section) => (
            <li key={section.category ?? "found"} role="none">
              {section.category && <div className="md-menu-heading">{categories[section.category]}</div>}
              <ul role="group" aria-label={section.category ? categories[section.category] : undefined}>
                {section.items.map((item) => {
                  index += 1;
                  const at = index;
                  return (
                    <li key={item.id} role="none">
                      <button
                        type="button"
                        id={`md-insert-opt-${item.id}`}
                        role="menuitem"
                        tabIndex={-1}
                        data-item={item.id}
                        data-active={at === nav.active}
                        title={descriptionOf(item)}
                        onMouseMove={() => nav.hover(at)}
                        onClick={() => onPick(item.id)}
                      >
                        <span className="md-menu-icon">
                          <Icon name={slashIcon(item.id)} />
                        </span>
                        <span className="md-menu-label">{labelOf(item)}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </li>
          ))}
        </ul>
      )}
    </FloatingPanel>
  );
}
