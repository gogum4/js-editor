import { describe, expect, it } from "vitest";

import { backdropFor, BACKDROP_IMAGE_TYPES, imageBackdropFromStyle, imageBackdropKey, measureImagePixels, type ImageStats } from "./imageBackdrop";

type Rgba = [number, number, number, number];
/** 같은 RGBA 픽셀 n개를 이어 붙여 ImageData.data처럼 만든다. */
const run = (n: number, pixel: Rgba): number[] => Array.from({ length: n }, () => pixel).flat();
const TRANSPARENT: Rgba = [0, 0, 0, 0];
const BLACK: Rgba = [0, 0, 0, 255];
const WHITE: Rgba = [255, 255, 255, 255];
const PASTEL: Rgba = [219, 234, 254, 255]; // #dbeafe
const SLATE: Rgba = [30, 41, 59, 255]; // #1e293b — 파스텔 그림의 화살표·글자 색

/** 테두리 투명 비율을 따로 주지 않으면 전체 투명 비율과 같게 둔다(예전 시험이 그대로 맞도록). */
const stats = (over: Partial<ImageStats> = {}): ImageStats => {
  const base = { transparent: 0.9, lum: 0.5, dark: 0, light: 0, flat: 1, ...over };
  return { ...base, border: over.border ?? base.transparent };
};

describe("measureImagePixels", () => {
  it("투명한 픽셀의 몫과 보이는 부분의 평균 밝기를 잰다", () => {
    const result = measureImagePixels([...run(1, BLACK), ...run(3, TRANSPARENT)]);
    expect(result.transparent).toBeCloseTo(0.75);
    expect(result.lum).toBeCloseTo(0);
    expect(result.dark).toBeCloseTo(1);
    expect(result.light).toBeCloseTo(0);
  });

  it("흰 픽셀은 밝은 쪽, 알파로 가중해 가장자리의 반투명 픽셀은 덜 센다", () => {
    expect(measureImagePixels(run(4, WHITE))).toMatchObject({ dark: 0, light: 1 });
    const mixed = measureImagePixels([...run(1, WHITE), ...run(1, [0, 0, 0, 60])]);
    expect(mixed.light).toBeGreaterThan(0.75);
    expect(mixed.dark).toBeLessThan(0.25);
  });

  it("파스텔(0.91)은 밝은 스킨에서도 보이는 색이라 '안 보이는 밝은 픽셀'로 세지 않는다", () => {
    expect(measureImagePixels(run(4, PASTEL)).light).toBe(0);
  });

  it("밝기가 0.93을 넘어도 색조가 있는 연한 칠(연한 파랑·초록)은 흰 잉크로 세지 않고, 순백·옅은 회색은 센다", () => {
    const paleBlue: Rgba = [240, 249, 255, 255]; // #f0f9ff — 밝기 0.97, 채도 0.06
    const paleGreen: Rgba = [236, 253, 245, 255]; // #ecfdf5
    expect(measureImagePixels(run(4, paleBlue)).light).toBe(0);
    expect(measureImagePixels(run(4, paleGreen)).light).toBe(0);
    expect(measureImagePixels(run(4, WHITE)).light).toBe(1);
    expect(measureImagePixels(run(4, [245, 245, 245, 255])).light).toBe(1);
    expect(measureImagePixels(run(4, [248, 250, 252, 255])).light).toBe(1); // #f8fafc: 거의 무채색
  });

  it("거의 보이지 않는 픽셀(알파 0.2 미만)은 세지 않는다", () => {
    const result = measureImagePixels([...run(1, [255, 255, 255, 40]), ...run(1, BLACK)]);
    expect(result.light).toBe(0);
    expect(result.dark).toBeCloseTo(1);
  });

  it("파스텔 상자가 대부분이어도 상자 밖의 어두운 잉크가 있으면 dark에 잡힌다(평균 밝기는 높다)", () => {
    // 사용자 그림 같은 모양: 파스텔 상자 + 슬레이트 화살표·글자 + 투명 바탕
    const result = measureImagePixels([...run(80, PASTEL), ...run(7, SLATE), ...run(200, TRANSPARENT)]);
    expect(result.lum).toBeGreaterThan(0.8);
    expect(result.dark).toBeCloseTo(7 / 87, 2);
    expect(result.flat).toBeCloseTo(1);
  });

  it("색이 평평한 그림은 flat이 높고 연속색(사진·그라데이션)은 낮다", () => {
    const flat = measureImagePixels([...run(50, PASTEL), ...run(30, SLATE), ...run(20, TRANSPARENT)]);
    expect(flat.flat).toBeGreaterThan(0.95);
    const gradient: number[] = [];
    for (let i = 0; i < 4096; i++) gradient.push((i & 15) * 16, ((i >> 4) & 15) * 16, ((i >> 8) & 15) * 16, 255); // 4096가지 색이 한 번씩
    expect(measureImagePixels(gradient).flat).toBeLessThan(0.05);
  });

  it("보이는 픽셀이 없거나 비었으면 밝기는 0.5, 나머지는 0", () => {
    expect(measureImagePixels(run(4, TRANSPARENT))).toEqual({ transparent: 1, border: 1, lum: 0.5, dark: 0, light: 0, flat: 0 });
    expect(measureImagePixels([])).toEqual({ transparent: 0, border: 0, lum: 0.5, dark: 0, light: 0, flat: 0 });
  });
});

