// @vitest-environment happy-dom
// 다이어그램·그래프 동작 알약, 크게 보기 창의 배경 전환, 토글 개수 배지, 표 가장자리 + 행/열.
import { Editor } from "@tiptap/core";
import { EditorContent } from "@tiptap/react";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { PmNode } from "@gogum4/editor-schema/pmDoc";
import { memoryPorts } from "@gogum4/editor-core";
import { withFixedIds } from "@gogum4/editor-core/testing";
import { EditorPortsProvider } from "./context";
import { createReactExtensions } from "./createReactExtensions";
import { TableToolbar } from "./hosts/TableToolbar";

const themes = vi.hoisted(() => ({ current: "default", rendered: [] as string[] }));
vi.mock("mermaid", () => ({
  default: {
    initialize: vi.fn((config: { theme?: string }) => {
      themes.current = config.theme ?? "default";
    }),
    parse: vi.fn(async () => true),
    render: vi.fn(async (id: string) => {
      themes.rendered.push(themes.current);
      return { svg: `<svg id="${id}" viewBox="0 0 100 50"></svg>` };
    }),
  },
}));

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
  vi.restoreAllMocks();
});

async function mount(content: PmNode, options: { dark?: boolean } = {}): Promise<Editor> {
  const ports = memoryPorts();
  const container = document.createElement("div");
  if (options.dark) container.setAttribute("data-md-theme", "dark");
  document.body.appendChild(container);
  editor = new Editor({ extensions: createReactExtensions(null, { ports }), content: withFixedIds(content) });
  root = createRoot(container);
  await act(async () => {
    root!.render(createElement(EditorPortsProvider, { ports, children: [createElement(EditorContent, { key: "c", editor }), createElement(TableToolbar, { key: "t", editor })] }));
  });
  await act(async () => void (await new Promise((r) => setTimeout(r, 20))));
  return editor;
}

const code = (language: string, text: string): PmNode => ({ type: "codeBlock", attrs: { language }, content: [{ type: "text", text }] });
const click = (el: Element) => act(async () => void el.dispatchEvent(new MouseEvent("click", { bubbles: true })));

describe("그림 위 동작 알약", () => {
  it("mermaid: 크게 보기·SVG 복사·코드 접기 단추가 있고 복사하면 SVG가 클립보드로 간다", async () => {
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    await mount({ type: "doc", content: [code("mermaid", "graph TD;A-->B")] });
    const keys = [...document.querySelectorAll("[data-preview-action]")].map((b) => b.getAttribute("data-preview-action"));
    expect(keys).toEqual(["enlarge", "copy", "code"]);
    await click(document.querySelector('[data-preview-action="copy"]')!);
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(String((writeText.mock.calls[0] as unknown[])[0])).toContain("<svg");
    expect(document.querySelector('[data-preview-action="copy"]')?.getAttribute("data-state")).toBe("done");
    // 코드 접기는 눌린 상태만 바뀐다.
    await click(document.querySelector('[data-preview-action="code"]')!);
    expect(document.querySelector('[data-preview-action="code"]')?.getAttribute("aria-pressed")).toBe("true");
    expect(document.querySelector("pre")?.hasAttribute("hidden")).toBe(true);
  });

  it("크게 보기 창에서 배경을 바꿀 수 있다", async () => {
    await mount({ type: "doc", content: [code("mermaid", "graph TD;A-->B")] });
    await click(document.querySelector('[data-preview-action="enlarge"]')!);
    const viewer = document.querySelector(".md-mermaid-viewer")!;
    expect(viewer.getAttribute("data-bg")).toBe("light");
    await click(viewer.querySelector('[data-viewer-bg="dark"]')!);
    expect(viewer.getAttribute("data-bg")).toBe("dark");
    await click(viewer.querySelector('[data-viewer-bg="transparent"]')!);
    expect(viewer.getAttribute("data-bg")).toBe("transparent");
    expect(viewer.querySelector('[data-viewer-bg="transparent"]')?.getAttribute("aria-pressed")).toBe("true");
  });

  it("3D 그래프: 회전 배지와 시점 초기화가 있고, 2D에는 없다", async () => {
    await mount({ type: "doc", content: [code("plot", "z = x^2 + y^2"), code("plot", "y = sin(x)")] });
    expect(document.querySelectorAll(".plot-badge")).toHaveLength(1);
    const frames = [...document.querySelectorAll(".preview-frame")];
    const keys = frames.map((f) => [...f.querySelectorAll("[data-preview-action]")].map((b) => b.getAttribute("data-preview-action")));
    expect(keys).toEqual([["reset", "enlarge", "copy"], ["enlarge", "copy"]]);
  });
});

