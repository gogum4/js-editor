// @vitest-environment happy-dom
import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it } from "vitest";
import * as Y from "yjs";

import { createReactExtensions } from "./createReactExtensions";

/**
 * 표의 열 정렬·행 추가 때 정렬 물려받기·표 설명(캡션)을 실제 Yjs와 화면에 붙은 에디터에서 시험한다.
 * 표 명령은 prosemirror-tables의 선택 규칙(`selectedRect`)에 기대므로 화면 없는 시험으로는 잡히지 않는 부분이 있다.
 */

let editor: Editor | null = null;
afterEach(() => {
  editor?.destroy();
  editor = null;
  document.body.innerHTML = "";
});

const para = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const cell = (text: string, type: "tableCell" | "tableHeader" = "tableCell") => ({ type, content: [para(text)] });
const row = (...cells: object[]) => ({ type: "tableRow", content: cells });

function mount(caption?: string): Editor {
  const element = document.createElement("div");
  document.body.appendChild(element);
  editor = new Editor({ element, extensions: createReactExtensions(new Y.Doc()) });
  editor.commands.setContent({
    type: "doc",
    content: [
      {
        type: "table",
        ...(caption !== undefined ? { attrs: { caption } } : {}),
        content: [row(cell("이름", "tableHeader"), cell("수량", "tableHeader")), row(cell("사과"), cell("3")), row(cell("배"), cell("5"))],
      },
    ],
  });
  return editor;
}

/** 글자 `text`가 있는 문단 안에 커서를 둔다. */
function cursorIn(e: Editor, text: string): void {
  let at = -1;
  e.state.doc.descendants((node, pos) => {
    if (at < 0 && node.isText && node.text === text) at = pos + 1;
  });
  expect(at, `"${text}" 위치`).toBeGreaterThan(0);
  e.commands.setTextSelection(at);
}

/** 표 안 모든 문단의 (글자, 정렬). */
function aligns(e: Editor): Array<[string, string | null]> {
  const out: Array<[string, string | null]> = [];
  e.state.doc.firstChild!.descendants((node) => {
    if (node.type.name === "paragraph") out.push([node.textContent, (node.attrs.textAlign as string | null) ?? null]);
  });
  return out;
}

const tableAttrs = (e: Editor) => e.state.doc.firstChild!.attrs;

describe("표 열 정렬", () => {
  it("커서가 있는 열의 모든 칸(머리글 포함)을 정렬하고 다른 열은 건드리지 않는다", () => {
    const e = mount();
    cursorIn(e, "3");
    expect(e.commands.setTableColumnAlign("right")).toBe(true);
    expect(aligns(e)).toEqual([
      ["이름", null],
      ["수량", "right"],
      ["사과", null],
      ["3", "right"],
      ["배", null],
      ["5", "right"],
    ]);
  });

  it("왼쪽으로 되돌리면 속성이 없어진다(기본값은 저장하지 않는다)", () => {
    const e = mount();
    cursorIn(e, "3");
    e.commands.setTableColumnAlign("center");
    e.commands.setTableColumnAlign("left");
    expect(aligns(e).every(([, a]) => a === null)).toBe(true);
  });

  it("표 밖에서는 할 수 없다", () => {
    const e = mount();
    e.commands.insertContentAt(e.state.doc.content.size, { type: "paragraph", content: [{ type: "text", text: "밖" }] });
    cursorIn(e, "밖");
    expect(e.can().setTableColumnAlign("right")).toBe(false);
  });

  it("되돌리기 한 번으로 열 전체가 원래대로 돌아온다", () => {
    const e = mount();
    cursorIn(e, "3");
    e.commands.setTableColumnAlign("right");
    e.commands.undo();
    expect(aligns(e).every(([, a]) => a === null)).toBe(true);
  });
});

