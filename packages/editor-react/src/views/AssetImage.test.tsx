// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { memoryPorts, type EditorPorts } from "@gogum4/editor-core";
import { EditorPortsProvider } from "../context";
import { AssetImage } from "./AssetImage";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);
const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
const HASH = "a".repeat(64);
/** 검은 선 1개 + 투명 3개: 투명한 이미지에 어두운 잉크. */
const BLACK_INK = new Uint8ClampedArray([0, 0, 0, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
/** 흰 선 1개 + 투명 3개. */
const WHITE_INK = new Uint8ClampedArray([255, 255, 255, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);

let root: Root | null = null;
let host: HTMLElement;
let pixels: Uint8ClampedArray;

beforeEach(() => {
  host = document.createElement("div");
  document.body.appendChild(host);
  pixels = BLACK_INK;
  class FakeImage {
    src = "";
    naturalWidth = 4;
    naturalHeight = 1;
    decode = async () => {};
  }
  vi.stubGlobal("Image", FakeImage);
  const realCreate = document.createElement.bind(document);
  vi.spyOn(document, "createElement").mockImplementation(((tag: string) =>
    tag === "canvas" ? ({ width: 0, height: 0, getContext: () => ({ drawImage: () => {}, getImageData: () => ({ data: pixels }) }) } as never) : realCreate(tag)) as never);
  vi.spyOn(URL, "createObjectURL").mockImplementation(() => "blob:fake");
  // happy-dom은 조상의 CSS 변수를 물려받아 계산하지 않으므로, 실제 브라우저처럼 조상의 인라인 변수를 따라 올라가 읽게 한다.
  vi.spyOn(window, "getComputedStyle").mockImplementation(((el: Element) => ({
    getPropertyValue: (name: string) => {
      for (let node: Element | null = el; node; node = node.parentElement) {
        const value = (node as HTMLElement).style?.getPropertyValue(name);
        if (value) return value;
      }
      return "";
    },
  })) as never);
});

afterEach(() => {
  act(() => root?.unmount());
  root = null;
  host.remove();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

function ports(bytes: Uint8Array): EditorPorts {
  const base = memoryPorts();
  return { ...base, assets: { ...base.assets!, get: async () => bytes } } as EditorPorts;
}

/** `vars`는 이미지 자리의 조상에 둔 CSS 변수(소비자가 정하는 값). */
async function show(bytes: Uint8Array, mime: string, vars: Record<string, string>) {
  root = createRoot(host);
  await act(async () => {
    root!.render(
      <div style={vars as never}>
        <EditorPortsProvider ports={ports(bytes)}>
          <AssetImage hash={HASH} mime={mime} alt="그림" />
        </EditorPortsProvider>
      </div>,
    );
  });
  // 이미지를 읽고 분석하는 비동기 작업이 끝나 `<img>`가 나타날 때까지 기다린다.
  for (let i = 0; i < 50 && !host.querySelector("img"); i++) {
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 5));
    });
  }
  if (!host.querySelector("img")) console.log("DOM:", host.innerHTML);
  return host.querySelector("img");
}

const DARK = { "--md-svg-bg": "#171717", "--md-svg-fg": "#f5f5f5" };
const LIGHT = { "--md-svg-bg": "#ffffff", "--md-svg-fg": "#262626" };

describe("AssetImage — 투명한 이미지의 바탕", () => {
  it("설정이 없으면(기본 off) 바탕을 깔지 않는다", async () => {
    const img = await show(PNG, "image/png", DARK);
    expect(img).not.toBeNull();
    expect(img!.hasAttribute("data-md-image-backdrop")).toBe(false);
    expect(img!.style.background).toBe("");
  });

  it("auto: 어두운 스킨에서 어두운 잉크의 투명 PNG는 밝은 바탕을 깐다", async () => {
    const img = await show(PNG, "image/png", { ...DARK, "--md-image-backdrop": "auto" });
    expect(img!.getAttribute("data-md-image-backdrop")).toBe("light");
    expect(img!.style.background).toContain("--md-image-backdrop-light");
    expect(img!.style.background).toContain("#f4f4f5");
  });

  it("auto: 밝은 스킨에서는 어두운 잉크의 이미지에 바탕을 깔지 않는다", async () => {
    const img = await show(PNG, "image/png", { ...LIGHT, "--md-image-backdrop": "auto" });
    expect(img!.hasAttribute("data-md-image-backdrop")).toBe(false);
  });

  it("auto: 밝은 스킨에서 밝은 잉크의 이미지는 어두운 바탕을 깐다", async () => {
    pixels = WHITE_INK;
    const img = await show(PNG, "image/png", { ...LIGHT, "--md-image-backdrop": "auto" });
    expect(img!.getAttribute("data-md-image-backdrop")).toBe("dark");
    expect(img!.style.background).toContain("#27272a");
  });

  it("always: 어두운 잉크는 어느 스킨에서나 밝은 바탕을 깐다", async () => {
    const img = await show(PNG, "image/png", { ...LIGHT, "--md-image-backdrop": "always" });
    expect(img!.getAttribute("data-md-image-backdrop")).toBe("light");
  });

  it("파스텔 상자가 대부분이어도 상자 밖의 어두운 화살표·글자가 있으면 어두운 스킨에서 밝은 바탕을 깐다(평균 밝기는 높다)", async () => {
    const pastel = [219, 234, 254, 255];
    const slate = [30, 41, 59, 255];
    const clear = [0, 0, 0, 0];
    pixels = new Uint8ClampedArray([...Array(80).fill(pastel), ...Array(7).fill(slate), ...Array(200).fill(clear)].flat());
    const img = await show(PNG, "image/png", { ...DARK, "--md-image-backdrop": "auto" });
    expect(img!.getAttribute("data-md-image-backdrop")).toBe("light");
  });

  it("같은 그림도 밝은 스킨에서는 안 깐다(파스텔은 밝은 바탕에서도 보인다)", async () => {
    const pastel = [219, 234, 254, 255];
    const slate = [30, 41, 59, 255];
    const clear = [0, 0, 0, 0];
    pixels = new Uint8ClampedArray([...Array(80).fill(pastel), ...Array(7).fill(slate), ...Array(200).fill(clear)].flat());
    const img = await show(PNG, "image/png", { ...LIGHT, "--md-image-backdrop": "auto" });
    expect(img!.hasAttribute("data-md-image-backdrop")).toBe(false);
  });

  it("JPEG는 알파가 없어 어느 모드에서도 바탕을 깔지 않는다", async () => {
    const img = await show(JPEG, "image/jpeg", { ...DARK, "--md-image-backdrop": "always" });
    expect(img).not.toBeNull();
    expect(img!.hasAttribute("data-md-image-backdrop")).toBe(false);
  });

  it("투명하지 않은 이미지(자체 배경)는 바탕을 깔지 않는다", async () => {
    pixels = new Uint8ClampedArray([0, 0, 0, 255, 0, 0, 0, 255, 0, 0, 0, 255, 0, 0, 0, 255]);
    const img = await show(PNG, "image/png", { ...DARK, "--md-image-backdrop": "always" });
    expect(img!.hasAttribute("data-md-image-backdrop")).toBe(false);
  });
});
