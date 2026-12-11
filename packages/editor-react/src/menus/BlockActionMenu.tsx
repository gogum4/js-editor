import type { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { useEffect, useRef, useState } from "react";

import { deleteBlockAt, duplicateBlockAt, moveBlockAt, runSlashCommand } from "@gogum4/editor-core";
import type { AnchorRect } from "@gogum4/editor-schema/menuPosition";
import { useEditorStrings } from "../context";
import { Icon, type IconName } from "../icons/Icon";
import { slashIcon } from "../icons/slashIcons";
import { FloatingPanel } from "../parts/FloatingPanel";
import { slashConfig } from "../parts/slashConfig";
import { useListNav } from "../parts/useListNav";

/** 소비자가 블록 메뉴에 끼우는 동작(예: 노트 앱의 "블록 링크 복사"). */
export interface BlockExtraAction {
  id: string;
  label: string;
  icon?: IconName;
  /** 오른쪽에 붙는 힌트(단축키 등). */
  hint?: string;
  disabled?: boolean;
  run: (context: { editor: Editor; pos: number }) => void;
}

export interface BlockActionsOptions {
  /** 블록마다 메뉴에 더할 동작. 구분선 뒤, "삭제" 앞에 놓인다. */
  extraActions?: (context: { editor: Editor; pos: number }) => readonly BlockExtraAction[];
}

/** "블록 종류 바꾸기"가 보이는 슬래시 항목(있는 것만). */
const TURN_INTO = ["paragraph", "heading1", "heading2", "heading3", "bulletList", "orderedList", "taskList", "blockquote", "codeBlock"] as const;

interface Row {
  id: string;
  label: string;
  icon: IconName;
  hint?: string;
  disabled?: boolean;
  danger?: boolean;
  /** 눌러서 하위 목록으로 들어가는 줄. */
  submenu?: boolean;
  run: () => void;
}

/** 지금 블록의 종류(슬래시 항목 id). 문단·제목이 아니면 "". */
function typeOf(editor: Editor, pos: number): string {
  const node = editor.state.doc.nodeAt(pos);
  if (!node) return "";
  if (node.type.name === "heading") return `heading${node.attrs.level}`;
  return node.type.name === "paragraph" ? "paragraph" : "";
}

/**
 * 블록 핸들의 `⋮⋮` 메뉴: 복제 · 블록 종류 바꾸기(문단·제목만) · 위/아래로 이동 · (소비자 동작) · 삭제.
 * 블록 종류 바꾸기는 `/` 메뉴와 같은 항목·같은 동작이다. ↑↓ Home End Enter Esc로 고른다.
 */
export function BlockActionMenu({ editor, pos, anchor, extra, onClose }: { editor: Editor; pos: number; anchor: AnchorRect; extra: readonly BlockExtraAction[]; onClose: () => void }) {
  const strings = useEditorStrings();
  const text = strings.blockHandle.menu;
  const [view, setView] = useState<"main" | "turn">("main");
  const panelRef = useRef<HTMLDivElement>(null);

  const index = editor.state.doc.resolve(pos).index(0);
  const count = editor.state.doc.childCount;
  const config = slashConfig(editor);
  const labelOf = (id: string, fallback: string) => strings.slash.items[id]?.label ?? fallback;
  const current = typeOf(editor, pos);
  const turnItems = current === "" || !config ? [] : TURN_INTO.flatMap((id) => config.items.filter((item) => item.id === id));

  const done = () => {
    onClose();
    editor.commands.focus();
  };

  const turnInto = (id: string) => {
    if (!config) return;
    // 블록 안에 커서를 두고 `/` 메뉴와 같은 명령을 돌린다.
    const inside = pos + 1;
    editor.view.dispatch(editor.state.tr.setSelection(TextSelection.near(editor.state.doc.resolve(inside))));
    runSlashCommand(editor, { from: editor.state.selection.from, to: editor.state.selection.from }, id, config.handlers);
    done();
  };

  const mainRows: Row[] = [
    { id: "duplicate", label: text.duplicate, icon: "duplicate", run: () => void (duplicateBlockAt(editor.view, pos), done()) },
    ...(turnItems.length > 0 ? [{ id: "turn", label: text.turnInto, icon: "paragraph" as IconName, submenu: true, run: () => setView("turn") }] : []),
    { id: "move-up", label: text.moveUp, icon: "arrowUp", hint: "Alt+Shift+↑", disabled: index === 0, run: () => void (moveBlockAt(editor, pos, "up"), done()) },
    { id: "move-down", label: text.moveDown, icon: "arrowDown", hint: "Alt+Shift+↓", disabled: index === count - 1, run: () => void (moveBlockAt(editor, pos, "down"), done()) },
    ...extra.map((action): Row => ({ id: action.id, label: action.label, icon: action.icon ?? "link", hint: action.hint, disabled: action.disabled, run: () => void (action.run({ editor, pos }), done()) })),
    { id: "delete", label: text.delete, icon: "trash", danger: true, run: () => void (deleteBlockAt(editor.view, pos), done()) },
  ];
  const turnRows: Row[] = [
    { id: "back", label: text.back, icon: "chevronLeft", run: () => setView("main") },
    ...turnItems.map((item): Row => ({ id: `turn-${item.id}`, label: labelOf(item.id, item.label), icon: slashIcon(item.id), disabled: item.id === current, run: () => turnInto(item.id) })),
  ];
  const rows = view === "main" ? mainRows : turnRows;

  const nav = useListNav({
    count: rows.length,
    onPick: (i) => {
      const row = rows[i];
      if (row && !row.disabled) row.run();
    },
    onEscape: done,
    loop: true,
  });
  const { setActive } = nav;

  // 열리면 키보드를 받도록 패널에 포커스를 준다. 하위 목록으로 들어가거나 나오면 처음(또는 지금 종류)을 가리킨다.
  useEffect(() => {
    panelRef.current?.focus();
  }, []);
  useEffect(() => {
    setActive(view === "turn" ? Math.max(1, turnRows.findIndex((row) => row.id === `turn-${current}`)) : 0);
    // 보기가 바뀔 때만.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [view]);

  return (
    <FloatingPanel
      anchor={anchor}
      onClose={onClose}
      className="block-actions-menu"
      role="menu"
      label={text.label}
      panelRef={panelRef}
      panelProps={{ tabIndex: -1, onKeyDown: (event) => void nav.onKeyDown(event), "aria-activedescendant": `md-block-act-${rows[nav.active]?.id}` }}
    >
      {rows.map((row, i) => (
        <div key={row.id}>
          {/* 삭제는 다른 동작과 선으로 가른다. */}
          {row.danger && <div role="separator" className="block-actions-sep" />}
          <button
            type="button"
            role="menuitem"
            id={`md-block-act-${row.id}`}
            data-action={row.id}
            data-active={i === nav.active}
            data-danger={row.danger ? "true" : undefined}
            aria-disabled={row.disabled ? "true" : undefined}
            aria-current={row.id.startsWith("turn-") && row.id === `turn-${current}` ? "true" : undefined}
            aria-haspopup={row.submenu ? "menu" : undefined}
            tabIndex={-1}
            onMouseDown={(event) => event.preventDefault()}
            onMouseMove={() => nav.hover(i)}
            onClick={() => {
              if (!row.disabled) row.run();
            }}
          >
            <Icon name={row.icon} />
            <span className="block-actions-label">{row.label}</span>
            {row.hint && <kbd className="md-menu-hint">{row.hint}</kbd>}
            {row.submenu && <Icon name="chevronRight" size={14} />}
          </button>
        </div>
      ))}
    </FloatingPanel>
  );
}