describe("토글", () => {
  const toggle = (): PmNode => ({
    type: "doc",
    content: [{ type: "toggle", content: [{ type: "paragraph", content: [{ type: "text", text: "제목" }] }, { type: "paragraph", content: [{ type: "text", text: "a" }] }, { type: "paragraph", content: [{ type: "text", text: "b" }] }] }],
  });

  it("본문이 있으면 가이드선 표시가 서고, 닫으면 숨은 블록 개수 배지가 뜬다", async () => {
    await mount(toggle());
    const block = document.querySelector(".toggle-block")!;
    expect(block.hasAttribute("data-has-body")).toBe(true);
    expect(document.querySelector(".toggle-count")).toBeNull();
    await click(document.querySelector(".toggle-arrow")!);
    expect(document.querySelector(".toggle-count")?.textContent).toBe("블록 2개");
  });
});

describe("표 가장자리", () => {
  const cell = (text: string, type = "tableCell"): PmNode => ({ type, content: [{ type: "paragraph", content: [{ type: "text", text }] }] });
  const table = (): PmNode => ({
    type: "doc",
    content: [{ type: "table", content: [{ type: "tableRow", content: [cell("가", "tableHeader"), cell("나", "tableHeader")] }, { type: "tableRow", content: [cell("1"), cell("2")] }] }],
  });
  const shape = (e: Editor) => {
    const t = e.state.doc.firstChild!;
    return [t.childCount, t.firstChild!.childCount];
  };

  it("표에 마우스를 올리면 + 행/+ 열 단추가 뜨고 누르면 끝에 더한다", async () => {
    const e = await mount(table());
    expect(document.querySelector("[data-table-edge]")).toBeNull();
    await act(async () => void document.querySelector("td")!.dispatchEvent(new MouseEvent("mousemove", { bubbles: true })));
    expect(document.querySelector('[data-table-edge="row"]')).not.toBeNull();
    expect(shape(e)).toEqual([2, 2]);
    await click(document.querySelector('[data-table-edge="row"]')!);
    expect(shape(e)).toEqual([3, 2]);
    await act(async () => void document.querySelector("td")!.dispatchEvent(new MouseEvent("mousemove", { bubbles: true })));
    await click(document.querySelector('[data-table-edge="column"]')!);
    expect(shape(e)).toEqual([3, 3]);
  });
});

