// @vitest-environment happy-dom
// 콜아웃 꾸미기: 아이콘 배지를 누르면 패널이 뜨고, 색·아이콘·종류·제목·접기를 고른다.
import { Editor } from "@tiptap/core";
import { EditorContent } from "@tiptap/react";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { memoryPorts } from "@gogum4/editor-core";
import { CALLOUT_SVG_ICONS } from "@gogum4/editor-schema/callout";
import { EditorPortsProvider } from "./context";
import { createReactExtensions } from "./createReactExtensions";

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

async function mount(attrs: Record<string, unknown> = { type: "note" }): Promise<Editor> {
  const ports = memoryPorts();
  const container = document.createElement("div");
  document.body.appendChild(container);
  editor = new Editor({
    extensions: createReactExtensions(null, { ports }),
    content: { type: "doc", content: [{ type: "callout", attrs, content: [{ type: "paragraph", content: [{ type: "text", text: "내용" }] }] }] },
  });
  root = createRoot(container);
  await act(async () => {
    root!.render(createElement(EditorPortsProvider, { ports, children: createElement(EditorContent, { editor }) }));
  });
  return editor;
}

const calloutAttrs = (e: Editor) => e.getJSON().content![0]!.attrs as Record<string, unknown>;
// 노드 뷰는 속성이 바뀐 뒤 비동기로 다시 그려지므로 act를 비동기로 돌려 마친다.
const click = async (selector: string) => {
  const target = document.querySelector<HTMLElement>(selector);
  expect(target, selector).not.toBeNull();
  await act(async () => target!.click());
};
const openPanel = () => click("[data-callout-badge]");