describe("행 추가는 열 정렬을 물려받는다", () => {
  it("아래에 행을 더하면 기준 행의 열별 정렬을 물려받는다", () => {
    const e = mount();
    cursorIn(e, "3");
    e.commands.setTableColumnAlign("right");
    cursorIn(e, "5");
    expect(e.commands.addRowAfter()).toBe(true);
    const rows = e.state.doc.firstChild!.childCount;
    expect(rows).toBe(4);
    const last = e.state.doc.firstChild!.lastChild!;
    expect(last.child(0).firstChild!.attrs.textAlign ?? null).toBeNull();
    expect(last.child(1).firstChild!.attrs.textAlign).toBe("right");
  });

  it("위에 행을 더해도 같다", () => {
    const e = mount();
    cursorIn(e, "3");
    e.commands.setTableColumnAlign("center");
    cursorIn(e, "5");
    expect(e.commands.addRowBefore()).toBe(true);
    const table = e.state.doc.firstChild!;
    expect(table.childCount).toBe(4);
    // 새 행은 "5"가 있던 줄 자리(셋째 줄)에 생기고 정렬을 물려받는다.
    expect(table.child(2).child(1).firstChild!.attrs.textAlign).toBe("center");
    expect(table.child(2).child(1).textContent).toBe("");
    expect(table.child(3).child(1).textContent).toBe("5");
  });

  it("정렬이 없던 열에 행을 더하면 정렬 속성을 만들지 않는다", () => {
    const e = mount();
    cursorIn(e, "사과");
    e.commands.addRowAfter();
    expect(aligns(e).every(([, a]) => a === null)).toBe(true);
  });
});

describe("표 설명(캡션)", () => {
  it("기본은 설명이 없고 입력 칸은 감춰져 있다", () => {
    const e = mount();
    expect(tableAttrs(e).caption).toBeNull();
    const caption = e.view.dom.querySelector<HTMLElement>("caption.table-caption");
    expect(caption).not.toBeNull();
    expect(caption!.hidden).toBe(true);
  });

  it("`표 설명` 명령은 칸을 열고(빈 문자열), 입력을 마치면 저장한다", () => {
    const e = mount();
    cursorIn(e, "3");
    expect(e.commands.focusTableCaption()).toBe(true);
    expect(tableAttrs(e).caption).toBe("");
    const caption = e.view.dom.querySelector<HTMLElement>("caption.table-caption")!;
    expect(caption.hidden).toBe(false);

    const input = e.view.dom.querySelector<HTMLInputElement>("input[data-table-caption]")!;
    input.value = "  분기별   매출 ";
    input.dispatchEvent(new FocusEvent("blur"));
    expect(tableAttrs(e).caption).toBe("분기별 매출");
  });

  it("글자를 지우고 입력을 마치면 표 설명이 없어진다", () => {
    const e = mount("지울 설명");
    const input = e.view.dom.querySelector<HTMLInputElement>("input[data-table-caption]")!;
    expect(input.value).toBe("지울 설명");
    input.value = "";
    input.dispatchEvent(new FocusEvent("blur"));
    expect(tableAttrs(e).caption).toBeNull();
    expect(e.view.dom.querySelector<HTMLElement>("caption.table-caption")!.hidden).toBe(true);
  });

  it("입력은 한 줄로 정리되고 너무 길면 잘린다", () => {
    const e = mount("");
    const input = e.view.dom.querySelector<HTMLInputElement>("input[data-table-caption]")!;
    input.value = "가".repeat(300);
    input.dispatchEvent(new FocusEvent("blur"));
    expect(String(tableAttrs(e).caption)).toHaveLength(200);
  });

  it("HTML로 내보내면 <caption>이 되고, 그 HTML을 읽으면 설명이 돌아온다", () => {
    const e = mount("그림 1");
    const html = e.getHTML();
    expect(html).toContain("<caption>그림 1</caption>");
    e.commands.setContent(html);
    expect(tableAttrs(e).caption).toBe("그림 1");
  });

  it("설명이 없는 표의 HTML에는 <caption>이 없다", () => {
    expect(mount().getHTML()).not.toContain("<caption");
  });
});