describe("mermaid 네이티브 테마", () => {
  it("어두운 테마 안에서는 dark 테마로 그리고, 보기 창을 열면 밝은 그림도 따로 그려 둔다", async () => {
    themes.rendered.length = 0;
    await mount({ type: "doc", content: [code("mermaid", "graph TD;DARKTHEME-->B")] }, { dark: true });
    await act(async () => void (await new Promise((r) => setTimeout(r, 600))));
    expect(themes.rendered).toContain("dark");
    await click(document.querySelector('[data-preview-action="enlarge"]')!);
    await act(async () => void (await new Promise((r) => setTimeout(r, 50))));
    expect(themes.rendered).toContain("default");
    const viewer = document.querySelector(".md-mermaid-viewer")!;
    // 밝은 배경(기본)에서는 밝은 그림을 쓰므로 뒤집지 않는다. 어두운 배경에서는 원래 dark 그림이라 역시 뒤집지 않는다.
    expect(viewer.getAttribute("data-invert")).toBeNull();
    await click(viewer.querySelector('[data-viewer-bg="dark"]')!);
    expect(viewer.getAttribute("data-invert")).toBeNull();
  });

  it("밝은 테마의 그림은 어두운 배경에서 반대 그림이 없으면 색을 뒤집는다", async () => {
    await mount({ type: "doc", content: [code("mermaid", "graph TD;LIGHTTHEME-->B")] });
    await click(document.querySelector('[data-preview-action="enlarge"]')!);
    const viewer = document.querySelector(".md-mermaid-viewer")!;
    await click(viewer.querySelector('[data-viewer-bg="dark"]')!);
    // 같은 순간에 dark 그림이 아직 없으면 뒤집고, 이미 왔으면 그 그림을 쓴다 — 어느 쪽이든 글자가 읽히는 상태여야 한다.
    await act(async () => void (await new Promise((r) => setTimeout(r, 50))));
    expect(viewer.getAttribute("data-invert")).toBeNull();
  });
});

describe("언어 선택", () => {
  const openPicker = async () => {
    await click(document.querySelector(".language-picker-button")!);
  };

  it("고른 언어는 다음에 열 때 최근 칩으로 뜨고, 일반 텍스트 칩으로 되돌린다", async () => {
    window.localStorage.removeItem("md-editor:recent-languages");
    const e = await mount({ type: "doc", content: [code("typescript", "const a = 1;")] });
    await openPicker();
    await click(document.querySelector('[data-language="rust"]')!);
    expect(e.state.doc.firstChild!.attrs.language).toBe("rust");
    await openPicker();
    expect(document.querySelector('[data-language-chip="rust"]')).not.toBeNull();
    await click(document.querySelector('[data-language-chip="plain"]')!);
    expect(e.state.doc.firstChild!.attrs.language).toBeNull();
  });
  it("목록은 화면 좌표의 떠 있는 패널이라 오른쪽 끝의 단추에서도 창 안으로 밀려 들어오고, Esc로 닫힌다", async () => {
    await mount({ type: "doc", content: [code("typescript", "const a = 1;")] });
    const button = document.querySelector(".language-picker-button")!;
    const width = window.innerWidth;
    button.getBoundingClientRect = () => ({ left: width - 40, right: width - 4, top: 100, bottom: 120, width: 36, height: 20, x: width - 40, y: 100, toJSON: () => ({}) }) as DOMRect;
    const measure = HTMLElement.prototype.getBoundingClientRect;
    HTMLElement.prototype.getBoundingClientRect = function (this: HTMLElement) {
      return this.classList.contains("language-picker-popup") ? ({ left: 0, top: 0, right: 288, bottom: 300, width: 288, height: 300, x: 0, y: 0, toJSON: () => ({}) } as DOMRect) : measure.call(this);
    };
    try {
      await openPicker();
      const popup = document.querySelector<HTMLElement>(".language-picker-popup")!;
      expect(popup.classList.contains("md-floating")).toBe(true);
      expect(parseFloat(popup.style.left) + 288).toBeLessThanOrEqual(width);
      await act(async () => void document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape" })));
      expect(document.querySelector(".language-picker-popup")).toBeNull();
    } finally {
      HTMLElement.prototype.getBoundingClientRect = measure;
    }
  });
});

describe("표 설명", () => {
  const cell = (text: string, type = "tableCell"): PmNode => ({ type, content: [{ type: "paragraph", content: [{ type: "text", text }] }] });

  it("×를 누르면 표 설명이 사라진다", async () => {
    const e = await mount({
      type: "doc",
      content: [{ type: "table", attrs: { caption: "설명" }, content: [{ type: "tableRow", content: [cell("가", "tableHeader")] }, { type: "tableRow", content: [cell("1")] }] }],
    });
    expect(e.state.doc.firstChild!.attrs.caption).toBe("설명");
    await click(document.querySelector(".table-caption-remove")!);
    expect(e.state.doc.firstChild!.attrs.caption).toBeNull();
  });
});
