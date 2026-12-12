import { type HTMLAttributes, type ReactNode, type RefObject, useEffect, useLayoutEffect, useRef, useState } from "react";

import { type AnchorRect, computeMenuPosition } from "@gogum4/editor-schema/menuPosition";

/** 단추(또는 어떤 요소)의 화면 위치를 패널의 앵커로 바꾼다. */
export function anchorOf(element: Element): AnchorRect {
  const rect = element.getBoundingClientRect();
  return { left: rect.left, top: rect.top, bottom: rect.bottom };
}

interface FloatingPanelProps {
  /** 패널을 붙일 단추의 화면 위치. */
  anchor: AnchorRect;
  /** 바깥 누름·Esc·스크롤·창 크기 변경에서 불린다. */
  onClose: () => void;
  /** 이 안을 누르는 것은 "바깥"이 아니다(패널을 연 단추 자신 등). 패널 자신은 늘 안쪽이다. */
  insideRefs?: ReadonlyArray<RefObject<Element | null>>;
  className?: string;
  role?: string;
  label?: string;
  children: ReactNode;
  /** 그려진 패널의 요소(키보드 포커스 등에 쓴다). */
  panelRef?: RefObject<HTMLDivElement | null>;
  /** 패널 요소에 그대로 달 속성(`tabIndex`·`onKeyDown`·`aria-activedescendant` …). */
  panelProps?: Omit<HTMLAttributes<HTMLDivElement>, "className" | "style" | "role" | "children">;
}

/**
 * 단추 옆에 `fixed`로 띄우는 패널: 그려진 뒤의 실제 크기로 `computeMenuPosition`에 맞춰 놓는다(아래에 자리가 모자라면 단추 위로 뒤집힌다).
 * 막대가 가로로 스크롤되는 칸이라 안에 두면 잘리므로 화면 좌표를 쓴다. 바깥을 누르거나 Esc를 누르거나 스크롤하면 닫는다.
 */
export function FloatingPanel({ anchor, onClose, insideRefs, className, role, label, children, panelRef, panelProps }: FloatingPanelProps) {
  const ownRef = useRef<HTMLDivElement>(null);
  const ref = panelRef ?? ownRef;
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  const close = useRef(onClose);
  close.current = onClose;

  // 크기를 재기 전의 첫 그리기는 단추 아래 어림 자리에 둔다(곧바로 실제 자리로 옮겨지므로 화면에는 보이지 않는다).
  useLayoutEffect(() => {
    const element = ref.current;
    const { width, height } = element?.getBoundingClientRect() ?? { width: 0, height: 0 };
    const next = computeMenuPosition(anchor, { width, height }, { width: window.innerWidth, height: window.innerHeight }, 4);
    setPosition((previous) => (previous && previous.top === next.top && previous.left === next.left ? previous : { top: next.top, left: next.left }));
  });

  useEffect(() => {
    const onDown = (event: MouseEvent) => {
      const target = event.target as Node;
      if (ref.current?.contains(target)) return;
      if (insideRefs?.some((inside) => inside.current?.contains(target))) return;
      close.current();
    };
    const onKey = (event: KeyboardEvent) => {
      if (event.key === "Escape") close.current();
    };
    // 패널 안의 목록이 스크롤되는 것(키보드로 항목을 옮길 때 등)은 패널이 단추에서 떨어지는 스크롤이 아니다.
    const onScroll = (event: Event) => {
      if (event.target instanceof Node && ref.current?.contains(event.target)) return;
      close.current();
    };
    const onResize = () => close.current();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
    };
  }, [ref, insideRefs]);

  return (
    <div {...panelProps} ref={ref} role={role} aria-label={label} className={className ? `md-floating ${className}` : "md-floating"} style={position ?? { top: anchor.bottom + 4, left: anchor.left }}>
      {children}
    </div>
  );
}
