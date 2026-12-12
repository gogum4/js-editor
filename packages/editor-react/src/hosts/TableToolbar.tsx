import type { Editor } from "@tiptap/core";
import { CellSelection } from "@tiptap/pm/tables";
import { useEffect, useLayoutEffect, useReducer, useRef, useState } from "react";

import { useEditorStrings } from "../context";
import { TABLE_ACTIONS, type TableAction } from "@gogum4/editor-core";
import { Icon, type IconName } from "../icons/Icon";

/** 커서(또는 선택)가 놓인 표의 DOM 요소. 표 밖이면 null. */
function currentTable(editor: Editor): HTMLTableElement | null {
  const node = editor.view.domAtPos(editor.state.selection.from).node;
  const element = node.nodeType === 1 ? (node as Element) : node.parentElement;
  return element?.closest("table") ?? null;
}

type GroupKey = "rows" | "columns" | "cells" | "align" | "table";

/** 막대의 묶음과 순서. 묶음 사이에는 구분선이 들어간다. */
const GROUPS: ReadonlyArray<{ key: GroupKey; actions: ReadonlyArray<TableAction["key"]> }> = [
  { key: "rows", actions: ["addRowBefore", "addRowAfter", "deleteRow"] },
  { key: "columns", actions: ["addColumnBefore", "addColumnAfter", "deleteColumn"] },
  { key: "cells", actions: ["mergeCells", "splitCell", "toggleHeaderRow"] },
  { key: "align", actions: ["alignColumnLeft", "alignColumnCenter", "alignColumnRight"] },
  { key: "table", actions: ["caption", "deleteTable"] },
];

const ICONS: Readonly<Record<TableAction["key"], IconName>> = {
  addRowBefore: "rowAddBefore",
  addRowAfter: "rowAddAfter",
  addColumnBefore: "colAddBefore",
  addColumnAfter: "colAddAfter",
  deleteRow: "rowDelete",
  deleteColumn: "colDelete",
  mergeCells: "mergeCells",
  splitCell: "splitCell",
  toggleHeaderRow: "headerRow",
  alignColumnLeft: "alignLeft",
  alignColumnCenter: "alignCenter",
  alignColumnRight: "alignRight",
  caption: "caption",
  deleteTable: "tableDelete",
};

/** 표 삭제 확인을 기다리는 시간(밀리초). 지나면 처음 모양으로 돌아간다. */
const CONFIRM_MS = 3000;
const GAP = 6;
const MARGIN = 8;

/**
 * 표 안에 커서가 있을 때 표 옆에 뜨는 편집 막대. 묶음 — [행] | [열] | [셀: 병합·분할·머리글] | [열 정렬] | [설명·표 삭제] — 으로 나눈 아이콘 단추다.
 * 막대의 실제 크기를 재서 표 위(자리가 없으면 아래)에 놓고, 글자를 선택한 동안에는 선택 서식 막대와 겹치지 않게 표 아래로 내린다.
 * 표 삭제는 한 번 더 눌러야 한다(3초 안에). 셀 병합은 셀을 끌어서 여러 개 고른 뒤에 쓴다. 열 너비는 열 경계를 끌어서 바꾼다.
 * 눌러도 에디터의 선택이 풀리지 않게 mousedown을 막는다.
 */
export function TableToolbar({ editor }: { editor: Editor | null }) {
  return (
    <>
      <TableBar editor={editor} />
      <TableEdges editor={editor} />
    </>
  );
}

/** 표 위에 마우스를 올리면 아래쪽 가장자리에 `+ 행`, 오른쪽 가장자리에 `+ 열` 단추가 떠서 끝에 한 줄·한 열을 바로 더한다. */
function TableEdges({ editor }: { editor: Editor | null }) {
  const strings = useEditorStrings().table.edge;
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const tableRef = useRef<HTMLTableElement | null>(null);
  const hideTimer = useRef<number | undefined>(undefined);
  /** 표와 단추 어느 쪽에도 마우스가 없으면 잠시 뒤 숨긴다. */
  const scheduleHide = () => {
    window.clearTimeout(hideTimer.current);
    hideTimer.current = window.setTimeout(() => {
      tableRef.current = null;
      refresh();
    }, 250);
  };

  useEffect(() => {
    if (!editor) return;
    const dom = editor.view.dom;
    const show = (event: MouseEvent) => {
      if (!editor.isEditable || !(event.target instanceof Element)) return;
      const table = event.target.closest("table");
      if (!table || !dom.contains(table)) return;
      window.clearTimeout(hideTimer.current);
      if (tableRef.current !== table) {
        tableRef.current = table as HTMLTableElement;
        refresh();
      }
    };
    const hide = () => scheduleHide();
    dom.addEventListener("mousemove", show);
    dom.addEventListener("mouseleave", hide);
    editor.on("transaction", refresh);
    window.addEventListener("scroll", refresh, true);
    window.addEventListener("resize", refresh);
    return () => {
      window.clearTimeout(hideTimer.current);
      dom.removeEventListener("mousemove", show);
      dom.removeEventListener("mouseleave", hide);
      editor.off("transaction", refresh);
      window.removeEventListener("scroll", refresh, true);
      window.removeEventListener("resize", refresh);
    };
  }, [editor]);

  const table = tableRef.current;
  if (!editor || !table || !table.isConnected) return null;
  const rect = table.getBoundingClientRect();
  if (rect.bottom < 0 || rect.top > window.innerHeight) return null;

  /** 표의 끝 칸에 커서를 두고 `command`로 한 줄·한 열을 더한다. */
  const addAt = (row: number, column: number, command: "addRowAfter" | "addColumnAfter") => {
    const cell = table.rows[row]?.cells[column];
    if (!cell) return;
    const pos = editor.view.posAtDOM(cell, 0);
    editor.chain().focus().setTextSelection(pos).run();
    TABLE_ACTIONS.find((action) => action.key === command)?.run(editor);
    refresh();
  };
  const keepHover = () => window.clearTimeout(hideTimer.current);
  const lastRow = table.rows.length - 1;
  const lastColumn = (table.rows[0]?.cells.length ?? 1) - 1;
  return (
    <>
      <button
        type="button"
        className="table-edge-add is-row"
        data-table-edge="row"
        style={{ position: "fixed", left: rect.left, top: rect.bottom + 2, width: rect.width }}
        aria-label={strings.addRow}
        title={strings.addRow}
        onMouseEnter={keepHover}
        onMouseLeave={scheduleHide}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => addAt(lastRow, 0, "addRowAfter")}
      >
        <Icon name="plus" size={14} />
      </button>
      <button
        type="button"
        className="table-edge-add is-column"
        data-table-edge="column"
        style={{ position: "fixed", left: rect.right + 2, top: rect.top, height: rect.height }}
        aria-label={strings.addColumn}
        title={strings.addColumn}
        onMouseEnter={keepHover}
        onMouseLeave={scheduleHide}
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => addAt(0, lastColumn, "addColumnAfter")}
      >
        <Icon name="plus" size={14} />
      </button>
    </>
  );
}