describe("measureImagePixels — 테두리(border)", () => {
  /** w×h 그림: 안쪽 사각형(margin 만큼 띄움)만 칠하고 바깥은 투명. margin 0이면 꽉 채운다. */
  const framed = (w: number, h: number, margin: number): number[] => {
    const out: number[] = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) out.push(...(x >= margin && x < w - margin && y >= margin && y < h - margin ? PASTEL : TRANSPARENT));
    return out;
  };

  it("너비를 모르면 테두리 투명 비율은 전체 투명 비율과 같다", () => {
    const r = measureImagePixels([...run(3, BLACK), ...run(1, TRANSPARENT)]);
    expect(r.border).toBe(r.transparent);
  });

  it("여백이 얇아 전체 투명 비율은 낮아도(15% 미만) 테두리는 비어 있으면 1이다", () => {
    const r = measureImagePixels(framed(40, 20, 2), 40);
    expect(r.transparent).toBeLessThan(0.3);
    expect(r.border).toBe(1);
    const thin = measureImagePixels(framed(100, 60, 2), 100);
    expect(thin.transparent).toBeLessThan(0.15);
    expect(thin.border).toBe(1);
  });

  it("꽉 채운 그림(여백 없음)은 테두리가 하나도 안 비어 있다", () => {
    expect(measureImagePixels(framed(40, 20, 0), 40).border).toBe(0);
  });

  it("모서리만 투명한 둥근 카드는 테두리 투명 비율이 낮다", () => {
    const card = framed(40, 20, 0);
    for (const [x, y] of [[0, 0], [1, 0], [0, 1], [39, 0], [38, 0], [39, 1], [0, 19], [1, 19], [0, 18], [39, 19], [38, 19], [39, 18]]) card.splice((y * 40 + x) * 4, 4, ...TRANSPARENT);
    const r = measureImagePixels(card, 40);
    expect(r.border).toBeLessThan(0.2);
    expect(r.transparent).toBeLessThan(0.02);
  });

  it("행을 다 채우지 못한 데이터(너비와 안 맞음)에서도 멈추지 않고 전체 비율로 되돌린다", () => {
    const r = measureImagePixels(run(4, BLACK), 96); // 96px 너비인데 픽셀은 4개
    expect(r.border).toBe(r.transparent);
  });
});

