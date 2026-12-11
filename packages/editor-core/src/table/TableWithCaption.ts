import type { CommandProps, RawCommands } from "@tiptap/core";
import { Table, TableView } from "@tiptap/extension-table";
import type { Node as PmNode } from "@tiptap/pm/model";
import type { Transaction } from "@tiptap/pm/state";
import { addRow, selectedRect, TableMap, type TableRect } from "@tiptap/pm/tables";
import type { EditorView } from "@tiptap/pm/view";

import { normalizeTableCaption, TABLE_CAPTION_MAX } from "@gogum4/editor-schema/tableCaption";
import { normalizeTextAlign, type TextAlignment } from "@gogum4/editor-schema/textAlign";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    tableTools: {
      /** 커서가 있는 열(셀을 여러 개 골랐으면 그 열들)의 글자 정렬을 모두 바꾼다. 왼쪽은 기본이라 속성을 없앤다. */
      setTableColumnAlign: (alignment: TextAlignment) => ReturnType;
      /** 표 설명(캡션) 칸을 열어 커서를 둔다. 이미 있으면 그 칸으로 간다. */
      focusTableCaption: () => ReturnType;
    };
  }
}

/** 선택 영역의 표 정보. 표 밖이면 null. */
function tableRect(state: Parameters<typeof selectedRect>[0]): TableRect | null {
  try {
    return selectedRect(state);
  } catch {
    return null;
  }
}

/** 칸 안의 문단들의 `textAlign`을 바꾼다(이미 같으면 건드리지 않는다). 바꾼 게 있으면 true. */
function alignCellParagraphs(tr: Transaction, cell: PmNode, cellPos: number, value: string | null): boolean {
  let changed = false;
  cell.forEach((child, offset) => {
    if (child.type.name !== "paragraph") return;
    if ((normalizeTextAlign(child.attrs.textAlign) ?? null) === value) return;
    tr.setNodeMarkup(cellPos + 1 + offset, undefined, { ...child.attrs, textAlign: value });
    changed = true;
  });
  return changed;
}

/** 새로 만든 행의 칸에 기준 행(같은 열)의 글자 정렬을 물려준다 — 숫자 열을 오른쪽 맞춤으로 해 두고 행을 더해도 그대로 유지되게. */
function inheritRowAlignment(tr: Transaction, tablePos: number, newRow: number, refRow: number): void {
  const table = tr.doc.nodeAt(tablePos);
  if (!table) return;
  const tableStart = tablePos + 1;
  // TableMap은 표를 다시 계산해야 하므로 문서가 바뀐 뒤에 새로 만든다.
  const map = TableMap.get(table);
  for (let col = 0; col < map.width; col++) {
    const refOffset = map.map[refRow * map.width + col]!;
    const newOffset = map.map[newRow * map.width + col]!;
    if (refOffset === newOffset) continue; // 위에서 이어진 병합 칸이라 새 칸이 아니다
    const ref = table.nodeAt(refOffset);
    const fresh = table.nodeAt(newOffset);
    if (!ref || !fresh) continue;
    const align = normalizeTextAlign(ref.firstChild?.attrs.textAlign);
    if (align !== null) alignCellParagraphs(tr, fresh, tableStart + newOffset, align);
  }
}

/** `<caption>` 안의 입력 칸. 입력은 PM이 모르는 바깥 DOM이라 이벤트·변화를 PM이 건드리지 않게 막는다(`stopEvent`·`ignoreMutation`). */
function createCaptionView(placeholder: string, removeLabel: string): typeof TableView {
  return class CaptionTableView extends TableView {
    private readonly input: HTMLInputElement;
    private readonly pmView: EditorView | undefined;

    constructor(node: PmNode, cellMinWidth: number, view?: EditorView, HTMLAttributes: Record<string, unknown> = {}) {
      super(node, cellMinWidth, view, HTMLAttributes);
      this.pmView = view;
      const caption = document.createElement("caption");
      caption.className = "table-caption";
      const input = document.createElement("input");
      input.type = "text";
      input.className = "table-caption-input";
      input.placeholder = placeholder;
      input.maxLength = TABLE_CAPTION_MAX;
      input.setAttribute("aria-label", placeholder);
      input.setAttribute("data-table-caption", "");
      input.readOnly = !(view?.editable ?? true);
      input.addEventListener("blur", () => this.commit());
      input.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === "Escape") {
          event.preventDefault();
          input.blur();
          this.pmView?.focus();
        }
      });
      caption.appendChild(input);
      // 설명을 지우는 `×`: 포커스가 입력 칸을 떠나지 않게 mousedown을 막고, 누르면 설명 칸 자체를 없앤다(`caption: null`).
      const remove = document.createElement("button");
      remove.type = "button";
      remove.className = "table-caption-remove";
      remove.textContent = "×";
      remove.setAttribute("aria-label", removeLabel);
      remove.title = removeLabel;
      remove.addEventListener("mousedown", (event) => event.preventDefault());
      remove.addEventListener("click", () => {
        input.value = "";
        this.commit();
        this.pmView?.focus();
      });
      caption.appendChild(remove);
      this.table.insertBefore(caption, this.colgroup);
      this.input = input;
      this.syncCaption(node);
    }

    update(node: PmNode): boolean {
      if (!super.update(node)) return false;
      this.syncCaption(node);
      return true;
    }

    private syncCaption(node: PmNode): void {
      const caption = node.attrs.caption;
      const root = this.input.parentElement!;
      // 표 설명이 없으면(null) 칸을 감춘다. 읽기 전용에서 빈 칸도 감춘다.
      root.hidden = caption === null || caption === undefined || (this.input.readOnly && caption === "");
      const text = typeof caption === "string" ? caption : "";
      if (this.input.value !== text && this.input.ownerDocument.activeElement !== this.input) this.input.value = text;
    }

    /** 입력을 마치면(포커스를 잃거나 Enter) 표의 `caption` 속성에 저장한다. 비었으면 표 설명을 없앤다. */
    private commit(): void {
      const view = this.pmView;
      if (!view || !view.editable) return;
      const next = normalizeTableCaption(this.input.value);
      const value = next === "" ? null : next;
      this.input.value = value ?? "";
      const pos = view.posAtDOM(this.contentDOM, 0) - 1;
      const node = view.state.doc.nodeAt(pos);
      if (!node || node.type.name !== "table") return;
      const current = typeof node.attrs.caption === "string" && node.attrs.caption !== "" ? node.attrs.caption : null;
      if (current === value && !(node.attrs.caption === "" && value === null)) return;
      view.dispatch(view.state.tr.setNodeMarkup(pos, undefined, { ...node.attrs, caption: value }));
    }

    stopEvent(event: Event): boolean {
      return event.target instanceof Node && this.input.parentElement!.contains(event.target);
    }
  } as unknown as typeof TableView;
}

