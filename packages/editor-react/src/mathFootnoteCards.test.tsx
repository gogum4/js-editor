// @vitest-environment happy-dom
// 수식·각주 카드: 바깥 누름 저장(카드 안은 닫지 않음), 취소/저장 단추, 인라인↔블록 전환, LaTeX 칩, 각주 호버 미리보기·본문 되돌아가기.
import { Editor } from "@tiptap/core";
import { EditorContent } from "@tiptap/react";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { PmNode } from "@gogum4/editor-schema/pmDoc";
import { convertMath, jumpToFootnote, memoryPorts } from "@gogum4/editor-core";
import { withFixedIds } from "@gogum4/editor-core/testing";
import { EditorPortsProvider } from "./context";
import { createReactExtensions } from "./createReactExtensions";
import { FootnoteEditorHost } from "./hosts/FootnoteEditorHost";
import { MathEditorHost } from "./hosts/MathEditorHost";
import { closeFootnoteEditor, openFootnoteEditor } from "./stores/footnoteEditStore";
import { closeMathEditor, openMathEditor } from "./stores/mathEditStore";

vi.mock("mermaid", () => ({ default: { initialize: vi.fn(), parse: vi.fn(async () => true), render: vi.fn(async (id: string) => ({ svg: `<svg id="${id}"></svg>` })) } }));

const t = (text: string): PmNode => ({ type: "text", text });
const p = (...content: PmNode[]): PmNode => ({ type: "paragraph", content });

let root: Root | null = null;
let editor: Editor | null = null;