function TableBar({ editor }: { editor: Editor | null }) {
  const strings = useEditorStrings().table;
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  const rootRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState({ width: 0, height: 34 });
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    if (!editor) return;
    editor.on("selectionUpdate", refresh);
    editor.on("transaction", refresh);
    // 스크롤이나 창 크기가 바뀌면 표 위치가 달라진다.
    window.addEventListener("scroll", refresh, true);
    window.addEventListener("resize", refresh);
    return () => {
      editor.off("selectionUpdate", refresh);
      editor.off("transaction", refresh);
      window.removeEventListener("scroll", refresh, true);
      window.removeEventListener("resize", refresh);
    };
  }, [editor]);

  // 삭제 확인은 잠깐만 유지한다.
  useEffect(() => {
    if (!confirming) return;
    const timer = window.setTimeout(() => setConfirming(false), CONFIRM_MS);
    return () => window.clearTimeout(timer);
  }, [confirming]);

  // 막대의 실제 크기를 잰다(묶음·언어에 따라 폭이 다르다).
  useLayoutEffect(() => {
    const element = rootRef.current;
    if (!element) return;
    const { width, height } = element.getBoundingClientRect();
    setSize((previous) => (Math.abs(previous.width - width) < 0.5 && Math.abs(previous.height - height) < 0.5 ? previous : { width, height }));
  });

  if (!editor || !editor.isEditable || !editor.isActive("table")) return null;
  const table = currentTable(editor);
  if (!table) return null;
  const rect = table.getBoundingClientRect();
  // 표가 화면 밖에 있으면 막대도 숨긴다.
  if (rect.bottom < 0 || rect.top > window.innerHeight) return null;

  // 글자를 선택한 동안에는 선택 서식 막대가 표 안(위쪽)에 뜨므로 이 막대는 표 아래로 비킨다. 셀 선택(병합용)은 글 선택이 아니다.
  const { selection } = editor.state;
  const textSelected = !selection.empty && !(selection instanceof CellSelection);
  const above = rect.top - size.height - GAP;
  const below = rect.bottom + GAP;
  const maxTop = window.innerHeight - size.height - MARGIN;
  const preferBelow = textSelected && below <= maxTop;
  const top = preferBelow ? below : above >= MARGIN ? above : Math.min(below, maxTop);
  const left = Math.max(MARGIN, Math.min(rect.left, window.innerWidth - size.width - MARGIN));
  const byKey = new Map(TABLE_ACTIONS.map((action) => [action.key, action]));

  return (
    <div
      ref={rootRef}
      role="toolbar"
      aria-label={strings.toolbar}
      data-testid="table-toolbar"
      className="table-toolbar"
      style={{ position: "fixed", top, left }}
      onMouseDown={(event) => event.preventDefault()}
    >
      {GROUPS.map((group, index) => (
        <div key={group.key} className="table-toolbar-group" role="group" aria-label={strings.groups[group.key]}>
          {index > 0 && <span className="table-toolbar-sep" aria-hidden />}
          {group.actions.map((key) => {
            const action = byKey.get(key);
            if (!action) return null;
            const text = strings.actions[key];
            const isDeleteTable = key === "deleteTable";
            const armed = isDeleteTable && confirming;
            return (
              <button
                key={key}
                type="button"
                title={armed ? strings.confirmDelete : text.title}
                aria-label={armed ? strings.confirmDelete : text.title}
                disabled={!action.can(editor)}
                data-table-action={key}
                data-confirming={armed || undefined}
                className={[action.danger ? "is-danger" : "", action.active?.(editor) ? "is-active" : "", armed ? "is-armed" : ""].filter(Boolean).join(" ") || undefined}
                aria-pressed={action.active ? action.active(editor) : undefined}
                onClick={() => {
                  if (isDeleteTable && !confirming) return setConfirming(true);
                  setConfirming(false);
                  action.run(editor);
                }}
              >
                <Icon name={armed ? "check" : ICONS[key]} />
                {armed && <span>{strings.confirmDelete}</span>}
              </button>
            );
          })}
        </div>
      ))}
    </div>
  );
}
