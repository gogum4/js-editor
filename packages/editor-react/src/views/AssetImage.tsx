import { type CSSProperties, type RefObject, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { isAssetHash, SVG_IMAGE_TYPE } from "@gogum4/editor-schema/assets";
import { useEditorPorts, useEditorStrings } from "../context";
import { assetCacheFor, type SvgDisplayTheme, svgThemeFromStyle, svgThemeKey } from "@gogum4/editor-core";
import { onThemeChange } from "./themeWatch";

interface AssetImageProps {
  hash: string;
  mime: string;
  alt: string;
  className?: string;
  style?: CSSProperties;
}

const themeKeyOf = (theme: SvgDisplayTheme | null) => (theme ? svgThemeKey(theme) : "");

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
  const [state, setState] = useState<{ status: "loading" } | { status: "ready"; url: string } | { status: "error" }>({ status: "loading" });
  /** 동기화가 이미지를 받았다는 알림이 올 때마다 늘려 다시 읽는다. */
  const [arrivals, setArrivals] = useState(0);
  /** 테마를 읽을 자리(자리표시든 이미지든 지금 그려진 요소). */
  const holder = useRef<HTMLElement | null>(null);
  const setHolder = useCallback((el: HTMLElement | null) => {
    holder.current = el;
  }, []);
  const svgTheme = useSvgTheme(holder, mime);
  /** 지금 보이는 이미지의 해시. 같은 이미지를 테마만 바꿔 다시 읽을 때는 자리표시로 돌아가지 않는다. */
  const shown = useRef<string | null>(null);

  useEffect(() => {
    if (!isAssetHash(hash)) {
      setState({ status: "error" });
      return;
    }
    if (svgTheme === undefined) return;
    let cancelled = false;
    let stopWaiting: (() => void) | null = null;
    let giveUp: ReturnType<typeof setTimeout> | null = null;
    if (shown.current !== hash) setState({ status: "loading" });
    assetCacheFor(assets).loadUrl(hash, mime, svgTheme).then(
      (url) => {
        if (cancelled) return;
        shown.current = hash;
        setState({ status: "ready", url });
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
  }, [assets, hash, mime, arrivals, svgTheme]);

  if (state.status === "ready") {
    return <img ref={setHolder} src={state.url} alt={alt} draggable={false} className={className} style={style} data-asset-hash={hash} />;
  }
  return (
    <div ref={setHolder} className="image-placeholder" data-asset-state={state.status} role="img" aria-label={alt || strings.alt}>
      {state.status === "loading" ? strings.loading : strings.failed}
    </div>
  );
}
