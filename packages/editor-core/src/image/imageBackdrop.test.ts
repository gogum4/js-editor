import { describe, expect, it } from "vitest";

import { backdropFor, BACKDROP_IMAGE_TYPES, imageBackdropFromStyle, imageBackdropKey, measureImagePixels, type ImageStats } from "./imageBackdrop";

/** `n`개의 같은 RGBA 픽셀. */
const pixels = (n: number, r: number, g: number, b: number, a: number): number[] => Array.from({ length: n }, () => [r, g, b, a]).flat();
const stats = (transparent: number, lum: number): ImageStats => ({ transparent, lum });

describe("measureImagePixels", () => {
  it("투명한 픽셀의 몫과 불투명한 부분의 평균 밝기를 잰다", () => {
    // 검은 선 1개 + 투명 3개
    const result = measureImagePixels([...pixels(1, 0, 0, 0, 255), ...pixels(3, 0, 0, 0, 0)]);
    expect(result.transparent).toBeCloseTo(0.75);
    expect(result.lum).toBeCloseTo(0);
  });

  it("흰 선은 밝고, 알파로 가중해 가장자리의 반투명 픽셀은 덜 센다", () => {
    const white = measureImagePixels([...pixels(1, 255, 255, 255, 255), ...pixels(1, 0, 0, 0, 60)]);
    expect(white.lum).toBeGreaterThan(0.75);
    expect(measureImagePixels(pixels(4, 255, 255, 255, 255)).lum).toBeCloseTo(1);
  });

  it("거의 보이지 않는 픽셀(알파 0.2 미만)은 밝기에 넣지 않는다", () => {
    const result = measureImagePixels([...pixels(1, 255, 255, 255, 40), ...pixels(1, 0, 0, 0, 255)]);
    expect(result.lum).toBeCloseTo(0);
  });

  it("보이는 픽셀이 없거나 비었으면 밝기는 0.5, 투명 비율은 0", () => {
    expect(measureImagePixels(pixels(4, 0, 0, 0, 0))).toEqual({ transparent: 1, lum: 0.5 });
    expect(measureImagePixels([])).toEqual({ transparent: 0, lum: 0.5 });
  });
});

describe("backdropFor", () => {
  const blackInk = stats(0.9, 0.07);
  const whiteInk = stats(0.9, 0.96);
  const mixed = stats(0.6, 0.5);

  it("off는 아무것도 깔지 않는다", () => {
    for (const s of [blackInk, whiteInk, mixed]) for (const skin of ["light", "dark"] as const) expect(backdropFor(s, "off", skin)).toBeNull();
  });

  it("auto: 어두운 스킨에서 어두운 잉크면 밝은 바탕, 밝은 잉크면 안 깐다", () => {
    expect(backdropFor(blackInk, "auto", "dark")).toBe("light");
    expect(backdropFor(whiteInk, "auto", "dark")).toBeNull();
  });

  it("auto: 밝은 스킨에서 밝은 잉크면 어두운 바탕, 어두운 잉크면 안 깐다", () => {
    expect(backdropFor(whiteInk, "auto", "light")).toBe("dark");
    expect(backdropFor(blackInk, "auto", "light")).toBeNull();
  });

  it("auto: 가운데 밝기(색이 섞인 로고·사진 컷아웃)는 어느 스킨에서도 건드리지 않는다", () => {
    expect(backdropFor(mixed, "auto", "dark")).toBeNull();
    expect(backdropFor(mixed, "auto", "light")).toBeNull();
    // 문턱 경계: 0.35 / 0.65 에서는 섞인 그림
    expect(backdropFor(stats(0.9, 0.35), "auto", "dark")).toBeNull();
    expect(backdropFor(stats(0.9, 0.65), "auto", "light")).toBeNull();
  });

  it("투명하지 않은 이미지(자체 배경)는 어느 모드에서도 안 깐다", () => {
    for (const mode of ["auto", "always"] as const) expect(backdropFor(stats(0.02, 0.05), mode, "dark")).toBeNull();
    expect(backdropFor(stats(0.14, 0.05), "auto", "dark")).toBeNull();
    expect(backdropFor(stats(0.15, 0.05), "auto", "dark")).toBe("light");
  });

  it("always: 투명한 이미지 전부에 깔되 잉크와 대비가 큰 쪽(어두운 잉크 → 밝은 바탕)", () => {
    expect(backdropFor(blackInk, "always", "dark")).toBe("light");
    expect(backdropFor(blackInk, "always", "light")).toBe("light");
    expect(backdropFor(whiteInk, "always", "light")).toBe("dark");
    expect(backdropFor(mixed, "always", "dark")).toBe("dark");
  });

  it("분석하지 못한 이미지(null)는 안 깐다", () => {
    expect(backdropFor(null, "always", "dark")).toBeNull();
    expect(backdropFor(undefined, "auto", "dark")).toBeNull();
  });
});

describe("imageBackdropFromStyle", () => {
  const reader = (vars: Record<string, string>) => (name: string) => vars[name] ?? "";

  it("변수가 없거나 off이거나 모르는 값이면 null(기본은 끔)", () => {
    expect(imageBackdropFromStyle(reader({}))).toBeNull();
    expect(imageBackdropFromStyle(reader({ "--md-image-backdrop": "off" }))).toBeNull();
    expect(imageBackdropFromStyle(reader({ "--md-image-backdrop": "sometimes" }))).toBeNull();
  });

  it("auto·always와 스킨의 밝기(--md-svg-bg)를 읽는다", () => {
    expect(imageBackdropFromStyle(reader({ "--md-image-backdrop": " AUTO ", "--md-svg-bg": "#171717" }))).toEqual({ mode: "auto", skin: "dark" });
    expect(imageBackdropFromStyle(reader({ "--md-image-backdrop": "always", "--md-svg-bg": "rgb(255, 255, 255)" }))).toEqual({ mode: "always", skin: "light" });
  });

  it("바탕색을 읽지 못하면 밝은 스킨으로 본다", () => {
    expect(imageBackdropFromStyle(reader({ "--md-image-backdrop": "auto" }))).toEqual({ mode: "auto", skin: "light" });
    expect(imageBackdropFromStyle(reader({ "--md-image-backdrop": "auto", "--md-svg-bg": "var(--x)" }))).toEqual({ mode: "auto", skin: "light" });
  });
});

describe("imageBackdropKey·BACKDROP_IMAGE_TYPES", () => {
  it("같은 설정은 같은 열쇠", () => {
    expect(imageBackdropKey({ mode: "auto", skin: "dark" })).toBe(imageBackdropKey({ mode: "auto", skin: "dark" }));
    expect(imageBackdropKey({ mode: "auto", skin: "dark" })).not.toBe(imageBackdropKey({ mode: "always", skin: "dark" }));
    expect(imageBackdropKey(null)).toBe("");
  });

  it("알파가 있는 형식만 대상이고 JPEG·SVG는 아니다", () => {
    for (const type of ["image/png", "image/webp", "image/gif", "image/avif"]) expect(BACKDROP_IMAGE_TYPES.has(type)).toBe(true);
    for (const type of ["image/jpeg", "image/svg+xml", "image/bmp"]) expect(BACKDROP_IMAGE_TYPES.has(type)).toBe(false);
  });
});
