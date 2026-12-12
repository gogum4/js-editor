// @vitest-environment happy-dom
// UI 개편 4: 목차 접기·계층선, 참고문헌 복사·첫 인용 점프, 참조 카드 재시도·삭제·키보드, 원문 상자 도구, 임베드 입력/너비, 주석·인용 칩.
import { Editor } from "@tiptap/core";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";

import { createCoreExtensions } from "../coreExtensions";
import { memoryPorts } from "../ports/memory";
import type { ReferenceResolver } from "../ports/types";
import { renderMermaid, peekMermaid } from "../mermaid/renderer";

let editor: Editor | null = null;
afterEach(() => {
  editor?.destroy();
  editor = null;
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});
const tick = () => new Promise((resolve) => setTimeout(resolve, 0));

function mount(options: Record<string, unknown>, content: unknown, ports: Record<string, unknown> = {}): Editor {
  const element = document.createElement("div");
  document.body.appendChild(element);
  editor = new Editor({ element, extensions: createCoreExtensions(new Y.Doc(), { ports: memoryPorts(ports), ...options } as never) });
  editor.commands.setContent(content as never);
  return editor;
}
const heading = (text: string, level: number) => ({ type: "heading", attrs: { level }, content: [{ type: "text", text }] });
const p = (...content: unknown[]) => ({ type: "paragraph", content });
const text = (value: string) => ({ type: "text", text: value });

describe("목차", () => {
  it("접으면 목록이 숨고 펼치면 돌아오며, 하위 제목에는 계층선 표시가 붙는다", () => {
    mount({ extras: { toc: true } }, { type: "doc", content: [{ type: "toc" }, heading("장", 1), heading("절", 2), p()] });
    const toc = document.querySelector<HTMLElement>(".md-toc")!;
    expect(toc.querySelectorAll("li")).toHaveLength(2);
    expect(toc.querySelector("li[data-depth='1']")).not.toBeNull();
    toc.querySelector<HTMLButtonElement>(".md-toc-toggle")!.click();
    expect(document.querySelector(".md-toc")!.getAttribute("data-collapsed")).toBe("true");
    expect(document.querySelectorAll(".md-toc li")).toHaveLength(0);
    document.querySelector<HTMLButtonElement>(".md-toc-toggle")!.click();
    expect(document.querySelectorAll(".md-toc li")).toHaveLength(2);
  });

  it("항목을 누르면 그 제목으로 부드럽게 스크롤하고, 움직임 줄이기에서는 바로 옮긴다", () => {
    const scrollIntoView = vi.fn();
    Element.prototype.scrollIntoView = scrollIntoView;
    const media = (reduce: boolean) => vi.spyOn(window, "matchMedia").mockImplementation(((query: string) => ({ matches: reduce && query.includes("reduce"), media: query }) as MediaQueryList) as never);
    const e = mount({ extras: { toc: true } }, { type: "doc", content: [{ type: "toc" }, heading("장", 1), p(), heading("절", 2), p()] });
    media(false);
    document.querySelectorAll<HTMLButtonElement>(".md-toc li button")[1]!.click();
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
    expect(scrollIntoView).toHaveBeenLastCalledWith({ behavior: "smooth", block: "start" });
    expect(e.state.selection.$from.parent.textContent).toBe("절");
    media(true);
    document.querySelectorAll<HTMLButtonElement>(".md-toc li button")[0]!.click();
    expect(scrollIntoView).toHaveBeenLastCalledWith({ behavior: "auto", block: "start" });
  });
});

describe("참고문헌", () => {
  it("↩는 그 키를 처음 인용한 자리로 가고, 복사는 항목 글을 클립보드에 둔다", async () => {
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const e = mount(
      { extras: { citations: { bibliography: true } } },
      { type: "doc", content: [p(text("앞 "), { type: "citation", attrs: { source: "@a1" } }, text(" 뒤 "), { type: "citation", attrs: { source: "@b2" } }), { type: "bibliography" }] },
      { citations: { entries: async (keys: readonly string[]) => keys.map((k) => `항목 ${k}`) } },
    );
    await tick();
    const second = document.querySelector<HTMLLIElement>('.md-bibliography li[data-key="b2"]')!;
    const buttons = second.querySelectorAll<HTMLButtonElement>(".md-bibliography-action");
    buttons[0]!.click();
    await tick();
    expect(writeText).toHaveBeenCalledWith("항목 b2");
    buttons[1]!.click();
    const nodeAfter = e.state.doc.resolve(e.state.selection.from).nodeAfter;
    expect(nodeAfter?.attrs.source).toBe("@b2");
  });
});

