import type { Editor } from "@tiptap/core";

import type { EditorStrings } from "../strings/index";

/** 표 편집 막대의 동작: 이름(사전의 `table.actions` 키), 실행, 지금 할 수 있는지. 표 명령의 타입은 `@tiptap/extension-table`이 에디터에 더한다. */
export interface TableAction {
  key: keyof EditorStrings["table"]["actions"];
  run: (editor: Editor) => boolean;
  can: (editor: Editor) => boolean;
  /** 지우는 동작(붉게 보인다). */
  danger?: boolean;
  /** 지금 켜져 있는 상태인지(열 정렬 단추가 눌려 보이게). 없으면 켜고 끄는 동작이 아니다. */
  active?: (editor: Editor) => boolean;
}

/** 커서가 있는 칸의 문단 정렬이 이것인지(왼쪽은 속성이 없는 상태). */
const columnAligned = (align: "left" | "center" | "right") => (e: Editor) => {
  const value = e.getAttributes("paragraph").textAlign;
  return (align === "left" ? value === null || value === undefined || value === "left" : value === align);
};

export const TABLE_ACTIONS: ReadonlyArray<TableAction> = [
  { key: "addRowBefore", run: (e) => e.chain().focus().addRowBefore().run(), can: (e) => e.can().addRowBefore() },
  { key: "addRowAfter", run: (e) => e.chain().focus().addRowAfter().run(), can: (e) => e.can().addRowAfter() },
  { key: "addColumnBefore", run: (e) => e.chain().focus().addColumnBefore().run(), can: (e) => e.can().addColumnBefore() },
  { key: "addColumnAfter", run: (e) => e.chain().focus().addColumnAfter().run(), can: (e) => e.can().addColumnAfter() },
  { key: "deleteRow", run: (e) => e.chain().focus().deleteRow().run(), can: (e) => e.can().deleteRow(), danger: true },
  { key: "deleteColumn", run: (e) => e.chain().focus().deleteColumn().run(), can: (e) => e.can().deleteColumn(), danger: true },
  { key: "mergeCells", run: (e) => e.chain().focus().mergeCells().run(), can: (e) => e.can().mergeCells() },
  { key: "splitCell", run: (e) => e.chain().focus().splitCell().run(), can: (e) => e.can().splitCell() },
  { key: "toggleHeaderRow", run: (e) => e.chain().focus().toggleHeaderRow().run(), can: (e) => e.can().toggleHeaderRow() },
  { key: "alignColumnLeft", run: (e) => e.chain().focus().setTableColumnAlign("left").run(), can: (e) => e.can().setTableColumnAlign("left"), active: columnAligned("left") },
  { key: "alignColumnCenter", run: (e) => e.chain().focus().setTableColumnAlign("center").run(), can: (e) => e.can().setTableColumnAlign("center"), active: columnAligned("center") },
  { key: "alignColumnRight", run: (e) => e.chain().focus().setTableColumnAlign("right").run(), can: (e) => e.can().setTableColumnAlign("right"), active: columnAligned("right") },
  { key: "caption", run: (e) => e.chain().focus().focusTableCaption().run(), can: (e) => e.can().focusTableCaption() },
  { key: "deleteTable", run: (e) => e.chain().focus().deleteTable().run(), can: (e) => e.can().deleteTable(), danger: true },
];
