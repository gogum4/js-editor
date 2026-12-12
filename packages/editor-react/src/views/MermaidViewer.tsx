import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";

import {
  centerAt,
  constrainView,
  fitView,
  percentLabel,
  type Size,
  svgSize,
  type View,
  zoomAt,
} from "@gogum4/editor-core";
import { useEditorStrings } from "../context";
import { type SvgBackground, savePngFile, saveSvgFile } from "../lib/svgExport";

/** 그림을 이 값만큼 곱해 키우고 줄이는 한 단계(버튼·키보드). */
const STEP = 1.25;
/** 이 거리(px) 안에서 끝난 누르기는 드래그가 아니라 클릭으로 본다. */
const CLICK_SLOP = 4;
/** 방향키로 옮기는 거리(px). Shift를 함께 누르면 크게. */
const PAN_STEP = 60;
const PAN_STEP_BIG = 240;
const BACKGROUNDS: SvgBackground[] = ["dark", "light", "transparent"];
/** 드래그를 시작한 곳이 그림 위였는지, 빈 배경이었는지와 지금까지 움직인 거리. */
interface DragState {
  startX: number;
  startY: number;
  origin: View;
  onContent: boolean;
  moved: number;
}

/**
 * mermaid 그림을 화면 전체에 크게 보여 주는 창. 처음엔 창에 맞춰 보여 주고,
 * 드래그로 옮기고, 휠(또는 버튼·+/-)로 확대·축소하고, 더블클릭으로 맞춤 ↔ 원래 크기를 오간다.
 * 방향키로도 옮기고(Shift는 크게), 배경을 어둡게·밝게·투명(체크무늬)으로 바꾸고, SVG·PNG로 저장한다. Tab은 창 안에서만 돈다.
 * Esc, 닫기 버튼, 빈 배경을 누르면 닫힌다. 다이어그램과 수식 그래프가 함께 쓴다(`name`은 저장 파일 이름).
 */
