// @vitest-environment happy-dom
// 코드 블록: 줄 번호·강조 줄 실시간 표시, 보기 전환 단추, 복사 피드백. 할 일: 상태 빠른 선택.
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

vi.mock("mermaid", () => ({ default: { initialize: vi.fn(), parse: vi.fn(async () => true), render: vi.fn(async (id: string) => ({ svg: `<svg id="${id}"></svg>` })) } }));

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

async function mount(content: PmNode): Promise<Editor> {
  const ports = memoryPorts();
  const container = document.createElement("div");
  document.body.appendChild(container);
  editor = new Editor({ extensions: createReactExtensions(null, { ports, extras: { taskStatus: true } }), content: withFixedIds(content) });
  root = createRoot(container);
  await act(async () => {
    root!.render(createElement(EditorPortsProvider, { ports, children: createElement(EditorContent, { editor }) }));
  });
  return editor;
}

const code = (text: string, meta: string | null): PmNode => ({ type: "codeBlock", attrs: { language: "text", meta }, content: [{ type: "text", text }] });
const click = (el: Element) => act(async () => void el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
const metaOf = (e: Editor) => e.state.doc.firstChild?.attrs.meta;

describe("코드 블록", () => {
  it("meta의 줄 번호와 강조 줄을 편집 화면에서 그린다", async () => {
    await mount({ type: "doc", content: [code("a\nb\nc", "{2} showLineNumbers")] });
    expect(document.querySelector(".code-lines")?.textContent).toBe("1\n2\n3");
    expect(document.querySelectorAll(".code-hl")).toHaveLength(1);
    expect(document.querySelector(".code-block-badge")?.textContent).toBe("강조 1줄");
    expect(document.querySelector("pre")?.hasAttribute("data-line-numbers")).toBe(true);
  });

  it("글이 늘면 줄 번호 칸도 따라 늘어난다", async () => {
    const e = await mount({ type: "doc", content: [code("a", "showLineNumbers")] });
    expect(document.querySelector(".code-lines")?.textContent).toBe("1");
    await act(async () => void e.commands.insertContentAt(2, "\nb\nc"));
    expect(document.querySelector(".code-lines")?.textContent).toBe("1\n2\n3");
  });

  it("줄 번호 단추가 meta를 바꾸고 다른 메타는 지키며, 제목 배지가 보인다", async () => {
    const e = await mount({ type: "doc", content: [code("a\nb", 'title="a.ts" {1}')] });
    expect(document.querySelector(".code-block-title")?.textContent).toBe("a.ts");
    expect(document.querySelector(".code-lines")).toBeNull();
    await click(document.querySelector('[data-code-tool="lines"]')!);
    expect(metaOf(e)).toBe('title="a.ts" {1} showLineNumbers');
    expect(document.querySelector(".code-lines")).not.toBeNull();
    await click(document.querySelector('[data-code-tool="lines"]')!);
    expect(metaOf(e)).toBe('title="a.ts" {1}');
  });

  it("줄바꿈을 켜면 줄 번호·강조 띠를 숨기고, 들여쓰기 가이드는 화면 표시만 바꾼다", async () => {
    const e = await mount({ type: "doc", content: [code("a\nb", "{1} showLineNumbers")] });
    const before = JSON.stringify(e.getJSON());
    await click(document.querySelector('[data-code-tool="wrap"]')!);
    expect(document.querySelector(".code-block")?.hasAttribute("data-wrap")).toBe(true);
    expect(document.querySelector(".code-lines")).toBeNull();
    expect(document.querySelector(".code-hl")).toBeNull();
    await click(document.querySelector('[data-code-tool="guides"]')!);
    expect(document.querySelector(".code-block")?.hasAttribute("data-guides")).toBe(true);
    expect(document.querySelector('[data-code-tool="guides"]')?.getAttribute("aria-pressed")).toBe("true");
    expect(JSON.stringify(e.getJSON())).toBe(before);
  });

  it("복사하면 확인 표시가 뜨고 잠시 뒤 돌아온다", async () => {
    vi.useFakeTimers();
    try {
      Object.defineProperty(navigator, "clipboard", { value: { writeText: vi.fn(async () => {}) }, configurable: true });
      await mount({ type: "doc", content: [code("x", null)] });
      await click(document.querySelector(".code-block-copy")!);
      expect(document.querySelector(".code-block-copy")?.getAttribute("data-state")).toBe("copied");
      expect(document.querySelector(".code-block-copy svg")).not.toBeNull();
      await act(async () => void vi.advanceTimersByTime(1600));
      expect(document.querySelector(".code-block-copy")?.getAttribute("data-state")).toBe("idle");
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("할 일 상태 빠른 선택", () => {
  const task = (status: string | null = null): PmNode => ({
    type: "doc",
    content: [{ type: "taskList", content: [{ type: "taskItem", attrs: { checked: false, status }, content: [{ type: "paragraph", content: [{ type: "text", text: "일" }] }] }] }],
  });
  const statusOf = (e: Editor) => e.state.doc.firstChild?.firstChild?.attrs.status;

  it("단추를 누르면 6가지 선택이 뜨고 고르면 상태가 바뀐다", async () => {
    const e = await mount(task());
    await click(document.querySelector(".task-status-btn")!);
    const picks = [...document.querySelectorAll("[data-task-status-pick]")] as HTMLElement[];
    expect(picks.map((p) => p.dataset.taskStatusPick)).toEqual(["", "/", ">", "?", "!", "-"]);
    await click(picks[4]!);
    expect(statusOf(e)).toBe("!");
    expect(document.querySelector("li")?.getAttribute("data-status")).toBe("important");
    expect(document.querySelector(".task-status-menu")).toBeNull();
  });

  it("지금 상태가 목록에 표시되고, '할 일'을 고르면 상태가 지워진다", async () => {
    const e = await mount(task("?"));
    await click(document.querySelector(".task-status-btn")!);
    expect(document.querySelector('[data-task-status-pick="?"]')?.getAttribute("aria-checked")).toBe("true");
    await click(document.querySelector('[data-task-status-pick=""]')!);
    expect(statusOf(e)).toBeNull();
  });

  it("바깥을 누르면 목록이 닫힌다", async () => {
    await mount(task());
    await click(document.querySelector(".task-status-btn")!);
    expect(document.querySelector(".task-status-menu")).not.toBeNull();
    await act(async () => void document.body.dispatchEvent(new Event("pointerdown", { bubbles: true })));
    expect(document.querySelector(".task-status-menu")).toBeNull();
  });
});
