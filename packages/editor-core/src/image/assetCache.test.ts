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
