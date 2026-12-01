import { looksLikeSvg, sniffImageMime, SVG_IMAGE_TYPE } from "@gogum4/editor-schema/assets";
import type { AssetStore } from "../ports/types";
import { BACKDROP_IMAGE_TYPES, BACKDROP_SAMPLE_WIDTH, type ImageStats, measureImagePixels } from "./imageBackdrop";
import { isEmptySvgTheme, type SvgDisplayTheme, svgThemeKey, themeSvgText } from "./svgTheme";

/** 주소의 이미지를 작게 줄여 그려 픽셀을 읽는다. 그림을 읽을 수 없는 환경(캔버스 없음·해독 실패)이면 null. */
async function sampleStats(url: string): Promise<ImageStats | null> {
  if (typeof document === "undefined" || typeof Image === "undefined") return null;
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    if (image.naturalWidth === 0 || image.naturalHeight === 0) return null;
    const canvas = document.createElement("canvas");
    canvas.width = Math.min(BACKDROP_SAMPLE_WIDTH, image.naturalWidth);
    canvas.height = Math.max(1, Math.round((canvas.width * image.naturalHeight) / image.naturalWidth));
    const context = canvas.getContext("2d", { willReadFrequently: true });
    if (!context) return null;
    context.drawImage(image, 0, 0, canvas.width, canvas.height);
    return measureImagePixels(context.getImageData(0, 0, canvas.width, canvas.height).data, canvas.width);
  } catch {
    return null;
  }
}

/** 저장소가 준 바이트를 보일 형식. SVG는 `Blob`에 형식이 없으면 `<img>`가 그리지 않으므로 따로 알아본다(안전 검사는 저장소의 몫이다). */
const displayMime = (bytes: Uint8Array): string => sniffImageMime(bytes) ?? (looksLikeSvg(bytes) ? SVG_IMAGE_TYPE : "");

/**
 * 첨부 이미지를 화면에 보이려면 바이트를 읽어 `blob:` 주소로 바꿔야 한다. 같은 이미지는 한 번만 읽고
 * 주소를 재사용한다(여러 곳에 같은 이미지가 있거나 페이지를 다시 열 때). 주소는 저장소가 사는 동안 유지한다.
 * 읽기에 실패하면 캐시에서 빼서 다음에 다시 시도할 수 있게 한다.
 * `mime`을 모르면(빈 글자, 예: 속성에 해시만 저장된 썸네일) 바이트의 머리글자로 알아본다.
 *
 * SVG에 `theme`을 주면 테마에 맞춘 사본의 주소를 따로 만든다(`svgTheme.ts`). 원본 글은 SVG일 때만 기억해 테마가 바뀌어도
 * 저장소를 다시 읽지 않는다. 테마마다 만든 주소도 저장소가 사는 동안 유지한다(테마를 오가도 다시 만들지 않는다).
 */
export interface AssetCache {
  loadUrl(hash: string, mime: string, theme?: SvgDisplayTheme | null): Promise<string>;
  /**
   * 투명한 래스터 이미지의 투명 비율·평균 밝기(`imageBackdrop.ts`). 이미지당 한 번만 읽는다.
   * 알파가 없는 형식(JPEG 등)·SVG이거나 이 환경에서 그림을 읽을 수 없으면 null(바탕을 깔지 않는다).
   */
  analyze(hash: string, mime: string): Promise<ImageStats | null>;
  /** 시험용: 캐시를 비운다. */
  clear(): void;
}

interface Loaded {
  url: string;
  /** 보일 형식(`mime`을 모르면 바이트의 머리글자로 알아낸 것). */
  type: string;
  /** SVG면 원본 글(테마 사본을 만들 때 쓴다). */
  svg: string | null;
}

export function createAssetCache(assets: AssetStore): AssetCache {
  const loaded = new Map<string, Promise<Loaded>>();
  const themed = new Map<string, Promise<string>>();
  const analyzed = new Map<string, Promise<ImageStats | null>>();

  const load = (hash: string, mime: string): Promise<Loaded> => {
    let pending = loaded.get(hash);
    if (!pending) {
      pending = assets.get(hash).then((bytes) => {
        const type = mime || displayMime(bytes);
        return {
          type,
          url: URL.createObjectURL(new Blob([bytes as BlobPart], { type })),
          svg: type === SVG_IMAGE_TYPE ? new TextDecoder().decode(bytes) : null,
        };
      });
      loaded.set(hash, pending);
      pending.catch(() => {
        if (loaded.get(hash) === pending) loaded.delete(hash);
      });
    }
    return pending;
  };

  return {
    async loadUrl(hash, mime, theme) {
      const base = await load(hash, mime);
      if (base.svg === null || !theme || isEmptySvgTheme(theme)) return base.url;
      const svg = base.svg;
      const key = `${hash}\n${svgThemeKey(theme)}`;
      let pending = themed.get(key);
      if (!pending) {
        pending = Promise.resolve().then(() => {
          // 고치다 실패하면(읽지 못하는 SVG 등) 원본을 보인다.
          let text: string;
          try {
            text = themeSvgText(svg, theme);
          } catch {
            return base.url;
          }
          return text === svg ? base.url : URL.createObjectURL(new Blob([text], { type: SVG_IMAGE_TYPE }));
        });
        themed.set(key, pending);
      }
      return pending;
    },
    async analyze(hash, mime) {
      const base = await load(hash, mime);
      // 알파가 없는 형식(JPEG 등)·SVG는 읽지 않는다.
      if (!BACKDROP_IMAGE_TYPES.has(base.type)) return null;
      let pending = analyzed.get(hash);
      if (!pending) {
        pending = sampleStats(base.url);
        analyzed.set(hash, pending);
      }
      return pending;
    },
    clear: () => {
      loaded.clear();
      themed.clear();
      analyzed.clear();
    },
  };
}

const caches = new WeakMap<AssetStore, AssetCache>();

/** 이 이미지 저장소의 캐시(없으면 만든다). 같은 저장소를 쓰는 에디터들이 나눠 쓴다. */
export function assetCacheFor(assets: AssetStore): AssetCache {
  let cache = caches.get(assets);
  if (!cache) caches.set(assets, (cache = createAssetCache(assets)));
  return cache;
}