describe("참조 카드", () => {
  const doc = { type: "doc", content: [{ type: "reference", attrs: { kind: "page", id: "x" } }, p()] };

  it("못 불러오면 다시 시도로 읽고, 카드 지우기로 노드를 없앤다", async () => {
    let calls = 0;
    const resolver: ReferenceResolver = {
      resolve: async () => {
        calls += 1;
        if (calls === 1) throw new Error("실패");
        return { title: "제목", description: "" };
      },
    };
    const e = mount({ reference: true }, doc, { references: { page: resolver } });
    await tick();
    const card = () => document.querySelector<HTMLElement>(".md-reference")!;
    expect(card().getAttribute("data-state")).toBe("unresolved");
    card().querySelectorAll<HTMLButtonElement>(".md-reference-action")[0]!.click();
    await tick();
    expect(card().getAttribute("data-state")).toBe("ready");
    expect(calls).toBe(2);

    const gone = mount({ reference: true }, doc, { references: { page: { resolve: async () => null } satisfies ReferenceResolver } });
    await tick();
    document.querySelectorAll<HTMLButtonElement>(".md-reference-action")[1]!.click();
    expect(gone.state.doc.childCount).toBe(1);
    expect(e).toBeTruthy();
  });

  it("열 수 있는 카드는 키보드로 닿고 Enter로 연다", async () => {
    const open = vi.fn();
    mount({ reference: true }, doc, { references: { page: { resolve: async () => ({ title: "제목" }), open } satisfies ReferenceResolver } });
    await tick();
    const card = document.querySelector<HTMLElement>(".md-reference")!;
    expect(card.tabIndex).toBe(0);
    expect(card.getAttribute("role")).toBe("button");
    card.dispatchEvent(new KeyboardEvent("keydown", { key: "Enter", bubbles: true }));
    expect(open).toHaveBeenCalledTimes(1);
  });
});

describe("원문 상자", () => {
  it("헤더에서 접고 복사하고 지울 수 있다", async () => {
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const e = mount({ raw: true }, { type: "doc", content: [{ type: "raw", attrs: { text: "<div>a</div>" } }, p()] });
    const [collapse, copy, remove] = [...document.querySelectorAll<HTMLButtonElement>(".md-raw-tool")];
    collapse!.click();
    expect(document.querySelector<HTMLElement>(".md-raw-source")!.hidden).toBe(true);
    copy!.click();
    expect(writeText).toHaveBeenCalledWith("<div>a</div>");
    remove!.click();
    expect(e.state.doc.firstChild!.type.name).toBe("paragraph");
  });
});

describe("임베드 입력", () => {
  const empty = { type: "doc", content: [{ type: "embed", attrs: { provider: "", url: "" } }, p()] };

  it("지원 서비스 칩과 적용·취소 단추가 있고, 적용하면 카드가 된다", () => {
    const e = mount({ embed: true }, empty);
    expect(document.querySelectorAll(".md-embed-chip").length).toBeGreaterThanOrEqual(5);
    const input = document.querySelector<HTMLInputElement>(".md-embed-input")!;
    input.value = "https://www.youtube.com/watch?v=dQw4w9WgXcQ";
    document.querySelector<HTMLButtonElement>(".md-embed-apply")!.click();
    expect(e.state.doc.firstChild!.attrs.provider).toBe("youtube");
  });

  it("취소하면 주소 없는 카드가 사라진다", () => {
    const e = mount({ embed: true }, empty);
    document.querySelector<HTMLButtonElement>(".md-embed-cancel")!.click();
    expect(e.state.doc.firstChild!.type.name).toBe("paragraph");
  });

  it("너비 프리셋이 너비 속성을 바꾼다", () => {
    const e = mount({ embed: true }, { type: "doc", content: [{ type: "embed", attrs: { provider: "youtube", url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ" } }, p()] });
    Object.defineProperty(document.querySelector(".md-embed")!, "clientWidth", { value: 800, configurable: true });
    document.querySelector<HTMLButtonElement>('[data-width-preset="50"]')!.click();
    expect(e.state.doc.firstChild!.attrs.width).toBe(400);
  });
});

describe("인라인 칩", () => {
  it("원본을 열 수 있는 인용 칩에는 ↗ 표시가 달린다", () => {
    mount({ extras: { citations: true } }, { type: "doc", content: [p({ type: "citation", attrs: { source: "@a1" } })] }, { citations: { open: async () => {} } });
    expect(document.querySelector(".md-citation")!.hasAttribute("data-openable")).toBe(true);
  });

  it("태그는 클릭 동작이 있을 때만 손가락 커서 표시가 붙는다", () => {
    mount({ extras: { tags: { clickable: true } } }, { type: "doc", content: [p({ type: "tag", attrs: { name: "일" } })] });
    expect(document.querySelector(".md-tag")!.hasAttribute("data-clickable")).toBe(true);
  });
});

describe("mermaid 테마", () => {
  it("테마마다 따로 그리고 기억한다", async () => {
    vi.resetModules();
    const light = await renderMermaid("graph TD\nTHEME-->X", "default");
    const dark = await renderMermaid("graph TD\nTHEME-->X", "dark");
    expect(light.ok && dark.ok).toBe(true);
    expect(peekMermaid("graph TD\nTHEME-->X", "dark")).toEqual(dark);
    expect(peekMermaid("graph TD\nTHEME-->X", "default")).toEqual(light);
    // 실제 mermaid를 두 번 불러 그리므로 전체 시험이 몰릴 때 기본 5초를 넘길 수 있다.
  }, 30_000);
});
