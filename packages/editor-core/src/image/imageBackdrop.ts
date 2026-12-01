/**
 * 투명한 래스터 이미지(PNG·WebP·GIF·AVIF)에 **필요할 때만 바탕을 까는** 판단. 이미지의 색은 건드리지 않는다 —
 * 흰 바탕용으로 그린 검은 선은 어두운 스킨에서 안 보이고, 어두운 바탕용으로 그린 흰 선은 밝은 스킨에서 안 보이는데,
 * 그럴 때 이미지 뒤에 밝은(또는 어두운) 바탕을 깔아 그린 사람이 의도한 모양 그대로 읽히게 한다.
 *
 * 판단 근거는 **스킨 바탕에서 안 보이는 픽셀의 비율**이다. 평균 밝기로 보면 안 된다 — 파스텔 상자가 면적을 차지하는 그림은
 * 평균이 밝아도 상자 밖의 화살표·글자(어두운 잉크)는 어두운 스킨에서 사라진다. 단, 사진·그라데이션 같은 연속색 그림은 건드리지 않으려고
 * 색이 몇 가지로 평평한 그림(`flat`)일 때만 따진다.
 * 설정은 소비자가 CSS 변수로 정한다(`imageBackdropFromStyle`): `--md-image-backdrop: off | auto | always`(기본 off), 스킨의 밝기는 SVG와 같은 `--md-svg-bg`.
 */

import { parseCssColor } from "./svgTheme";

export type ImageBackdropMode = "off" | "auto" | "always";
/** 깔 바탕: 밝은 바탕, 어두운 바탕, 안 깖. */
export type Backdrop = "light" | "dark" | null;

/** 이미지에서 잰 값(0~1). 비율은 보이는 픽셀(알파 0.2 이상, 알파로 가중) 기준이다. */
export interface ImageStats {
  /** 알파가 거의 1이 아닌 픽셀의 몫(전체 기준). */
  transparent: number;
  /** 이미지 바깥 테두리(`BACKDROP_BORDER_PX` 폭)의 픽셀 가운데 투명한 것의 몫. 너비를 모르면 `transparent`와 같다. 바짝 자른 그림이라 전체 투명 비율은 낮아도 테두리가 비어 있으면 배경이 없는 그림이다. */
  border: number;
  /** 보이는 부분의 평균 밝기(감마 보정 전 sRGB 가중합, 0 검정 ~ 1 흰색). `always`에서 안 보이는 잉크가 없을 때만 쓴다. */
  lum: number;
  /** 어두운 스킨 바탕에서 안 보이는 어두운 픽셀(밝기 < `BACKDROP_VANISH_DARK`)의 몫. */
  dark: number;
  /**
   * 밝은 스킨 바탕에서 안 보이는 **흰 잉크**(밝기 > `BACKDROP_VANISH_LIGHT`이고 거의 무채색, 채도 < `BACKDROP_LIGHT_MAX_CHROMA`)의 몫.
   * 연한 파랑·초록 같은 **색조가 있는 연한 칠**은 세지 않는다 — 그런 칸은 흰 바탕에서도 보이고(안의 글자가 어두운 색이다), 세면 어두운 바탕을 깔아 그 글자가 사라진다.
   */
  light: number;
  /** 가장 흔한 색 `BACKDROP_FLAT_COLORS`가지(채널당 4비트로 묶음)가 보이는 픽셀을 덮는 몫. 도형·글자 그림은 높고 사진·그라데이션은 낮다. */
  flat: number;
}

