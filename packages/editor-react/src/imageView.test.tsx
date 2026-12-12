// @vitest-environment happy-dom
// 이미지 블록: 읽는 중·오류·다시 시도, 막대 동작(확대·Alt·복사·삭제), 크기 손잡이와 px 배지, 막대 위치.
import { Editor } from "@tiptap/core";
import { EditorContent } from "@tiptap/react";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { type AssetStore, memoryPorts } from "@gogum4/editor-core";
import { EditorPortsProvider } from "./context";
import { createReactExtensions } from "./createReactExtensions";
import { imageFileName } from "./lib/imageActions";

let root: Root | null = null;
let editor: Editor | null = null;

const HASH = "a".repeat(64);
const MISSING = "b".repeat(64);
const PNG = Uint8Array.from(atob("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg=="), (c) => c.charCodeAt(0));

beforeEach(() => {
  (globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;
  if (!URL.createObjectURL) {
    URL.createObjectURL = () => "blob:test";
    URL.revokeObjectURL = () => {};
  }
});
afterEach(() => {
  act(() => root?.unmount());
  editor?.destroy();
  root = null;
  editor = null;
  document.body.innerHTML = "";
  vi.restoreAllMocks();
});

function store() {
  const gets: string[] = [];
  const assets: AssetStore = {
    put: async () => ({ hash: HASH, mime: "image/png" }),
    get: async (hash) => {
      gets.push(hash);
      if (hash === HASH) return PNG;
      throw new Error("없음");
    },
  };
  return { assets, gets };
}

async function mount(attrs: Record<string, unknown> = {}, assets: AssetStore = store().assets): Promise<Editor> {
  const notices: string[] = [];
  const ports = memoryPorts({ assets, notifier: { notice: (m) => void notices.push(m), error: () => {} } });
  (globalThis as { __notices?: string[] }).__notices = notices;
  const container = document.createElement("div");
  document.body.appendChild(container);
  editor = new Editor({
    extensions: createReactExtensions(null, { ports }),
    content: { type: "doc", content: [{ type: "image", attrs: { hash: HASH, mime: "image/png", ...attrs } }, { type: "paragraph" }] },
  });
  root = createRoot(container);
  await act(async () => {
    root!.render(createElement(EditorPortsProvider, { ports, children: createElement(EditorContent, { editor }) }));
  });
  await act(async () => {});
  return editor;
}

const select = async (e: Editor) => {
  await act(async () => void e.commands.setNodeSelection(0));
  await act(async () => {});
};
const click = async (selector: string) => {
  const target = document.querySelector<HTMLElement>(selector);
  expect(target, selector).not.toBeNull();
  await act(async () => target!.click());
};
const imageAttrs = (e: Editor) => e.getJSON().content![0]!.attrs as Record<string, unknown>;

describe("이미지 읽기 상태", () => {
  it("저장소에 있으면 이미지를 보인다", async () => {
    await mount();
    expect(document.querySelector("img[data-asset-hash]")).not.toBeNull();
    expect(document.querySelector(".image-placeholder")).toBeNull();
  });

  it("읽는 동안은 뼈대(스켈레톤) 자리표시를 보인다", async () => {
    let release: (bytes: Uint8Array) => void = () => {};
    const slow: AssetStore = { put: async () => ({ hash: HASH, mime: "image/png" }), get: () => new Promise((resolve) => (release = resolve)) };
    await mount({}, slow);
    const placeholder = document.querySelector(".image-placeholder")!;
    expect(placeholder.getAttribute("data-asset-state")).toBe("loading");
    expect(placeholder.getAttribute("aria-busy")).toBe("true");
    await act(async () => release(PNG));
    expect(document.querySelector(".image-placeholder")).toBeNull();
  });

  it("읽지 못하면 안내와 '다시 시도'가 보이고, 누르면 다시 읽는다", async () => {
    const { assets, gets } = store();
    await mount({ hash: MISSING }, assets);
    const box = document.querySelector(".image-placeholder")!;
    expect(box.getAttribute("data-asset-state")).toBe("error");
    expect(box.textContent).toContain("불러오지 못했어요");
    const before = gets.length;
    await click("[data-image-retry]");
    await act(async () => {});
    expect(gets.length).toBeGreaterThan(before);
  });
});

describe("이미지 막대", () => {
  it("선택하면 정렬·너비·확대·Alt·복사·저장·삭제가 보인다", async () => {
    const e = await mount();
    // 처음 선택은 이미지 자신일 수 있으니 글 쪽으로 옮겨 막대가 없는 상태를 만든다.
    await act(async () => void e.commands.setTextSelection(e.state.doc.content.size - 1));
    await act(async () => {});
    expect(document.querySelector(".image-toolbar")).toBeNull();
    await select(e);
    const toolbar = document.querySelector(".image-toolbar")!;
    expect(toolbar).not.toBeNull();
    for (const action of ["zoom", "alt", "copy", "save", "remove"]) expect(toolbar.querySelector(`[data-image-action="${action}"]`), action).not.toBeNull();
    expect(toolbar.querySelector('[data-image-align="center"]')).not.toBeNull();
    expect(toolbar.querySelector('[data-image-preset="50"]')).not.toBeNull();
    await click('[data-image-align="center"]');
    expect(imageAttrs(e).textAlign).toBe("center");
  });

  it("삭제 단추는 이미지 블록을 지운다", async () => {
    const e = await mount();
    await select(e);
    await click('[data-image-action="remove"]');
    expect(e.getJSON().content!.some((n) => n.type === "image")).toBe(false);
  });

  it("Alt 단추: 입력 창에서 대체 텍스트를 저장한다", async () => {
    const e = await mount({ alt: "예전" });
    await select(e);
    await click('[data-image-action="alt"]');
    const input = document.querySelector<HTMLInputElement>(".image-alt-panel input")!;
    expect(input.value).toBe("예전");
    await act(async () => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, "새 설명");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    await act(async () => void input.form!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
    expect(imageAttrs(e).alt).toBe("새 설명");
    expect(document.querySelector(".image-alt-panel")).toBeNull();
  });

  it("확대 단추와 더블클릭이 라이트박스를 열고, Esc·닫기·바깥 누름이 닫는다", async () => {
    const e = await mount();
    await select(e);
    await click('[data-image-action="zoom"]');
    const dialog = document.querySelector('[role="dialog"].image-lightbox');
    expect(dialog).not.toBeNull();
    expect(dialog!.getAttribute("aria-modal")).toBe("true");
    await act(async () => void document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    expect(document.querySelector(".image-lightbox")).toBeNull();
    await act(async () => void document.querySelector(".image-frame")!.dispatchEvent(new MouseEvent("dblclick", { bubbles: true })));
    expect(document.querySelector(".image-lightbox")).not.toBeNull();
    await click(".image-lightbox-close");
    expect(document.querySelector(".image-lightbox")).toBeNull();
    await act(async () => void document.querySelector(".image-frame")!.dispatchEvent(new MouseEvent("dblclick", { bubbles: true })));
    await act(async () => void document.querySelector(".image-lightbox")!.dispatchEvent(new MouseEvent("mousedown", { bubbles: true })));
    expect(document.querySelector(".image-lightbox")).toBeNull();
  });

  it("복사: 클립보드에 PNG를 쓰고 안내한다. 실패하면 실패를 안내한다", async () => {
    const e = await mount();
    await select(e);
    const write = vi.fn().mockResolvedValue(undefined);
    vi.stubGlobal("ClipboardItem", class { constructor(public items: Record<string, Blob>) {} });
    Object.defineProperty(navigator, "clipboard", { value: { write }, configurable: true });
    await click('[data-image-action="copy"]');
    await act(async () => {});
    expect(write).toHaveBeenCalledTimes(1);
    expect((globalThis as { __notices?: string[] }).__notices).toContain("이미지를 복사했어요");
    write.mockRejectedValueOnce(new Error("거절"));
    await click('[data-image-action="copy"]');
    await act(async () => {});
    expect((globalThis as { __notices?: string[] }).__notices).toContain("이미지를 복사하지 못했어요");
  });

  it("위쪽 자리가 모자라면 막대가 이미지 안쪽 위로 옮겨 간다", async () => {
    const e = await mount();
    const original = Element.prototype.getBoundingClientRect;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      if (this.classList.contains("image-frame")) return { top: 10, bottom: 110, left: 0, right: 100, width: 100, height: 100, x: 0, y: 10, toJSON() {} } as DOMRect;
      return original.call(this);
    });
    await select(e);
    expect(document.querySelector(".image-toolbar")!.getAttribute("data-placement")).toBe("inside");
  });
});

describe("크기 손잡이", () => {
  it("끄는 동안 px 배지가 보이고 놓으면 사라진다", async () => {
    const e = await mount();
    await select(e);
    const handle = document.querySelector<HTMLElement>('.image-resize-handle[data-side="right"]')!;
    expect(handle.getAttribute("aria-orientation")).toBe("vertical");
    expect(document.querySelector(".image-size-badge")).toBeNull();
    await act(async () => void handle.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, clientX: 100 })));
    expect(document.querySelector(".image-size-badge")).not.toBeNull();
    await act(async () => void window.dispatchEvent(new PointerEvent("pointerup")));
    expect(document.querySelector(".image-size-badge")).toBeNull();
  });
  it("배지는 px와 함께 본문 폭에 대한 %를 보인다", async () => {
    const e = await mount();
    await select(e);
    const original = Element.prototype.getBoundingClientRect;
    vi.spyOn(Element.prototype, "getBoundingClientRect").mockImplementation(function (this: Element) {
      const box = (width: number) => ({ top: 0, bottom: 100, left: 0, right: width, width, height: 100, x: 0, y: 0, toJSON() {} }) as DOMRect;
      if (this.classList.contains("image-frame")) return box(360);
      if (this.querySelector(":scope > .image-frame")) return box(692);
      return original.call(this);
    });
    const handle = document.querySelector<HTMLElement>('.image-resize-handle[data-side="right"]')!;
    await act(async () => void handle.dispatchEvent(new PointerEvent("pointerdown", { bubbles: true, button: 0, clientX: 100 })));
    expect(document.querySelector(".image-size-badge")!.textContent).toBe("360px · 52%");
    await act(async () => void window.dispatchEvent(new PointerEvent("pointerup")));
  });
});

describe("저장 이름", () => {
  it("해시 앞 8자와 형식 확장자로 정한다", () => {
    expect(imageFileName(HASH, "image/jpeg")).toBe("image-aaaaaaaa.jpg");
    expect(imageFileName(HASH, "image/x-unknown")).toBe("image-aaaaaaaa.img");
  });
});
