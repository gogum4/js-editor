import { type KeyboardEvent as ReactKeyboardEvent, useCallback, useRef, useState } from "react";

interface ListNavOptions {
  /** 항목 수. */
  count: number;
  /** Enter로 고른다. */
  onPick: (index: number) => void;
  /** Esc. */
  onEscape?: () => void;
  /** 끝에서 처음으로 이어지는가(기본 true). */
  loop?: boolean;
}

/**
 * 목록의 키보드 탐색: ↑↓로 옮기고 Home·End로 처음·끝, Enter로 고르고 Esc로 닫는다. 한글 조합 중의 키는 입력기의 것이라 건드리지 않는다.
 * 마우스를 올려서 바뀐 활성 항목은 스크롤하지 않고(`scrollRequest`), 키로 옮긴 것만 스크롤한다 — 마우스 아래에서 목록이 밀리면 클릭이 빗나간다.
 */
export function useListNav({ count, onPick, onEscape, loop = true }: ListNavOptions) {
  const [active, setActive] = useState(0);
  /** 키로 옮긴 직후라 활성 항목을 보이는 곳으로 스크롤해야 하는가. 읽은 뒤에는 `consumeScroll()`로 내린다. */
  const scrollRequest = useRef(false);

  const move = useCallback(
    (to: number) => {
      scrollRequest.current = true;
      setActive(to);
    },
    [],
  );

  const onKeyDown = (event: ReactKeyboardEvent): boolean => {
    if (event.nativeEvent.isComposing || event.keyCode === 229) return false;
    if (count === 0) {
      if (event.key === "Escape") {
        event.preventDefault();
        onEscape?.();
        return true;
      }
      return false;
    }
    switch (event.key) {
      case "ArrowDown":
        event.preventDefault();
        move(loop ? (active + 1) % count : Math.min(active + 1, count - 1));
        return true;
      case "ArrowUp":
        event.preventDefault();
        move(loop ? (active - 1 + count) % count : Math.max(active - 1, 0));
        return true;
      case "Home":
        event.preventDefault();
        move(0);
        return true;
      case "End":
        event.preventDefault();
        move(count - 1);
        return true;
      case "Enter":
        event.preventDefault();
        onPick(active);
        return true;
      case "Escape":
        event.preventDefault();
        event.stopPropagation();
        onEscape?.();
        return true;
      default:
        return false;
    }
  };

  /** 마우스로 올린 항목을 활성으로(스크롤하지 않는다). */
  const hover = (index: number) => {
    if (index !== active) setActive(index);
  };

  const consumeScroll = () => {
    const wanted = scrollRequest.current;
    scrollRequest.current = false;
    return wanted;
  };

  return { active, setActive, onKeyDown, hover, consumeScroll };
}
