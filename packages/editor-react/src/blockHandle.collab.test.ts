// @vitest-environment happy-dom
import { Editor } from "@tiptap/core";
import { NodeSelection } from "@tiptap/pm/state";
import { afterEach, describe, expect, it } from "vitest";
import * as Y from "yjs";

import { createReactExtensions } from "./createReactExtensions";

/** 블록 이동(Alt+Shift+↑/↓)과 핸들의 생김·사라짐을 실제 Yjs와 붙은 에디터에서 시험한다. */

let editor: Editor | null = null;
afterEach(() => {
  editor?.destroy();
  editor = null;
  document.body.innerHTML = "";
});

const p = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const heading = (text: string) => ({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text }] });

function mount(options?: { blockHandle?: boolean }): Editor {
  const element = document.createElement("div");
  document.body.appendChild(element);
  editor = new Editor({ element, extensions: createReactExtensions(new Y.Doc(), options) });
  editor.commands.setContent({ type: "doc", content: [p("가"), heading("나"), p("다")] });
  return editor;
}

const order = (e: Editor) => {
  const out: string[] = [];
  e.state.doc.forEach((node) => out.push(node.textContent));
  // 끝이 문단이 아니면 에디터가 빈 문단을 덧붙인다(원래 있던 동작) — 순서만 본다.
  if (out[out.length - 1] === "") out.pop();
  return out;
};

function cursorIn(e: Editor, text: string, offset = 0): void {
  let at = -1;
  e.state.doc.descendants((node, pos) => {
    if (at < 0 && node.isText && node.text === text) at = pos + offset;
  });
  expect(at, `"${text}" 위치`).toBeGreaterThanOrEqual(0);
  e.commands.setTextSelection(at + 1);
}

describe("블록 이동", () => {
  it("아래로 옮기면 다음 블록과 자리가 바뀌고 커서는 그 글에 남는다", () => {
    const e = mount();
    cursorIn(e, "가");
    expect(e.commands.moveBlock("down")).toBe(true);
    expect(order(e)).toEqual(["나", "가", "다"]);
    expect(e.state.selection.$from.parent.textContent).toBe("가");
  });

  it("위로 옮긴다", () => {
    const e = mount();
    cursorIn(e, "다");
    expect(e.commands.moveBlock("up")).toBe(true);
    expect(order(e)).toEqual(["가", "다", "나"]);
    expect(e.state.selection.$from.parent.textContent).toBe("다");
  });

  it("맨 위에서 위로, 맨 아래에서 아래로는 아무것도 하지 않는다", () => {
    const e = mount();
    cursorIn(e, "가");
    expect(e.commands.moveBlock("up")).toBe(false);
    cursorIn(e, "다");
    expect(e.commands.moveBlock("down")).toBe(false);
    expect(order(e)).toEqual(["가", "나", "다"]);
  });

  it("블록을 선택한 채로도 옮기고, 선택은 그 블록에 남는다", () => {
    const e = mount();
    let pos = -1;
    e.state.doc.forEach((node, offset) => {
      if (node.textContent === "나") pos = offset;
    });
    e.view.dispatch(e.state.tr.setSelection(NodeSelection.create(e.state.doc, pos)));
    expect(e.commands.moveBlock("down")).toBe(true);
    expect(order(e)).toEqual(["가", "다", "나"]);
    const selection = e.state.selection as NodeSelection;
    expect(selection.node.textContent).toBe("나");
  });

  it("블록 id는 그대로 따라간다(블록 링크가 끊기지 않는다)", () => {
    const e = mount();
    const idOf = (text: string) => {
      let id: unknown;
      e.state.doc.forEach((node) => {
        if (node.textContent === text) id = node.attrs.id;
      });
      return id;
    };
    const before = idOf("가");
    cursorIn(e, "가");
    e.commands.moveBlock("down");
    expect(idOf("가")).toBe(before);
  });

  it("되돌리기 한 번으로 원래 순서가 된다", async () => {
    const e = mount();
    // Yjs 되돌리기는 가까운 편집을 한 묶음으로 보므로(캡처 시간), 본문을 넣은 뒤 잠시 기다려 따로 묶이게 한다.
    await new Promise((resolve) => setTimeout(resolve, 600));
    cursorIn(e, "가");
    e.commands.moveBlock("down");
    e.commands.undo();
    expect(order(e)).toEqual(["가", "나", "다"]);
  });
});

describe("끌기 핸들", () => {
  it("에디터를 만들면 body에 핸들이 하나 생기고, 처음에는 감춰져 있다", () => {
    mount();
    const handles = document.querySelectorAll<HTMLElement>("[data-block-handle]");
    expect(handles).toHaveLength(1);
    expect(handles[0]!.hidden).toBe(true);
    // [+] [⋮⋮] 두 단추: 끌 수 있는 것은 ⋮⋮뿐이다.
    expect(handles[0]!.getAttribute("draggable")).toBeNull();
    expect(handles[0]!.querySelector<HTMLElement>("[data-block-add]")).not.toBeNull();
    expect(handles[0]!.querySelector<HTMLElement>("[data-block-grip]")!.getAttribute("draggable")).toBe("true");
  });

  it("에디터를 없애면 핸들도 사라진다", () => {
    const e = mount();
    e.destroy();
    editor = null;
    expect(document.querySelector("[data-block-handle]")).toBeNull();
  });

  it("blockHandle: false로 끌 수 있다(핸들 없음, 단축키 명령도 없다)", () => {
    const e = mount({ blockHandle: false });
    expect(document.querySelector("[data-block-handle]")).toBeNull();
    expect(typeof (e.commands as { moveBlock?: unknown }).moveBlock).toBe("undefined");
  });
});