/**
 * 표: 기본 표에 ① **표 설명(캡션)** `caption` 속성(없으면 null, 칸을 열면 `""`부터)과 입력 칸, ② **열 단위 글자 정렬**(`setTableColumnAlign` — 칸 안 문단의 `textAlign`을 열 전체에 적용)과
 * 새 행이 위·아래 행의 정렬을 물려받는 것, ③ 표 설명 칸으로 가는 `focusTableCaption`을 더한다.
 * 열 너비(`colwidth`)·셀 병합(`colspan`·`rowspan`)은 셀 속성이고, 셀 안에는 문단만 둔다.
 */
export function createTable(options: { captionPlaceholder: string; captionRemove: string }) {
  return Table.extend({
    addAttributes() {
      return {
        ...this.parent?.(),
        caption: {
          default: null,
          // 붙여넣거나 HTML을 읽을 때: `<caption>`의 글자. 화면 그리기는 아래 `renderHTML`이 맡아서 속성으로는 내보내지 않는다.
          parseHTML: (element: HTMLElement) => {
            const caption = element.querySelector(":scope > caption");
            return caption ? normalizeTableCaption(caption.textContent) : null;
          },
          renderHTML: () => ({}),
        },
      };
    },

    renderHTML(props) {
      const rendered = this.parent?.(props) as unknown as unknown[];
      const caption = props.node.attrs.caption;
      if (typeof caption !== "string" || caption === "" || !Array.isArray(rendered)) return rendered as never;
      // ["table", 속성, colgroup, tbody] → caption을 속성 바로 뒤에 둔다.
      return [rendered[0], rendered[1], ["caption", {}, caption], ...rendered.slice(2)] as never;
    },

    addCommands() {
      const parent = (this.parent?.() ?? {}) as Partial<RawCommands>;
      const rowCommand =
        (where: "before" | "after") =>
        () =>
        ({ state, tr, dispatch }: CommandProps) => {
          const rect = tableRect(state);
          if (!rect) return false;
          if (rect.table.type.spec.tableRole !== "table") return false;
          if (dispatch) {
            // 새 행은 기준 행(이 줄)의 열별 정렬을 물려받는다.
            const index = where === "before" ? rect.top : rect.bottom;
            addRow(tr, rect, index);
            inheritRowAlignment(tr, rect.tableStart - 1, index, where === "before" ? index + 1 : index - 1);
          }
          return true;
        };
      return {
        ...parent,
        // 같은 이름으로 덮어써서 도구 막대·Tab 키(표 끝에서 새 행) 모두 정렬을 물려받게 한다.
        addRowBefore: rowCommand("before"),
        addRowAfter: rowCommand("after"),
        setTableColumnAlign:
          (alignment: TextAlignment) =>
          ({ state, tr, dispatch }: CommandProps) => {
            const rect = tableRect(state);
            if (!rect) return false;
            if (!dispatch) return true;
            const value = alignment === "left" ? null : alignment;
            const seen = new Set<number>();
            for (let row = 0; row < rect.map.height; row++) {
              for (let col = rect.left; col < rect.right; col++) {
                const offset = rect.map.map[row * rect.map.width + col]!;
                if (seen.has(offset)) continue;
                seen.add(offset);
                const cell = rect.table.nodeAt(offset);
                if (cell) alignCellParagraphs(tr, cell, rect.tableStart + offset, value);
              }
            }
            return true;
          },
        focusTableCaption:
          () =>
          ({ state, tr, dispatch, view }: CommandProps) => {
            const rect = tableRect(state);
            if (!rect) return false;
            if (!dispatch) return true;
            const pos = rect.tableStart - 1;
            if (rect.table.attrs.caption === null || rect.table.attrs.caption === undefined) tr.setNodeMarkup(pos, undefined, { ...rect.table.attrs, caption: "" });
            // 칸이 그려진 뒤에 포커스를 준다(속성 변경이 먼저 화면에 반영돼야 한다).
            requestAnimationFrame(() => {
              if (view.isDestroyed) return; // 그 사이 에디터가 닫혔다
              const dom = view.nodeDOM(pos);
              const input = dom instanceof HTMLElement ? dom.querySelector<HTMLInputElement>("input[data-table-caption]") : null;
              input?.focus();
            });
            return true;
          },
      } as unknown as Partial<RawCommands>;
    },
  }).configure({ resizable: true, cellMinWidth: 60, View: createCaptionView(options.captionPlaceholder, options.captionRemove) });
}
