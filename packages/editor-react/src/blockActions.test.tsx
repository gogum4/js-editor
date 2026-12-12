// @vitest-environment happy-dom
// 블록 핸들의 동작: 복제·삭제·이동·아래에 추가, 끌어 놓기 이동, ⋮⋮ 메뉴.
import { Editor } from "@tiptap/core";
import { EditorContent } from "@tiptap/react";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { addBlockBelow, deleteBlockAt, duplicateBlockAt, memoryPorts, moveBlockAt, moveBlockTo } from "@gogum4/editor-core";
import { EditorPortsProvider } from "./context";
import { createReactExtensions } from "./createReactExtensions";
import { createBlockActionsRender } from "./menus/blockActionsRender";

let root: Root | null = null;
let editor: Editor | null = null;

beforeEach(() => {
  (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
});
afterEach(() => {
  act(() => root?.unmount());
  editor?.destroy();
  root = null;
  editor = null;
  document.body.innerHTML = "";
});

const p = (text: string) => ({ type: "paragraph", content: [{ type: "text", text }] });
const h = (text: string) => ({ type: "heading", attrs: { level: 2 }, content: [{ type: "text", text }] });

async function mount(content: object[], options: Parameters<typeof createReactExtensions>[1] = {}): Promise<Editor> {
  const ports = memoryPorts();
  const container = document.createElement("div");
  document.body.appendChild(container);
  editor = new Editor({ extensions: createReactExtensions(null, { ports, ...options }), content: { type: "doc", content } });
  root = createRoot(container);
  await act(async () => {
    root!.render(createElement(EditorPortsProvider, { ports, children: createElement(EditorContent, { editor }) }));
  });
  return editor;
}

const texts = (e: Editor) => {
  const out: string[] = [];
  e.state.doc.forEach((node) => out.push(node.textContent));
  return out;
};
const posOf = (e: Editor, index: number) => {
  let pos = 0;
  for (let i = 0; i < index; i += 1) pos += e.state.doc.child(i).nodeSize;
  return pos;
};

describe("블록 동작 함수", () => {
  it("복제는 바로 아래에 같은 블록을 만들고 커서를 새 블록에 둔다", async () => {
    const e = await mount([h("가"), p("나")]);
    expect(duplicateBlockAt(e.view, posOf(e, 1))).toBe(true);
    expect(texts(e)).toEqual(["가", "나", "나"]);
    expect(e.state.selection.$from.index(0)).toBe(2);
  });

  it("삭제하면 사라지고, 하나뿐인 블록은 빈 문단이 남는다", async () => {
    const e = await mount([p("가"), p("나")]);
    deleteBlockAt(e.view, posOf(e, 0));
    expect(texts(e)).toEqual(["나"]);
    deleteBlockAt(e.view, 0);
    expect(texts(e)).toEqual([""]);
  });

  it("위·아래 이동은 끝에서 false를 돌려준다", async () => {
    const e = await mount([p("가"), p("나"), p("다")]);
    expect(moveBlockAt(e, posOf(e, 0), "up")).toBe(false);
    expect(moveBlockAt(e, posOf(e, 0), "down")).toBe(true);
    expect(texts(e)).toEqual(["나", "가", "다"]);
    expect(moveBlockAt(e, posOf(e, 2), "down")).toBe(false);
  });

  it("끌어 놓기 이동: 대상 블록의 앞·뒤로 옮기고, 제자리면 아무것도 하지 않는다", async () => {
    const e = await mount([p("가"), p("나"), p("다"), p("라")]);
    expect(moveBlockTo(e.view, posOf(e, 0), posOf(e, 2), false)).toBe(true);
    expect(texts(e)).toEqual(["나", "다", "가", "라"]);
    expect(moveBlockTo(e.view, posOf(e, 3), posOf(e, 1), true)).toBe(true);
    expect(texts(e)).toEqual(["나", "라", "다", "가"]);
    // 자기 바로 앞·뒤는 제자리
    expect(moveBlockTo(e.view, posOf(e, 1), posOf(e, 0), false)).toBe(false);
    expect(moveBlockTo(e.view, posOf(e, 1), posOf(e, 2), true)).toBe(false);
    expect(texts(e)).toEqual(["나", "라", "다", "가"]);
  });

  it("아래에 추가는 빈 문단을 만들고 / 를 쳐서 명령 메뉴를 연다(이미 빈 문단이면 그 자리에서)", async () => {
    const e = await mount([p("가")]);
    expect(addBlockBelow(e, 0)).toBe(posOf(e, 1));
    await act(async () => {});
    expect(texts(e)).toEqual(["가", "/"]);
    expect(document.querySelector(".md-menu-slash")).not.toBeNull();
    // 빈 문단에서 다시 누르면 새로 만들지 않는다
    const e2 = await mount([p("가"), { type: "paragraph" }]);
    addBlockBelow(e2, posOf(e2, 1));
    expect(e2.state.doc.childCount).toBe(2);
  });
});

describe("⋮⋮ 동작 메뉴", () => {
  const open = async (e: Editor, index: number, extra?: Parameters<typeof createBlockActionsRender>[0]) => {
    const menu = createBlockActionsRender(extra)();
    let closed = 0;
    await act(async () => menu.open({ editor: e, pos: posOf(e, index), anchor: { left: 10, top: 10, bottom: 30 }, onClose: () => void (closed += 1) }));
    return { menu, closed: () => closed };
  };
  const click = async (selector: string) => {
    const target = document.querySelector<HTMLElement>(selector);
    expect(target, selector).not.toBeNull();
    await act(async () => target!.click());
  };

  it("복제·이동·삭제 줄이 보이고, 맨 위 블록의 '위로 이동'은 비활성이다", async () => {
    const e = await mount([p("가"), p("나")]);
    await open(e, 0);
    const actions = [...document.querySelectorAll<HTMLElement>(".block-actions-menu [role=menuitem]")].map((n) => n.dataset.action);
    expect(actions).toEqual(["duplicate", "turn", "move-up", "move-down", "delete"]);
    expect(document.querySelector('[data-action="move-up"]')!.getAttribute("aria-disabled")).toBe("true");
    await click('[data-action="move-up"]');
    expect(texts(e)).toEqual(["가", "나"]);
    expect(document.querySelector(".block-actions-menu")).not.toBeNull();
  });

  it("복제를 누르면 복제되고 메뉴가 닫힌다", async () => {
    const e = await mount([p("가"), p("나")]);
    const { closed } = await open(e, 0);
    await click('[data-action="duplicate"]');
    expect(texts(e)).toEqual(["가", "가", "나"]);
    expect(document.querySelector(".block-actions-menu")).toBeNull();
    expect(closed()).toBe(1);
  });

  it("삭제는 위험 표시가 있고 누르면 블록이 지워진다", async () => {
    const e = await mount([p("가"), p("나")]);
    await open(e, 1);
    expect(document.querySelector('[data-action="delete"]')!.getAttribute("data-danger")).toBe("true");
    await click('[data-action="delete"]');
    expect(texts(e)).toEqual(["가"]);
  });

  it("블록 종류 바꾸기: 하위 목록에서 제목을 고르면 바뀌고, 지금 종류는 눌러도 아무것도 하지 않는다", async () => {
    const e = await mount([p("가"), h("나")]);
    await open(e, 0);
    await click('[data-action="turn"]');
    expect(document.querySelector('[data-action="back"]')).not.toBeNull();
    expect(document.querySelector('[data-action="turn-paragraph"]')!.getAttribute("aria-current")).toBe("true");
    await click('[data-action="turn-heading1"]');
    expect(e.state.doc.child(0).type.name).toBe("heading");
    expect(e.state.doc.child(0).attrs.level).toBe(1);
    expect(document.querySelector(".block-actions-menu")).toBeNull();
  });

  it("표·이미지 같은 블록에는 종류 바꾸기가 없다", async () => {
    const e = await mount([{ type: "horizontalRule" }, p("가")]);
    await open(e, 0);
    expect(document.querySelector('[data-action="turn"]')).toBeNull();
  });

  it("소비자 동작을 끼울 수 있다", async () => {
    const e = await mount([p("가")]);
    const ran: number[] = [];
    await open(e, 0, { extraActions: ({ pos }) => [{ id: "link", label: "블록 링크 복사", run: () => void ran.push(pos) }] });
    await click('[data-action="link"]');
    expect(ran).toEqual([0]);
    expect(document.querySelector(".block-actions-menu")).toBeNull();
  });

  it("키보드: ↓ ↓ Enter로 '위로 이동'이 아니라 활성 줄을 실행하고 Esc는 닫는다", async () => {
    const e = await mount([p("가"), p("나")]);
    await open(e, 1);
    const panel = document.querySelector<HTMLElement>(".block-actions-menu")!;
    const key = async (k: string) => act(async () => void panel.dispatchEvent(new KeyboardEvent("keydown", { key: k, bubbles: true })));
    await key("ArrowDown");
    await key("ArrowDown");
    expect(document.querySelector('[data-action="move-up"]')!.getAttribute("data-active")).toBe("true");
    await key("Enter");
    expect(texts(e)).toEqual(["나", "가"]);
    await open(e, 0);
    await act(async () => void document.querySelector(".block-actions-menu")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    expect(document.querySelector(".block-actions-menu")).toBeNull();
  });
});
