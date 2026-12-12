import { type CSSProperties, type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { isAssetHash, SVG_IMAGE_TYPE } from "@gogum4/editor-schema/assets";
import { useEditorPorts, useEditorStrings } from "../context";
import { Icon } from "../icons/Icon";
import { assetCacheFor, type Backdrop, backdropFor, type ImageBackdropSetting, imageBackdropFromStyle, imageBackdropKey, type SvgDisplayTheme, svgThemeFromStyle, svgThemeKey } from "@gogum4/editor-core";
import { onThemeChange } from "./themeWatch";

interface AssetImageProps {
  hash: string;
  mime: string;
  alt: string;
  className?: string;
  style?: CSSProperties;
}

const themeKeyOf = (theme: SvgDisplayTheme | null) => (theme ? svgThemeKey(theme) : "");

/** 투명한 이미지 뒤에 까는 바탕의 기본 색. 소비자는 `--md-image-backdrop-light`·`--md-image-backdrop-dark`로 바꾼다. */
const BACKDROP_COLORS: Record<Exclude<Backdrop, null>, string> = { light: "#f4f4f5", dark: "#27272a" };
/** 알파 채널이 있는 형식(또는 형식을 아직 모름)만 바탕을 따진다. SVG·JPEG 등은 읽지 않는다. */
const mayHaveAlpha = (mime: string) => !mime || ["image/png", "image/webp", "image/gif", "image/avif", "image/apng"].includes(mime);

/**
 * 투명한 이미지에 바탕을 깔지(`--md-image-backdrop`: off·auto·always)와 스킨의 밝기를 이 이미지 자리의 CSS 변수에서 읽고, 테마가 바뀌면 다시 읽는다.
 * `undefined`는 아직 읽지 않음(그동안 이미지를 읽지 않는다 — 바탕이 나중에 생겨 깜빡이는 것을 막는다), `null`은 바탕을 깔지 않음(끔·대상이 아닌 형식).
 */
function useBackdropSetting(holder: RefObject<HTMLElement | null>, mime: string): ImageBackdropSetting | null | undefined {
  const wants = mayHaveAlpha(mime);
  const [setting, setSetting] = useState<ImageBackdropSetting | null | undefined>(wants ? undefined : null);
  useLayoutEffect(() => {
    if (!wants) {
      setSetting(null);
      return;
    }
    const read = () => {
      const el = holder.current;
      let next: ImageBackdropSetting | null = null;
      if (el && typeof getComputedStyle === "function") {
        const computed = getComputedStyle(el);
        next = imageBackdropFromStyle((name) => computed.getPropertyValue(name));
      }
      setSetting((prev) => (prev !== undefined && imageBackdropKey(prev) === imageBackdropKey(next) ? prev : next));
    };
    read();
    return onThemeChange(read);
  }, [holder, wants]);
  return setting;
}

/**
 * SVG에 써 넣을 테마를 이 이미지 자리의 CSS 변수(`--md-svg-*`)에서 읽고, 테마가 바뀌면 다시 읽는다.
 * `undefined`는 아직 읽지 않음(그동안 이미지를 읽지 않는다 — 원본을 잠깐 보였다가 바꾸는 깜빡임을 막는다), `null`은 바꿀 것 없음.
 * 형식이 SVG가 아닌 것이 확실하면 읽지 않는다.
 */
function useSvgTheme(holder: RefObject<HTMLElement | null>, mime: string): SvgDisplayTheme | null | undefined {
  const wants = !mime || mime === SVG_IMAGE_TYPE;
  const [theme, setTheme] = useState<SvgDisplayTheme | null | undefined>(wants ? undefined : null);
  useLayoutEffect(() => {
    if (!wants) {
      setTheme(null);
      return;
    }
    const read = () => {
      const el = holder.current;
      let next: SvgDisplayTheme | null = null;
      if (el && typeof getComputedStyle === "function") {
        const computed = getComputedStyle(el);
        next = svgThemeFromStyle((name) => computed.getPropertyValue(name));
      }
      // 같은 테마면 같은 객체를 지켜 이미지를 다시 읽지 않는다.
      setTheme((prev) => (prev !== undefined && themeKeyOf(prev) === themeKeyOf(next) ? prev : next));
    };
    read();
    return onThemeChange(read);
  }, [holder, wants]);
  return theme;
}

/**
 * 저장소의 이미지를 보여 준다. 읽는 동안에는 자리표시, 읽지 못하면(저장소에 없거나 오류) 안내를 보인다.
 * 에디터의 이미지 블록과 버전 비교 화면이 함께 쓴다. SVG는 테마(어두운 바탕·글꼴)에 맞춘 사본을 보인다(`themeSvgText`).
 */
export function AssetImage({ hash, mime, alt, className, style }: AssetImageProps) {
  const { assets } = useEditorPorts();
  const strings = useEditorStrings().image;
  const [state, setState] = useState<{ status: "loading" } | { status: "ready"; url: string; backdrop: Backdrop } | { status: "error" }>({ status: "loading" });
  /** 동기화가 이미지를 받았다는 알림이나 "다시 시도"를 누를 때마다 늘려 다시 읽는다. */
  const [arrivals, setArrivals] = useState(0);
  /** 테마를 읽을 자리(자리표시든 이미지든 지금 그려진 요소). */
  const holder = useRef<HTMLElement | null>(null);
  const setHolder = useCallback((el: HTMLElement | null) => {
    holder.current = el;
  }, []);
  const svgTheme = useSvgTheme(holder, mime);
  const backdropSetting = useBackdropSetting(holder, mime);
  // 아직 읽지 않음(undefined)과 바탕을 깔지 않음(null, 열쇠 "")을 구별한다 — 읽고 나면 이미지를 읽는 효과가 다시 돌아야 한다.
  const backdropSettingKey = backdropSetting === undefined ? "unread" : imageBackdropKey(backdropSetting);
  /** 지금 보이는 이미지의 해시. 같은 이미지를 테마만 바꿔 다시 읽을 때는 자리표시로 돌아가지 않는다. */
  const shown = useRef<string | null>(null);

  useEffect(() => {
    if (!isAssetHash(hash)) {
      setState({ status: "error" });
      return;
    }
    if (svgTheme === undefined || backdropSetting === undefined) return;
    let cancelled = false;
    let stopWaiting: (() => void) | null = null;
    let giveUp: ReturnType<typeof setTimeout> | null = null;
    if (shown.current !== hash) setState({ status: "loading" });
    const cache = assetCacheFor(assets);
    // 바탕을 따지는 설정이면 이미지를 보이기 전에 밝기를 재서, 이미지가 먼저 보였다가 바탕이 생기는 깜빡임을 막는다.
    Promise.all([cache.loadUrl(hash, mime, svgTheme), backdropSetting ? cache.analyze(hash, mime) : null]).then(
      ([url, stats]) => {
        if (cancelled) return;
        shown.current = hash;
        setState({ status: "ready", url, backdrop: backdropSetting ? backdropFor(stats, backdropSetting.mode, backdropSetting.skin) : null });
      },
      (error: unknown) => {
        if (cancelled) return;
        shown.current = null;
        // 이 기기에 없는 이미지(다른 기기에서 온 본문)라면 동기화에 받아 달라고 요청하고, 도착하면 다시 읽는다. 받을 곳이 없거나 오래 오지 않으면 오류로 보인다.
        if (assets.requestRemote?.(hash) && assets.onArrived) {
          stopWaiting = assets.onArrived(hash, () => setArrivals((n) => n + 1));
          giveUp = setTimeout(() => setState({ status: "error" }), 120_000);
          return;
        }
        console.warn("이미지를 읽지 못했어요", hash, error);
        setState({ status: "error" });
      },
    );
    return () => {
      cancelled = true;
      stopWaiting?.();
      if (giveUp) clearTimeout(giveUp);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- 설정 객체 대신 열쇠로 비교한다(같은 설정을 다시 읽어도 다시 그리지 않는다)
  }, [assets, hash, mime, arrivals, svgTheme, backdropSettingKey]);

  if (state.status === "ready") {
    // 바탕은 `data-md-image-backdrop`이 정한 여백·모서리(editor.css)와 이 칠로 그린다. 이미지 자체는 건드리지 않는다.
    const filled = state.backdrop ? { ...style, background: `var(--md-image-backdrop-${state.backdrop}, ${BACKDROP_COLORS[state.backdrop]})` } : style;
    return <img ref={setHolder} src={state.url} alt={alt} draggable={false} className={className} style={filled} data-asset-hash={hash} data-md-image-backdrop={state.backdrop ?? undefined} />;
  }
  if (state.status === "error") {
    // 읽지 못한 이미지: 안내와 "다시 시도". 저장소에 없는 이미지는 다시 시도해도 같을 수 있지만, 일시적인 오류(동기화 지연 등)는 이것으로 풀린다.
    return (
      <div ref={setHolder} className="image-placeholder" data-asset-state="error" role="group" aria-label={alt || strings.alt}>
        <Icon name="imageOff" size={20} />
        <span>{strings.failed}</span>
        <button type="button" className="image-retry" data-image-retry onMouseDown={(event) => event.preventDefault()} onClick={() => setArrivals((n) => n + 1)}>
          <Icon name="refresh" size={14} />
          {strings.retry}
        </button>
      </div>
    );
  }
  // 읽는 동안: 반짝이는 뼈대(스켈레톤).
  return (
    <div ref={setHolder} className="image-placeholder" data-asset-state="loading" role="img" aria-busy="true" aria-label={alt || strings.alt}>
      <span className="image-skeleton-label">{strings.loading}</span>
    </div>
  );
}