/** 전체의 이 비율 이상이 투명하거나, 바깥 테두리의 이 비율(`BACKDROP_MIN_BORDER`) 이상이 투명하면 "배경이 없는 그림"으로 본다(둘 중 하나). */
export const BACKDROP_MIN_TRANSPARENT = 0.15;
export const BACKDROP_MIN_BORDER = 0.8;
/** 테두리로 보는 폭(분석용으로 줄인 그림의 px). 얇게 두를수록 도형이 가장자리에 닿은 그림도 "비어 있다"로 보지만, 줄인 뒤에는 한 두 줄이면 충분하다. */
export const BACKDROP_BORDER_PX = 2;
/** 밝기가 이 아래면 어두운 스킨(바탕 약 0.09)에서 안 보이고, 이 위면 밝은 스킨(바탕 1.0)에서 안 보인다. 파스텔(약 0.91)은 밝은 바탕에서도 보이는 색이라 뺀다. */
export const BACKDROP_VANISH_DARK = 0.25;
export const BACKDROP_VANISH_LIGHT = 0.93;
/** 흰 잉크로 세는 밝은 픽셀의 채도(최대−최소 채널, 0~1) 상한. 순백·옅은 회색(약 0~0.03)은 세고 연한 파랑(#f0f9ff 약 0.06, #dbeafe 약 0.14)·연한 초록은 뺀다. */
export const BACKDROP_LIGHT_MAX_CHROMA = 0.05;
/**
 * 밝은 스킨에서 흰 잉크가 있어도 **어두운 잉크가 이만큼(2%) 이상이면** 어두운 바탕을 깔지 않는다 — 어두운 잉크가 있다는 것은 밝은 바탕에서 읽도록 그린 그림이고,
 * 어두운 바탕을 깔면 그 글자·선이 오히려 사라진다(흰 칸 안의 검은 글자 등). 흰 잉크만 있는 그림(어두운 바탕용)은 어두운 잉크가 거의 없다.
 */
export const BACKDROP_MAX_OPPOSITE = 0.02;
/** 안 보이는 픽셀이 보이는 픽셀의 이만큼(3%) 이상이면 바탕이 필요하다 — 파스텔 상자 사이의 가는 화살표·글자도 잡되 작은 얼룩에는 반응하지 않는다(사용자 그림에서 7%). */
export const BACKDROP_MIN_VANISH = 0.03;
/** "평평한 그림"의 기준: 가장 흔한 이 수만큼의 색이 보이는 픽셀의 이 몫 이상을 덮는다. */
export const BACKDROP_FLAT_COLORS = 16;
export const BACKDROP_FLAT_MIN = 0.6;
/** 분석할 때 줄이는 너비(px). 큰 그림도 이 크기로 줄여 읽으므로 비용이 이미지 크기에 따라 늘지 않는다. */
export const BACKDROP_SAMPLE_WIDTH = 96;

/** 알파 채널이 있는 래스터 형식. JPEG·BMP 등은 늘 배경이 있어 대상이 아니다. */
export const BACKDROP_IMAGE_TYPES: ReadonlySet<string> = new Set(["image/png", "image/webp", "image/gif", "image/avif", "image/apng"]);

/**
 * RGBA 픽셀(`ImageData.data`)을 재서 투명 비율·테두리의 투명 비율·평균 밝기·안 보이는 픽셀의 몫·색의 평평함을 구한다.
 * `width`는 그림의 너비(px)로, 테두리를 가려내는 데 쓴다 — 모르면(0) 테두리의 투명 비율은 전체 투명 비율과 같게 둔다.
 * 보이는 픽셀(알파 0.2 이상)이 없으면 밝기 0.5, 안 보이는 픽셀·평평함은 0.
 */
export function measureImagePixels(data: ArrayLike<number>, width = 0): ImageStats {
  const total = Math.floor(data.length / 4);
  const height = width > 0 ? Math.floor(total / width) : 0;
  const hasBorder = width > 0 && height > 0;
  let borderPixels = 0;
  let borderTransparent = 0;
  let pixels = 0;
  let transparent = 0;
  let weight = 0;
  let weighted = 0;
  let dark = 0;
  let light = 0;
  const colors = new Map<number, number>();
  for (let i = 0; i + 3 < data.length; i += 4) {
    pixels += 1;
    const alpha = data[i + 3]! / 255;
    if (alpha < 0.98) transparent += 1;
    if (hasBorder) {
      const index = i / 4;
      const x = index % width;
      const y = Math.floor(index / width);
      if (y < height && (x < BACKDROP_BORDER_PX || x >= width - BACKDROP_BORDER_PX || y < BACKDROP_BORDER_PX || y >= height - BACKDROP_BORDER_PX)) {
        borderPixels += 1;
        if (alpha < 0.98) borderTransparent += 1;
      }
    }
    if (alpha < 0.2) continue;
    const r = data[i]!;
    const g = data[i + 1]!;
    const b = data[i + 2]!;
    const lum = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
    weight += alpha;
    weighted += lum * alpha;
    if (lum < BACKDROP_VANISH_DARK) dark += alpha;
    if (lum > BACKDROP_VANISH_LIGHT && (Math.max(r, g, b) - Math.min(r, g, b)) / 255 < BACKDROP_LIGHT_MAX_CHROMA) light += alpha;
    const bin = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    colors.set(bin, (colors.get(bin) ?? 0) + alpha);
  }
  const transparentShare = pixels === 0 ? 0 : transparent / pixels;
  const border = borderPixels > 0 ? borderTransparent / borderPixels : transparentShare;
  if (weight === 0) return { transparent: transparentShare, border, lum: 0.5, dark: 0, light: 0, flat: 0 };
  const common = [...colors.values()].sort((x, y) => y - x).slice(0, BACKDROP_FLAT_COLORS);
  return {
    transparent: transparentShare,
    border,
    lum: weighted / weight,
    dark: dark / weight,
    light: light / weight,
    flat: common.reduce((sum, value) => sum + value, 0) / weight,
  };
}

