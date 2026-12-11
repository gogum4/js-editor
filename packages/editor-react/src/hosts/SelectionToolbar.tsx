import type { Editor } from "@tiptap/core";
import { useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";

import { computeFloatingPosition } from "@gogum4/editor-schema/menuPosition";
import { useEditorStrings } from "../context";
import { Icon, type IconName } from "../icons/Icon";
import { SHORTCUTS, withShortcut } from "../lib/shortcut";
import { chainOf } from "../parts/chain";
import { ColorPanel } from "../parts/ColorPanel";
import { LinkForm } from "../parts/LinkForm";

type Panel = "color" | "abbr" | "link" | null;

type MarkName = "bold" | "italic" | "strike" | "underline" | "code" | "highlight" | "superscript" | "subscript" | "insert";

/** 막대에 보이는 서식 단추 묶음: 스키마에 그 마크가 있어야 보인다. 묶음 사이에는 구분선이 들어간다. */
const MARK_GROUPS: ReadonlyArray<ReadonlyArray<{ name: MarkName; icon: IconName; toggle: string }>> = [
  [
    { name: "bold", icon: "bold", toggle: "toggleBold" },
    { name: "italic", icon: "italic", toggle: "toggleItalic" },
    { name: "strike", icon: "strike", toggle: "toggleStrike" },
    { name: "underline", icon: "underline", toggle: "toggleUnderline" },
  ],
  [
    { name: "code", icon: "code", toggle: "toggleCode" },
    { name: "highlight", icon: "highlight", toggle: "toggleHighlight" },
    { name: "superscript", icon: "superscript", toggle: "toggleSuperscript" },
    { name: "subscript", icon: "subscript", toggle: "toggleSubscript" },
    { name: "insert", icon: "insert", toggle: "toggleInsert" },
  ],
];

function runToggle(editor: Editor, command: string): void {
  chainOf(editor)[command]?.().run();
}

/** 선택한 글 위의 화면 좌표(선택의 위쪽 가운데). 선택이 없거나 화면 밖이면 null. */
function selectionAnchor(editor: Editor): { top: number; bottom: number; center: number } | null {
  const { from, to, empty } = editor.state.selection;
  if (empty) return null;
  try {
    const start = editor.view.coordsAtPos(from);
    const end = editor.view.coordsAtPos(to);
    const top = Math.min(start.top, end.top);
    const bottom = Math.max(start.bottom, end.bottom);
    if (bottom < 0 || top > window.innerHeight) return null;
    return { top, bottom, center: (Math.min(start.left, end.left) + Math.max(start.right, end.right)) / 2 };
  } catch {
    return null;
  }
}

/**
 * 글을 선택하면 그 위에 뜨는 서식 막대: 굵게·기울임·취소선·밑줄·코드, (켜 둔 추가 문법이 있으면) 하이라이트·위/아래 첨자·삽입, 글자색·배경색 팔레트, 약어 설명, 링크.
 * 스키마에 없는 서식의 단추는 보이지 않는다. 눌러도 에디터의 선택이 풀리지 않게 mousedown을 막고, 입력 칸(약어·링크)은 막대 안에서 포커스를 받는다.
 * 표 막대(`TableToolbar`)와 같은 방식으로 에디터 옆에 둔다: `<SelectionToolbar editor={editor} />`.
 */
export function SelectionToolbar({ editor }: { editor: Editor | null }) {
  const strings = useEditorStrings().selection;
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const [panel, setPanel] = useState<Panel>(null);
  const [text, setText] = useState("");
  const [inside, setInside] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  // 막대의 실제 크기(그려진 뒤 잰 값). 패널이 열리면 키가 커지므로 접힌 키(`base`)를 따로 기억해 위/아래 판단이 튀지 않게 한다.
  const [size, setSize] = useState({ width: 320, height: 36, base: 36 });
  useLayoutEffect(() => {
    const element = rootRef.current;
    if (!element) return;
    const { width, height } = element.getBoundingClientRect();
    setSize((previous) => {
      const base = panel === null ? height : previous.base;
      return previous.width === width && previous.height === height && previous.base === base ? previous : { width, height, base };
    });
  });

  useEffect(() => {
    if (!editor) return;
    const onSelection = () => {
      setPanel(null);
      refresh();
    };
    editor.on("selectionUpdate", onSelection);
    editor.on("transaction", refresh);
    editor.on("focus", refresh);
    editor.on("blur", refresh);
    window.addEventListener("scroll", refresh, true);
    window.addEventListener("resize", refresh);
    return () => {
      editor.off("selectionUpdate", onSelection);
      editor.off("transaction", refresh);
      editor.off("focus", refresh);
      editor.off("blur", refresh);
      window.removeEventListener("scroll", refresh, true);
      window.removeEventListener("resize", refresh);
    };
  }, [editor]);

  if (!editor || !editor.isEditable) return null;
  // 코드 블록·수식 안, 또는 에디터와 막대 어디에도 포커스가 없으면 숨긴다.
  if (editor.isActive("codeBlock") || (!editor.isFocused && !inside)) return null;
  // 글 선택에서만 뜬다: 카드·이미지 같은 노드 선택(`node`)과 표의 셀 선택(`$anchorCell`)에는 자기 화면이 있다.
  const selection = editor.state.selection as unknown as { node?: unknown; $anchorCell?: unknown };
  if (selection.node !== undefined || selection.$anchorCell !== undefined) return null;
  const anchor = selectionAnchor(editor);
  if (anchor === null) return null;

  const marks = editor.schema.marks;
  const has = (name: string) => marks[name] !== undefined;
  const { top, left } = computeFloatingPosition(anchor, { width: size.width, height: size.height }, { width: window.innerWidth, height: window.innerHeight }, { anchorHeight: size.base });

  const open = (next: Panel, initial = "") => {
    setPanel((current) => (current === next ? null : next));
    setText(initial);
  };
  const close = () => {
    setPanel(null);
    editor.chain().focus().run();
  };
  const markGroups = MARK_GROUPS.map((group) => group.filter((button) => has(button.name))).filter((group) => group.length > 0);
  const textColor = has("textColor") ? (editor.getAttributes("textColor").color as string | undefined) : undefined;
  const hasInsertGroup = has("textColor") || has("abbr") || has("link");

  return (
    <div
      ref={rootRef}
      role="toolbar"
      aria-label={strings.toolbar}
      data-testid="selection-toolbar"
      className="selection-toolbar"
      style={{ position: "fixed", top, left }}
      onFocus={() => setInside(true)}
      onBlur={(event) => {
        if (!rootRef.current?.contains(event.relatedTarget as Node | null)) setInside(false);
      }}
      // 단추를 눌러도 에디터의 선택이 풀리지 않게 한다(입력 칸은 포커스를 받아야 하므로 제외).
      onMouseDown={(event) => {
        if (!(event.target instanceof HTMLInputElement)) event.preventDefault();
      }}
    >
      <div className="selection-toolbar-row">
        {markGroups.map((group, index) => (
          <div key={group[0]!.name} className="selection-toolbar-group" role="group">
            {index > 0 && <span className="selection-toolbar-sep" aria-hidden />}
            {group.map((button) => (
              <button
                key={button.name}
                type="button"
                title={withShortcut(strings.marks[button.name], SHORTCUTS[button.name])}
                aria-label={strings.marks[button.name]}
                aria-pressed={editor.isActive(button.name)}
                data-mark={button.name}
                onClick={() => runToggle(editor, button.toggle)}
              >
                <Icon name={button.icon} />
              </button>
            ))}
          </div>
        ))}
        {hasInsertGroup && (
          <div className="selection-toolbar-group" role="group">
            {markGroups.length > 0 && <span className="selection-toolbar-sep" aria-hidden />}
            {has("textColor") && (
              <button type="button" title={strings.textColor} aria-label={strings.textColor} aria-expanded={panel === "color"} data-panel="color" onClick={() => open("color")}>
                <span className="selection-toolbar-color">
                  <Icon name="textColor" />
                  <span className="selection-toolbar-color-bar" style={textColor ? { background: textColor } : undefined} />
                </span>
              </button>
            )}
            {has("abbr") && (
              <button type="button" title={strings.abbr} aria-label={strings.abbr} aria-pressed={editor.isActive("abbr")} data-panel="abbr" onClick={() => open("abbr", editor.getAttributes("abbr").title ?? "")}>
                <abbr>Ab</abbr>
              </button>
            )}
            {has("link") && (
              <button type="button" title={strings.link} aria-label={strings.link} aria-pressed={editor.isActive("link")} data-panel="link" onClick={() => open("link")}>
                <Icon name="link" />
              </button>
            )}
          </div>
        )}
        <div className="selection-toolbar-group" role="group">
          <span className="selection-toolbar-sep" aria-hidden />
          <button type="button" title={strings.clearFormatting} aria-label={strings.clearFormatting} data-action="clear-formatting" onClick={() => chainOf(editor).unsetAllMarks?.().run()}>
            <Icon name="clearFormat" />
          </button>
        </div>
      </div>
      {panel === "color" && <ColorPanel editor={editor} onApplied={() => setPanel(null)} />}
      {panel === "link" && <LinkForm editor={editor} onDone={close} />}
      {panel === "abbr" && (
        <form
          className="selection-toolbar-panel selection-toolbar-form"
          data-panel-body="abbr"
          onSubmit={(event) => {
            event.preventDefault();
            const value = text.trim();
            (value === "" ? chainOf(editor).extendMarkRange!("abbr").unsetAbbr!() : chainOf(editor).setAbbr!(value)).run();
            close();
          }}
        >
          <div className="selection-toolbar-form-row">
            <input
              autoFocus
              value={text}
              onChange={(event) => setText(event.target.value)}
              placeholder={strings.abbrPlaceholder}
              aria-label={strings.abbr}
              onKeyDown={(event) => {
                event.stopPropagation();
                if (event.key === "Escape") {
                  event.preventDefault();
                  close();
                }
              }}
            />
            <button type="submit" title={strings.apply} aria-label={strings.apply}>
              <Icon name="check" />
            </button>
          </div>
        </form>
      )}
    </div>
  );
}
