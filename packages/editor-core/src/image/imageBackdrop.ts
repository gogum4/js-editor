/**
 * 투명한 래스터 이미지(PNG·WebP·GIF·AVIF)에 **필요할 때만 바탕을 까는** 판단. 이미지의 색은 건드리지 않는다 —
 * 흰 바탕용으로 그린 검은 선은 어두운 스킨에서 안 보이고, 어두운 바탕용으로 그린 흰 선은 밝은 스킨에서 안 보이는데,
 * 그럴 때 이미지 뒤에 밝은(또는 어두운) 바탕을 깔아 그린 사람이 의도한 모양 그대로 읽히게 한다.
 *
 * 판단 근거는 불투명한 부분의 평균 밝기뿐이다(색의 다양함은 보지 않는다 — 파랑·빨강 펜이 섞인 손글씨도 같은 "잉크"다).
 * 가운데 밝기는 색이 섞인 그림(로고·사진 컷아웃)으로 보고 `auto`에서는 건드리지 않는다.
 * 설정은 소비자가 CSS 변수로 정한다(`imageBackdropFromStyle`): `--md-image-backdrop: off | auto | always`(기본 off), 스킨의 밝기는 SVG와 같은 `--md-svg-bg`.
 */

import { parseCssColor } from "./svgTheme";

export type ImageBackdropMode = "off" | "auto" | "always";
/** 깔 바탕: 밝은 바탕, 어두운 바탕, 안 깖. */
export type Backdrop = "light" | "dark" | null;

/** 이미지에서 잰 값(0~1). */
export interface ImageStats {
  /** 알파가 거의 1이 아닌 픽셀의 몫. */
  transparent: number;
  /** 불투명한 부분(알파로 가중)의 평균 밝기(감마 보정 전 sRGB 가중합, 0 검정 ~ 1 흰색). */
  lum: number;
}

/** 이 비율 이상이 투명해야 "배경이 없는 그림"으로 본다. */
export const BACKDROP_MIN_TRANSPARENT = 0.15;
/** 평균 밝기가 이 아래면 어두운 잉크(어두운 스킨에서 안 읽힌다), 이 위면 밝은 잉크(밝은 스킨에서 안 읽힌다). 사이는 섞인 그림. */
export const BACKDROP_DARK_INK = 0.35;
export const BACKDROP_LIGHT_INK = 0.65;
/** 분석할 때 줄이는 너비(px). 큰 그림도 이 크기로 줄여 읽으므로 비용이 이미지 크기에 따라 늘지 않는다. */
export const BACKDROP_SAMPLE_WIDTH = 96;

/** 알파 채널이 있는 래스터 형식. JPEG·BMP 등은 늘 배경이 있어 대상이 아니다. */
export const BACKDROP_IMAGE_TYPES: ReadonlySet<string> = new Set(["image/png", "image/webp", "image/gif", "image/avif", "image/apng"]);

/** RGBA 픽셀(`ImageData.data`)에서 투명 비율과 불투명 부분의 평균 밝기를 잰다. 보이는 픽셀(알파 0.2 이상)이 없으면 밝기는 0.5. */
export function measureImagePixels(data: ArrayLike<number>): ImageStats {
  let pixels = 0;
  let transparent = 0;
  let weighted = 0;
  let weight = 0;
  for (let i = 0; i + 3 < data.length; i += 4) {
    pixels += 1;
    const alpha = data[i + 3]! / 255;
    if (alpha < 0.98) transparent += 1;
    if (alpha < 0.2) continue;
    const lum = (0.2126 * data[i]! + 0.7152 * data[i + 1]! + 0.0722 * data[i + 2]!) / 255;
    weighted += lum * alpha;
    weight += alpha;
  }
  return { transparent: pixels === 0 ? 0 : transparent / pixels, lum: weight === 0 ? 0.5 : weighted / weight };
}

/**
 * 이 이미지 뒤에 어떤 바탕을 깔까.
 * - `off`: 안 깐다. 투명하지 않은 이미지(투명 < 15%)도 어느 모드에서나 안 깐다.
 * - `auto`: 이미지의 잉크가 스킨 바탕과 비슷한 밝기라 안 읽힐 때만 — 어두운 스킨에서 어두운 잉크면 밝은 바탕, 밝은 스킨에서 밝은 잉크면 어두운 바탕.
 * - `always`: 투명한 이미지 전부에 깐다. 어두운 잉크(평균 밝기 < 0.5)는 밝은 바탕, 밝은 잉크는 어두운 바탕(잉크와 가장 대비가 큰 쪽).
 */
export function backdropFor(stats: ImageStats | null | undefined, mode: ImageBackdropMode, skin: "light" | "dark"): Backdrop {
  if (!stats || mode === "off" || stats.transparent < BACKDROP_MIN_TRANSPARENT) return null;
  if (mode === "always") return stats.lum < 0.5 ? "light" : "dark";
  if (skin === "dark") return stats.lum < BACKDROP_DARK_INK ? "light" : null;
  return stats.lum > BACKDROP_LIGHT_INK ? "dark" : null;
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
