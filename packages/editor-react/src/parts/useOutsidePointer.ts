import { type RefObject, useEffect, useRef } from "react";

/**
 * `ref` 요소 **바깥**을 누르면 `onOutside`를 부른다(포인터 다운, 캡처 단계).
 * 입력창의 `blur`로 저장하던 방식은 카드 안의 단추·스크롤바를 눌러도 포커스가 빠지며 닫혔으므로, 카드 바깥을 누른 것만 "바깥"으로 본다.
 */
export function useOutsidePointer(ref: RefObject<Element | null>, onOutside: () => void): void {
  const latest = useRef(onOutside);
  latest.current = onOutside;
  useEffect(() => {
    const onDown = (event: PointerEvent) => {
      if (ref.current && event.target instanceof Node && ref.current.contains(event.target)) return;
      latest.current();
    };
    document.addEventListener("pointerdown", onDown, true);
    return () => document.removeEventListener("pointerdown", onDown, true);
  }, [ref]);
}
