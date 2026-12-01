// @vitest-environment happy-dom
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import type { AssetStore } from "../ports/types";
import { createAssetCache } from "./assetCache";

const DARK = { recolor: { fg: "#f5f5f5", bg: "#171717" } };
const SVG = '<svg xmlns="http://www.w3.org/2000/svg"><path stroke="black"/></svg>';
const PNG = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0, 0, 0, 0]);

function store(bytes: Uint8Array): AssetStore & { get: ReturnType<typeof vi.fn> } {
  return { put: vi.fn(), get: vi.fn(async () => bytes) } as never;
}

/** happy-dom은 `blob:` 주소를 읽지 못하므로 만든 Blob을 주소별로 기억해 둔다. */
const blobs = new Map<string, Blob>();
const realCreate = URL.createObjectURL.bind(URL);
beforeEach(() => {
  vi.spyOn(URL, "createObjectURL").mockImplementation((blob) => {
    const url = realCreate(blob);
    blobs.set(url, blob as Blob);
    return url;
  });
});
afterEach(() => vi.restoreAllMocks());
const textOf = (url: string) => blobs.get(url)!.text();

describe("createAssetCache — SVG 테마", () => {
  it("테마를 주면 맞춘 사본을, 안 주면 원본을 보이고 저장소는 한 번만 읽는다", async () => {
    const assets = store(new TextEncoder().encode(SVG));
    const cache = createAssetCache(assets);
    const original = await cache.loadUrl("h", "image/svg+xml");
    const themed = await cache.loadUrl("h", "image/svg+xml", DARK);
    expect(themed).not.toBe(original);
    expect(await textOf(original)).toBe(SVG);
    expect(await textOf(themed)).toContain('stroke="#f5f5f5"');
    expect(await cache.loadUrl("h", "image/svg+xml", { ...DARK })).toBe(themed);
    expect(assets.get).toHaveBeenCalledTimes(1);
  });

  it("형식을 모르는(빈 mime) SVG도 알아보고 맞춘다", async () => {
    const cache = createAssetCache(store(new TextEncoder().encode(SVG)));
    expect(await textOf(await cache.loadUrl("h", "", DARK))).toContain('stroke="#f5f5f5"');
  });

  it("SVG가 아니면 테마와 상관없이 같은 주소", async () => {
    const cache = createAssetCache(store(PNG));
    expect(await cache.loadUrl("h", "image/png", DARK)).toBe(await cache.loadUrl("h", "image/png"));
  });
});

describe("createAssetCache — 투명 이미지 분석(analyze)", () => {
  const JPEG = new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0, 0, 0, 0, 0, 0, 0, 0]);
  /** 검은 선 1개 + 투명 3개 */
  const DATA = new Uint8ClampedArray([0, 0, 0, 255, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]);
  let drawn: { width: number; height: number }[];

  beforeEach(() => {
    drawn = [];
    class FakeImage {
      src = "";
      naturalWidth = 400;
      naturalHeight = 200;
      decode = async () => {};
    }
    vi.stubGlobal("Image", FakeImage);
    const realCreate = document.createElement.bind(document);
    vi.spyOn(document, "createElement").mockImplementation(((tag: string) => {
      if (tag !== "canvas") return realCreate(tag);
      const canvas = { width: 0, height: 0, getContext: () => ({ drawImage: () => drawn.push({ width: canvas.width, height: canvas.height }), getImageData: () => ({ data: DATA }) }) };
      return canvas as never;
    }) as never);
  });
  afterEach(() => vi.unstubAllGlobals());

  it("PNG는 작게 줄여 그린 픽셀로 투명 비율·밝기를 재고, 이미지당 한 번만 읽는다", async () => {
    const assets = store(PNG);
    const cache = createAssetCache(assets);
    const first = await cache.analyze("h", "image/png");
    expect(first?.transparent).toBeCloseTo(0.75);
    expect(first?.lum).toBeCloseTo(0);
    await cache.analyze("h", "image/png");
    expect(assets.get).toHaveBeenCalledTimes(1);
    expect(drawn).toEqual([{ width: 96, height: 48 }]); // 너비 96으로 줄이고 비율을 지킨다
  });

  it("mime을 몰라도(빈 글자) 바이트로 PNG를 알아본다", async () => {
    expect((await createAssetCache(store(PNG)).analyze("h", ""))?.transparent).toBeCloseTo(0.75);
  });

  it("JPEG·SVG는 알파가 없거나 따로 처리하므로 읽지 않고 null", async () => {
    expect(await createAssetCache(store(JPEG)).analyze("j", "image/jpeg")).toBeNull();
    expect(await createAssetCache(store(new TextEncoder().encode(SVG))).analyze("s", "image/svg+xml")).toBeNull();
    expect(drawn).toEqual([]);
  });

  it("그림을 해독하지 못하면(깨진 이미지) null — 바탕을 깔지 않는다", async () => {
    class BrokenImage {
      src = "";
      decode = async () => {
        throw new Error("decode");
      };
    }
    vi.stubGlobal("Image", BrokenImage);
    expect(await createAssetCache(store(PNG)).analyze("h", "image/png")).toBeNull();
  });

  it("작은 이미지는 키우지 않는다(원래 너비까지만)", async () => {
    class Tiny {
      src = "";
      naturalWidth = 10;
      naturalHeight = 5;
      decode = async () => {};
    }
    vi.stubGlobal("Image", Tiny);
    await createAssetCache(store(PNG)).analyze("h", "image/png");
    expect(drawn).toEqual([{ width: 10, height: 5 }]);
  });
});