beforeEach(() => {
  (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  // happy-dom에는 execCommand가 없어 `insertText`만 흉내 낸다(React의 값 추적을 거치도록 원래 setter를 쓴다).
  document.execCommand = (_command: string, _ui?: boolean, value?: string) => {
    const area = document.activeElement as HTMLTextAreaElement;
    const next = area.value.slice(0, area.selectionStart) + (value ?? "") + area.value.slice(area.selectionEnd);
    Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(area, next);
    area.dispatchEvent(new Event("input", { bubbles: true }));
    return true;
  };
});
afterEach(() => {
  act(() => {
    closeMathEditor();
    closeFootnoteEditor();
  });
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
  editor = new Editor({ extensions: createReactExtensions(null, { ports }), content: withFixedIds(content) });
  root = createRoot(container);
  await act(async () => {
    root!.render(
      createElement(EditorPortsProvider, {
        ports,
        children: [createElement(EditorContent, { key: "c", editor }), createElement(MathEditorHost, { key: "m" }), createElement(FootnoteEditorHost, { key: "f" })],
      }),
    );
  });
  return editor;
}

const settle = () => act(async () => void (await new Promise((r) => setTimeout(r, 0))));
const nodeTypes = (e: Editor) => e.state.doc.content.content.map((n) => n.type.name);
const click = (el: Element) => act(async () => void el.dispatchEvent(new MouseEvent("click", { bubbles: true })));
const pointerDown = (el: Element) => act(async () => void el.dispatchEvent(new Event("pointerdown", { bubbles: true })));

function firstMath(e: Editor, type: string): { pos: number; latex: string } | null {
  let found: { pos: number; latex: string } | null = null;
  e.state.doc.descendants((node, pos) => {
    if (!found && node.type.name === type) found = { pos, latex: node.attrs.latex };
  });
  return found;
}

describe("수식 카드", () => {
  const doc = (): PmNode => ({ type: "doc", content: [p(t("앞 "), { type: "mathInline", attrs: { latex: "x^2" } }, t(" 뒤"))] });

  it("카드 안을 누르면 닫히지 않고, 바깥을 누르면 고친 글이 저장된다", async () => {
    const e = await mount(doc());
    await act(async () => openMathEditor(e, 3));
    await settle();
    const card = document.querySelector('[data-testid="math-editor"]')!;
    const area = card.querySelector("textarea")!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(area, "y^3");
      area.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await pointerDown(card.querySelector(".md-math-preview")!);
    expect(document.querySelector('[data-testid="math-editor"]')).not.toBeNull();
    await pointerDown(document.body);
    expect(document.querySelector('[data-testid="math-editor"]')).toBeNull();
    expect(firstMath(e, "mathInline")?.latex).toBe("y^3");
  });

  it("취소는 고친 글을 버리고, 저장은 반영한다", async () => {
    const e = await mount(doc());
    await act(async () => openMathEditor(e, 3));
    await settle();
    const area = document.querySelector('[data-testid="math-editor"] textarea') as HTMLTextAreaElement;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(area, "z");
      area.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await click(document.querySelectorAll(".md-card-actions .md-card-btn")[0]!);
    expect(firstMath(e, "mathInline")?.latex).toBe("x^2");

    await act(async () => openMathEditor(e, 3));
    await settle();
    const area2 = document.querySelector('[data-testid="math-editor"] textarea') as HTMLTextAreaElement;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(area2, "z");
      area2.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await click(document.querySelector("[data-math-save]")!);
    expect(firstMath(e, "mathInline")?.latex).toBe("z");
  });

  it("인라인 → 블록 → 인라인으로 바꾸면 문서가 따라 바뀌고 글은 보존된다", async () => {
    const e = await mount(doc());
    await act(async () => openMathEditor(e, 3));
    await settle();
    await click(document.querySelector('[data-math-kind="block"]')!);
    // 문단이 수식 앞·뒤로 갈라지고 가운데에 블록이 낀다.
    expect(nodeTypes(e)).toEqual(["paragraph", "mathBlock", "paragraph"]);
    expect(firstMath(e, "mathBlock")?.latex).toBe("x^2");
    expect(document.querySelector('[data-math-kind="block"]')?.getAttribute("aria-pressed")).toBe("true");

    await click(document.querySelector('[data-math-kind="inline"]')!);
    expect(firstMath(e, "mathInline")?.latex).toBe("x^2");
    expect(nodeTypes(e).filter((n) => n === "mathBlock")).toHaveLength(0);
  });

  it("수식만 든 문단을 블록으로 바꾸면 빈 문단을 남기지 않는다", async () => {
    const e = await mount({ type: "doc", content: [p({ type: "mathInline", attrs: { latex: "a" } })] });
    expect(convertMath(e, 1, true, "a")).not.toBeNull();
    // 맨 끝 빈 문단은 에디터의 끝 문단 확장이 둔 것이고, 수식 앞에는 빈 문단이 남지 않는다.
    expect(nodeTypes(e)[0]).toBe("mathBlock");
    expect(convertMath(e, 0, false, "a")).not.toBeNull();
    expect(nodeTypes(e)[0]).toBe("paragraph");
    expect(firstMath(e, "mathInline")?.latex).toBe("a");
  });

  it("LaTeX 칩은 커서 자리에 식을 넣는다", async () => {
    const e = await mount({ type: "doc", content: [p(t("가 "), { type: "mathInline", attrs: { latex: "" } }, t(" 나"))] });
    await act(async () => openMathEditor(e, 3));
    await settle();
    await click(document.querySelector('[data-math-snippet="frac"]')!);
    const area = document.querySelector('[data-testid="math-editor"] textarea') as HTMLTextAreaElement;
    expect(area.value).toBe("\\frac{}{}");
    expect(area.selectionStart).toBe(6);
  });
});

describe("각주", () => {
  const doc = (): PmNode => ({ type: "doc", content: [p(t("글"), { type: "footnote", attrs: { text: "각주 내용" } }), p(t("끝"))] });

  it("바깥을 누르면 저장하고, 카드 안 단추는 닫지 않는다", async () => {
    const e = await mount(doc());
    await act(async () => openFootnoteEditor(e, 2));
    await settle();
    const card = document.querySelector('[data-testid="footnote-editor"]')!;
    const area = card.querySelector("textarea")!;
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, "value")!.set!.call(area, "고침");
      area.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await pointerDown(card.querySelector(".md-card-hint")!);
    expect(document.querySelector('[data-testid="footnote-editor"]')).not.toBeNull();
    await pointerDown(document.body);
    expect(document.querySelector('[data-testid="footnote-editor"]')).toBeNull();
    let text = "";
    e.state.doc.descendants((n) => {
      if (n.type.name === "footnote") text = n.attrs.text;
    });
    expect(text).toBe("고침");
  });

  it("번호에 마우스를 올리면 내용 미리보기가 뜨고 내리면 사라진다", async () => {
    await mount(doc());
    const ref = document.querySelector("sup.footnote-ref")!;
    await act(async () => void ref.dispatchEvent(new MouseEvent("mouseover", { bubbles: true })));
    // React의 onMouseEnter는 mouseover로 합성된다.
    expect(document.querySelector(".footnote-preview")?.textContent).toContain("각주 내용");
    await act(async () => void ref.dispatchEvent(new MouseEvent("mouseout", { bubbles: true, relatedTarget: document.body })));
    expect(document.querySelector(".footnote-preview")).toBeNull();
  });

  it("미리보기에 각주 번호가 보이고, 키보드 포커스로도 열린다(Enter는 편집 창)", async () => {
    const e = await mount({ type: "doc", content: [p(t("가"), { type: "footnote", attrs: { text: "첫째" } }, t("나"), { type: "footnote", attrs: { text: "둘째" } })] });
    const before = JSON.stringify(e.getJSON());
    const refs = document.querySelectorAll<HTMLElement>("sup.footnote-ref");
    expect(refs[1]!.tabIndex).toBe(0);
    await act(async () => refs[1]!.focus());
    const preview = document.querySelector(".footnote-preview")!;
    expect(preview.querySelector(".footnote-preview-label")?.textContent).toBe("각주 2");
    expect(preview.textContent).toContain("둘째");
    await act(async () => void refs[1]!.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true })));
    await settle();
    expect(document.querySelector('[data-testid="footnote-editor"]')).not.toBeNull();
    expect(document.querySelector(".footnote-preview")).toBeNull();
    // Enter가 에디터로 가서 문단을 나누지 않는다.
    expect(JSON.stringify(e.getJSON())).toBe(before);
  });

  it("목록에서 내용이 빈 각주는 data-empty로 구분된다", async () => {
    await mount({ type: "doc", content: [p(t("가"), { type: "footnote", attrs: { text: "" } }, { type: "footnote", attrs: { text: "있음" } })] });
    const items = document.querySelectorAll(".footnote-list li");
    expect(items[0]!.getAttribute("data-empty")).toBe("true");
    expect(items[1]!.hasAttribute("data-empty")).toBe(false);
  });

  it("목록의 ↩ 본문을 누르면 본문의 각주가 선택된다", async () => {
    const e = await mount(doc());
    e.commands.setTextSelection(e.state.doc.content.size - 1);
    const back = document.querySelector(".footnote-list [data-footnote-back]") as HTMLElement;
    expect(back).not.toBeNull();
    await click(back);
    const sel = e.state.selection as unknown as { node?: { type: { name: string } } };
    expect(sel.node?.type.name).toBe("footnote");
    // 편집 창은 열리지 않는다(목록 항목 전체의 클릭과 구분).
    expect(document.querySelector('[data-testid="footnote-editor"]')).toBeNull();
    expect(jumpToFootnote(e.view, 5)).toBe(false);
  });
});