/**
 * 이 이미지 뒤에 어떤 바탕을 깔까.
 * - `off`: 안 깐다. 투명하지 않은 이미지(전체 투명 < 15%이고 테두리 투명 < 80%)도 어느 모드에서나 안 깐다.
 * - `auto`: 색이 평평한 그림에서, 스킨 바탕에서 안 보이는 픽셀이 3% 이상일 때만 — 어두운 스킨에서 어두운 픽셀이 많으면 밝은 바탕, 밝은 스킨에서 흰 잉크가 많고 어두운 잉크가 2% 미만이면 어두운 바탕
 *   (연한 색조의 칸과 어두운 글자로 그린 그림은 밝은 스킨에서 건드리지 않는다).
 * - `always`: 투명한 이미지 전부에 깐다. 안 보이는 잉크가 더 많은 쪽을 살린다(어두운 잉크 → 밝은 바탕). 둘 다 없으면 평균 밝기로(어두우면 밝은 바탕).
 */
export function backdropFor(stats: ImageStats | null | undefined, mode: ImageBackdropMode, skin: "light" | "dark"): Backdrop {
  if (!stats || mode === "off") return null;
  // 배경이 없는 그림: 전체가 꽤 투명하거나, 전체는 덜 투명해도 바깥 테두리가 대부분 비어 있다(바짝 자른 그림). 둥근 모서리의 카드처럼 모서리만 투명한 이미지는 둘 다 모자라 빠진다.
  if (stats.transparent < BACKDROP_MIN_TRANSPARENT && stats.border < BACKDROP_MIN_BORDER) return null;
  if (mode === "always") {
    if (stats.dark === 0 && stats.light === 0) return stats.lum < 0.5 ? "light" : "dark";
    return stats.dark >= stats.light ? "light" : "dark";
  }
  if (stats.flat < BACKDROP_FLAT_MIN) return null;
  if (skin === "dark") return stats.dark >= BACKDROP_MIN_VANISH ? "light" : null;
  // 밝은 스킨: 흰 잉크가 있고 어두운 잉크는 거의 없을 때만 어두운 바탕(어두운 잉크가 있으면 밝은 바탕에서 읽도록 그린 그림이다).
  return stats.light >= BACKDROP_MIN_VANISH && stats.dark < BACKDROP_MAX_OPPOSITE ? "dark" : null;
}

/** 스킨의 밝음(바탕 `--md-svg-bg`의 밝기, SVG 색 맞춤과 같은 기준). 읽지 못하면 밝음. */
function skinFromBackground(value: string): "light" | "dark" {
  const color = parseCssColor(value);
  return color && (0.2126 * color.r + 0.7152 * color.g + 0.0722 * color.b) / 255 < 0.5 ? "dark" : "light";
}

export interface ImageBackdropSetting {
  mode: Exclude<ImageBackdropMode, "off">;
  skin: "light" | "dark";
}

/** CSS 변수에서 설정을 읽는다. `off`(기본)·모르는 값이면 null(분석도 하지 않는다). */
export function imageBackdropFromStyle(get: (name: string) => string): ImageBackdropSetting | null {
  const mode = get("--md-image-backdrop").trim().toLowerCase();
  if (mode !== "auto" && mode !== "always") return null;
  return { mode, skin: skinFromBackground(get("--md-svg-bg")) };
}

/** 같은 설정인지 비교하는 열쇠(다시 읽어도 같으면 이미지를 다시 그리지 않는다). */
export const imageBackdropKey = (setting: ImageBackdropSetting | null): string => (setting ? `${setting.mode}:${setting.skin}` : "");