describe("콜아웃 꾸미기 패널", () => {
  it("배지를 누르면 패널이 열리고, 색을 고르면 속성과 화면에 반영된다", async () => {
    const e = await mount();
    expect(document.querySelector(".callout-picker")).toBeNull();
    await openPanel();
    expect(document.querySelector(".callout-picker")).not.toBeNull();
    await click('.callout-swatch[data-color="cyan"]');
    expect(calloutAttrs(e).color).toBe("cyan");
    expect(document.querySelector(".callout")!.getAttribute("data-callout-color")).toBe("cyan");
    expect(document.querySelector('.callout-swatch[data-color="cyan"]')!.getAttribute("aria-pressed")).toBe("true");
    await click('.callout-swatch[data-color="default"]');
    expect(calloutAttrs(e).color).toBeNull();
    expect(document.querySelector(".callout")!.hasAttribute("data-callout-color")).toBe(false);
  });

  it("벡터 아이콘을 고르면 배지 SVG가 바뀌고, 기본으로 되돌리면 종류의 기본 SVG다", async () => {
    const e = await mount({ type: "tip" });
    // 기본 아이콘은 종류의 내장 SVG(`tip` → 전구)다.
    const tipPath = document.querySelector("[data-callout-badge] svg.callout-svg path")!.getAttribute("d");
    expect(tipPath).toBe(CALLOUT_SVG_ICONS.tip[0]);
    await openPanel();
    await click('[data-icon="svg:bolt"]');
    expect(calloutAttrs(e).icon).toBe("svg:bolt");
    expect(document.querySelector("[data-callout-badge] svg.callout-svg")).not.toBeNull();
    await click('[data-icon="default"]');
    expect(calloutAttrs(e).icon).toBeNull();
    expect(document.querySelector("[data-callout-badge] svg.callout-svg path")!.getAttribute("d")).toBe(tipPath);
  });

  it("이모지는 빠른 선택이나 직접 입력으로 정하고, 이모지가 아닌 글은 안내만 보인다", async () => {
    const e = await mount();
    await openPanel();
    await click('[data-icon="🚀"]');
    expect(calloutAttrs(e).icon).toBe("🚀");
    const input = document.querySelector<HTMLInputElement>(".callout-picker input")!;
    const submit = (value: string) => {
      act(() => {
        Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
      act(() => void input.form!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
    };
    submit("abc");
    expect(document.querySelector('[role="alert"]')).not.toBeNull();
    expect(calloutAttrs(e).icon).toBe("🚀");
    submit("🔥");
    expect(calloutAttrs(e).icon).toBe("🔥");
  });

  it("종류 프리셋은 종류를 바꾸면서 색·아이콘을 기본으로 되돌린다", async () => {
    const e = await mount({ type: "note", color: "cyan", icon: "svg:star" });
    await openPanel();
    await click('[data-preset="warning"]');
    expect(calloutAttrs(e)).toMatchObject({ type: "warning", color: null, icon: null });
  });

  it("제목을 넣으면 제목 입력칸에 포커스가 가고, 접기를 정하면 제목 줄 오른쪽에 접기 단추가 생긴다", async () => {
    const e = await mount();
    await openPanel();
    await click('[data-action="toggle-title"]');
    expect(document.querySelector(".callout-picker")).toBeNull();
    expect(document.activeElement).toBe(document.querySelector(".callout-title-input"));
    await openPanel();
    await click('[data-fold="-"]');
    expect(calloutAttrs(e).fold).toBe("-");
    const head = document.querySelector(".callout-head")!;
    expect(head.lastElementChild!.classList.contains("callout-fold-toggle")).toBe(true);
  });

  it("바깥을 누르거나 Esc를 누르면 패널이 닫힌다", async () => {
    await mount();
    await openPanel();
    await act(async () => void document.body.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })));
    expect(document.querySelector(".callout-picker")).toBeNull();
    await openPanel();
    await act(async () => void document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    expect(document.querySelector(".callout-picker")).toBeNull();
  });
});

describe("콜아웃 프리셋과 키보드", () => {
  it("프리셋 단추는 본문 배지처럼 SVG 아이콘을 그리고 이모지 글자를 쓰지 않는다", async () => {
    await mount();
    await openPanel();
    const presets = [...document.querySelectorAll<HTMLButtonElement>(".callout-picker [data-preset]")];
    expect(presets).toHaveLength(5);
    for (const button of presets) {
      expect(button.querySelector(".callout-preset-glyph svg.callout-svg"), button.dataset.preset).not.toBeNull();
      expect(button.textContent).not.toMatch(/\p{Extended_Pictographic}/u);
    }
  });

  it("키보드로 열면 지금 프리셋에 포커스하고, 화살표로 단추 사이를 돈다", async () => {
    await mount({ type: "tip" });
    await openPanel(); // .click()은 detail 0 — 키보드(Enter·Space)로 누른 것과 같다
    const focused = () => document.activeElement as HTMLElement;
    expect(focused().dataset.preset).toBe("tip");
    const press = (key: string) => act(() => void focused().dispatchEvent(new KeyboardEvent("keydown", { key, bubbles: true, cancelable: true })));
    press("ArrowDown");
    expect(focused().dataset.preset).toBe("important");
    press("ArrowUp");
    press("ArrowLeft");
    expect(focused().dataset.preset).toBe("note");
    press("ArrowUp"); // 처음에서 뒤로 가면 마지막 단추
    const buttons = [...document.querySelectorAll<HTMLButtonElement>(".callout-picker button")];
    expect(focused()).toBe(buttons[buttons.length - 1]);
    press("Home");
    expect(focused()).toBe(buttons[0]);
  });
});

describe("콜아웃 HTML 속성", () => {
  it("기본값이면 data-callout-color·icon을 내보내지 않고, 값이 있으면 내보내며 다시 읽는다", async () => {
    const e = await mount({ type: "note" });
    expect(e.getHTML()).not.toContain("data-callout-color");
    expect(e.getHTML()).not.toContain("data-callout-icon");
    act(() => void e.commands.updateAttributes("callout", { color: "slate", icon: "svg:bolt" }));
    const html = e.getHTML();
    expect(html).toContain('data-callout-color="slate"');
    expect(html).toContain('data-callout-icon="svg:bolt"');
    e.commands.setContent(html);
    expect(calloutAttrs(e)).toMatchObject({ color: "slate", icon: "svg:bolt" });
    // 이상한 값은 읽을 때 걸러진다
    e.commands.setContent('<div data-callout="note" data-callout-color="teal" data-callout-icon="x&quot;"><p>a</p></div>');
    expect(calloutAttrs(e)).toMatchObject({ color: null, icon: null });
  });
});