describe("backdropFor", () => {
  const blackInk = stats({ dark: 1, lum: 0.07 });
  const whiteInk = stats({ light: 1, lum: 0.96 });
  const pastelWithDarkInk = stats({ dark: 0.07, lum: 0.83 }); // 사용자 그림

  it("off는 아무것도 깔지 않는다", () => {
    for (const s of [blackInk, whiteInk, pastelWithDarkInk]) for (const skin of ["light", "dark"] as const) expect(backdropFor(s, "off", skin)).toBeNull();
  });

  it("auto: 어두운 스킨에서 어두운 픽셀이 있으면 밝은 바탕, 없으면 안 깐다", () => {
    expect(backdropFor(blackInk, "auto", "dark")).toBe("light");
    expect(backdropFor(whiteInk, "auto", "dark")).toBeNull();
  });

  it("auto: 밝은 스킨에서 밝은 픽셀이 있으면 어두운 바탕, 없으면 안 깐다", () => {
    expect(backdropFor(whiteInk, "auto", "light")).toBe("dark");
    expect(backdropFor(blackInk, "auto", "light")).toBeNull();
  });

  it("auto: 파스텔 상자 + 어두운 화살표·글자(평균은 밝다)도 어두운 스킨에서는 밝은 바탕, 밝은 스킨에서는 안 깐다", () => {
    expect(backdropFor(pastelWithDarkInk, "auto", "dark")).toBe("light");
    expect(backdropFor(pastelWithDarkInk, "auto", "light")).toBeNull();
  });

  it("auto(밝은 스킨): 어두운 잉크가 2% 이상이면 흰 칸이 많아도 어두운 바탕을 깔지 않는다 — 밝은 바탕에서 읽도록 그린 그림(흰 칸 + 검은 글자)", () => {
    const whiteBoxesDarkText = stats({ light: 0.3, dark: 0.05 });
    expect(backdropFor(whiteBoxesDarkText, "auto", "light")).toBeNull();
    // 어두운 잉크가 거의 없는 흰 잉크 그림은 그대로 어두운 바탕(2% 미만 경계)
    expect(backdropFor(stats({ light: 0.3, dark: 0.019 }), "auto", "light")).toBe("dark");
    expect(backdropFor(stats({ light: 0.3, dark: 0.02 }), "auto", "light")).toBeNull();
  });

  it("auto(어두운 스킨): 흰 칸 + 검은 글자는 어두운 글자가 있으면 밝은 바탕을 깐다(흰 칸은 밝은 바탕에서 어울린다)", () => {
    expect(backdropFor(stats({ light: 0.3, dark: 0.05 }), "auto", "dark")).toBe("light");
  });

  it("auto: 안 보이는 픽셀이 3% 미만이면(작은 얼룩) 건드리지 않는다", () => {
    expect(backdropFor(stats({ dark: 0.029 }), "auto", "dark")).toBeNull();
    expect(backdropFor(stats({ dark: 0.03 }), "auto", "dark")).toBe("light");
    expect(backdropFor(stats({ light: 0.029 }), "auto", "light")).toBeNull();
  });

  it("auto: 색이 평평하지 않은 그림(사진 컷아웃·그라데이션)은 어두운 픽셀이 많아도 건드리지 않는다", () => {
    expect(backdropFor(stats({ dark: 0.4, flat: 0.25 }), "auto", "dark")).toBeNull();
    expect(backdropFor(stats({ light: 0.4, flat: 0.25 }), "auto", "light")).toBeNull();
    expect(backdropFor(stats({ dark: 0.4, flat: 0.6 }), "auto", "dark")).toBe("light");
  });

  it("투명하지 않은 이미지(자체 배경)는 어느 모드에서도 안 깐다", () => {
    for (const mode of ["auto", "always"] as const) expect(backdropFor(stats({ transparent: 0.02, dark: 1 }), mode, "dark")).toBeNull();
    expect(backdropFor(stats({ transparent: 0.14, dark: 1 }), "auto", "dark")).toBeNull();
    expect(backdropFor(stats({ transparent: 0.15, dark: 1 }), "auto", "dark")).toBe("light");
  });

  it("always: 투명한 이미지 전부에 깔되 안 보이는 잉크가 더 많은 쪽을 살린다", () => {
    expect(backdropFor(blackInk, "always", "dark")).toBe("light");
    expect(backdropFor(blackInk, "always", "light")).toBe("light");
    expect(backdropFor(whiteInk, "always", "light")).toBe("dark");
    expect(backdropFor(pastelWithDarkInk, "always", "light")).toBe("light"); // 어두운 잉크가 있으므로 밝은 바탕(평균은 밝지만)
  });

  it("always: 안 보이는 잉크가 둘 다 없으면 평균 밝기로(어두우면 밝은 바탕)", () => {
    expect(backdropFor(stats({ lum: 0.3 }), "always", "dark")).toBe("light");
    expect(backdropFor(stats({ lum: 0.55 }), "always", "dark")).toBe("dark");
  });

  it("테두리가 대부분 비어 있으면 전체 투명 비율이 낮아도(바짝 자른 그림) 배경이 없는 그림으로 본다", () => {
    expect(backdropFor(stats({ transparent: 0.05, border: 0.9, dark: 1 }), "auto", "dark")).toBe("light");
    expect(backdropFor(stats({ transparent: 0.05, border: 0.8, dark: 1 }), "auto", "dark")).toBe("light");
    expect(backdropFor(stats({ transparent: 0.05, border: 0.79, dark: 1 }), "auto", "dark")).toBeNull();
    expect(backdropFor(stats({ transparent: 0.05, border: 0.9, lum: 0.3 }), "always", "dark")).toBe("light");
  });

  it("모서리만 투명한 카드(전체 5%·테두리 10%)는 어느 모드에서도 자체 배경이 있는 이미지로 본다", () => {
    for (const mode of ["auto", "always"] as const) expect(backdropFor(stats({ transparent: 0.05, border: 0.1, dark: 1 }), mode, "dark")).toBeNull();
  });

  it("전체가 꽤 투명하면(15% 이상) 테두리가 막혀 있어도 배경이 없는 그림이다(둘 중 하나)", () => {
    expect(backdropFor(stats({ transparent: 0.2, border: 0, dark: 1 }), "auto", "dark")).toBe("light");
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