export function MermaidViewer({ svg: baseSvg, tone = "light", altSvg, onClose, name = "diagram" }: { svg: string; /** `svg`가 어느 바탕에 맞게 그려졌나. `adaptive`는 글자색을 따라가는 그림(수식 그래프)이라 뒤집지 않는다. */ tone?: "light" | "dark" | "adaptive"; /** 반대 톤으로 그린 같은 그림. 있으면 배경을 바꿀 때 뒤집는 대신 이것을 쓴다. */ altSvg?: string; onClose: () => void; name?: string }) {
  const strings = useEditorStrings().mermaid.viewer;
  const rootRef = useRef<HTMLDivElement>(null);
  const viewportRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const drag = useRef<DragState | null>(null);
  // 사용자가 아직 확대·이동을 하지 않았으면 창 크기가 바뀔 때 다시 맞춘다.
  const untouched = useRef(true);

  const size = useMemo<Size>(() => svgSize(baseSvg) ?? { width: 800, height: 600 }, [baseSvg]);
  const [view, setView] = useState<View | null>(null);
  const [dragging, setDragging] = useState(false);
  const [background, setBackground] = useState<SvgBackground>("light");
  // 어두운 배경에는 어두운 톤 그림, 밝은·투명 배경에는 밝은 톤 그림. 맞는 그림이 없으면 색을 뒤집어 보인다.
  const want = background === "dark" ? "dark" : "light";
  const useAlt = tone !== "adaptive" && tone !== want && altSvg !== undefined;
  const svg = useAlt ? altSvg : baseSvg;
  const invert = tone !== "adaptive" && !useAlt && tone !== want;
  const [notice, setNotice] = useState<string | null>(null);

  const viewportSize = useCallback((): Size => {
    const rect = viewportRef.current?.getBoundingClientRect();
    return { width: rect?.width ?? 800, height: rect?.height ?? 600 };
  }, []);

  /** 이동·확대 결과를 화면 안에 걸쳐 있도록 맞춰 저장한다. */
  const apply = useCallback(
    (next: View) => setView(constrainView(next, size, viewportSize())),
    [size, viewportSize],
  );

  const fit = useCallback(() => {
    untouched.current = true;
    setView(fitView(size, viewportSize()));
  }, [size, viewportSize]);

  // 그림이 창 크기가 아니라 원래 크기로 놓이도록 SVG의 크기를 정한다(mermaid는 100% 너비와 최대 너비만 준다).
  useLayoutEffect(() => {
    const element = contentRef.current?.querySelector("svg");
    if (!element) return;
    element.setAttribute("width", String(size.width));
    element.setAttribute("height", String(size.height));
    element.style.maxWidth = "none";
    element.style.display = "block";
  }, [svg, size]);

  useLayoutEffect(() => {
    fit();
  }, [fit]);

  useEffect(() => {
    const onResize = () => {
      if (untouched.current) setView(fitView(size, viewportSize()));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [size, viewportSize]);

  // 열릴 때 창에 포커스를 두고(키 입력을 받으려고), 닫히면 원래 있던 곳으로 돌려준다.
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    rootRef.current?.focus();
    return () => previous?.focus?.();
  }, []);

  // 휠은 브라우저가 기본으로 스크롤하지 않게 막아야 해서(passive: false) 직접 붙인다.
  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;
    const onWheel = (event: WheelEvent) => {
      event.preventDefault();
      untouched.current = false;
      const rect = viewport.getBoundingClientRect();
      const point = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
      // 터치패드의 모아 쥐기(ctrl+휠)는 값이 작게 오므로 더 크게 반영한다.
      const factor = Math.exp(-delta * (event.ctrlKey ? 0.01 : 0.0015));
      setView((current) => (current ? constrainView(zoomAt(current, factor, point), size, viewportSize()) : current));
    };
    viewport.addEventListener("wheel", onWheel, { passive: false });
    return () => viewport.removeEventListener("wheel", onWheel);
  }, [size, viewportSize]);

  const zoomFromCenter = (factor: number) => {
    if (!view) return;
    untouched.current = false;
    const { width, height } = viewportSize();
    apply(zoomAt(view, factor, { x: width / 2, y: height / 2 }));
  };

  const actualSize = () => {
    untouched.current = false;
    setView(centerAt(size, viewportSize(), 1));
  };

  const onPointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (event.button !== 0 || !view) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      startX: event.clientX,
      startY: event.clientY,
      origin: view,
      onContent: !!contentRef.current?.contains(event.target as Node),
      moved: 0,
    };
    setDragging(true);
  };

  const onPointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    if (!state) return;
    const dx = event.clientX - state.startX;
    const dy = event.clientY - state.startY;
    state.moved = Math.max(state.moved, Math.hypot(dx, dy));
    if (state.moved >= CLICK_SLOP) untouched.current = false;
    apply({ ...state.origin, x: state.origin.x + dx, y: state.origin.y + dy });
  };

  const endDrag = (event: React.PointerEvent<HTMLDivElement>) => {
    const state = drag.current;
    drag.current = null;
    setDragging(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.releasePointerCapture(event.pointerId);
    // 빈 배경을 (움직이지 않고) 눌렀으면 닫는다.
    if (state && !state.onContent && state.moved < CLICK_SLOP && event.type === "pointerup") onClose();
  };

  const onDoubleClick = (event: React.MouseEvent<HTMLDivElement>) => {
    if (!view) return;
    const fitted = fitView(size, viewportSize());
    if (Math.abs(view.scale - fitted.scale) < 0.01) {
      // 맞춤 상태면 눌린 자리를 중심으로 원래 크기로.
      const rect = event.currentTarget.getBoundingClientRect();
      untouched.current = false;
      apply(zoomAt(view, 1 / view.scale, { x: event.clientX - rect.left, y: event.clientY - rect.top }));
    } else {
      fit();
    }
  };

  const onKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    if (event.nativeEvent.isComposing) return;
    switch (event.key) {
      case "Escape":
        event.preventDefault();
        onClose();
        break;
      case "+":
      case "=":
        event.preventDefault();
        zoomFromCenter(STEP);
        break;
      case "-":
      case "_":
        event.preventDefault();
        zoomFromCenter(1 / STEP);
        break;
      case "ArrowLeft":
      case "ArrowRight":
      case "ArrowUp":
      case "ArrowDown": {
        if (!view) break;
        event.preventDefault();
        untouched.current = false;
        const step = event.shiftKey ? PAN_STEP_BIG : PAN_STEP;
        const dx = event.key === "ArrowLeft" ? step : event.key === "ArrowRight" ? -step : 0;
        const dy = event.key === "ArrowUp" ? step : event.key === "ArrowDown" ? -step : 0;
        apply({ ...view, x: view.x + dx, y: view.y + dy });
        break;
      }
      case "Tab": {
        // 초점이 창 밖으로 나가지 않게 창 안의 단추들만 돈다.
        const items = [...(rootRef.current?.querySelectorAll<HTMLElement>("button:not([disabled])") ?? [])];
        if (items.length === 0) break;
        const index = items.indexOf(document.activeElement as HTMLElement);
        const next = event.shiftKey ? (index <= 0 ? items.length - 1 : index - 1) : index === items.length - 1 ? 0 : index + 1;
        event.preventDefault();
        items[next]?.focus();
        break;
      }
      case "0":
        event.preventDefault();
        fit();
        break;
      case "1":
        event.preventDefault();
        actualSize();
        break;
      default:
    }
    // 뒤의 에디터나 전역 단축키로 키가 새지 않게 한다.
    event.stopPropagation();
  };

  return createPortal(
    <div
      ref={rootRef}
      role="dialog"
      aria-modal="true"
      aria-label={strings.label}
      tabIndex={-1}
      onKeyDown={onKeyDown}
      className="md-mermaid-viewer"
      data-bg={background}
      data-invert={invert ? "true" : undefined}
    >
      <div className="md-mermaid-bar">
        <span className="md-mermaid-hint" role={notice ? "alert" : undefined}>
          {notice ?? strings.hint}
        </span>
        <div className="md-mermaid-tools" data-mermaid-viewer-toolbar>
          <ToolButton label={strings.zoomOut} onClick={() => zoomFromCenter(1 / STEP)}>
            −
          </ToolButton>
          <span className="md-mermaid-zoom" data-mermaid-viewer-zoom>
            {view ? percentLabel(view.scale) : ""}
          </span>
          <ToolButton label={strings.zoomIn} onClick={() => zoomFromCenter(STEP)}>
            +
          </ToolButton>
          <ToolButton label={strings.fit} onClick={fit}>
            {strings.fitShort}
          </ToolButton>
          <ToolButton label={strings.actualSize} onClick={actualSize}>
            100%
          </ToolButton>
          <div className="md-mermaid-seg" role="group" aria-label={strings.bgLabel}>
            {BACKGROUNDS.map((value) => (
              <button
                key={value}
                type="button"
                data-viewer-bg={value}
                aria-pressed={background === value}
                title={value === "dark" ? strings.bgDark : value === "light" ? strings.bgLight : strings.bgTransparent}
                onClick={() => setBackground(value)}
              >
                {value === "dark" ? strings.bgDark : value === "light" ? strings.bgLight : strings.bgTransparent}
              </button>
            ))}
          </div>
          <ToolButton label={strings.saveSvg} onClick={() => saveSvgFile(svg, name, background)}>
            SVG
          </ToolButton>
          <ToolButton
            label={strings.savePng}
            onClick={() =>
              void savePngFile(svg, name, background).catch((error) => {
                console.warn("PNG로 저장하지 못했어요", error);
                setNotice(strings.saveFailed);
                window.setTimeout(() => setNotice(null), 2500);
              })
            }
          >
            PNG
          </ToolButton>
          <ToolButton label={strings.close} onClick={onClose}>
            ✕
          </ToolButton>
        </div>
      </div>

      <div
        ref={viewportRef}
        data-mermaid-viewport
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
        onDoubleClick={onDoubleClick}
        className={dragging ? "md-mermaid-viewport is-dragging" : "md-mermaid-viewport"}
      >
        <div
          ref={contentRef}
          data-mermaid-content
          role="img"
          aria-label={strings.diagram}
          className="md-mermaid-content"
          style={{
            width: size.width,
            height: size.height,
            transform: view ? `translate(${view.x}px, ${view.y}px) scale(${view.scale})` : "scale(0)",
          }}
          // svg는 mermaid가 `securityLevel: "strict"`로 걸러 낸 결과다.
          dangerouslySetInnerHTML={{ __html: svg }}
        />
      </div>
    </div>,
    document.body,
  );
}

function ToolButton({ label, onClick, children }: { label: string; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      onClick={onClick}
      className="md-mermaid-tool"
    >
      {children}
    </button>
  );
}
