import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

import type { EmojiSuggestion } from "@gogum4/editor-core";
import { useEditorStrings } from "../context";

interface EmojiMenuListProps {
  items: EmojiSuggestion[];
  command: (item: EmojiSuggestion) => void;
  /** `:` 뒤에 친 글자. 비어 있으면 제안(최근에 쓴 이모지, 없으면 기본 제안)을 보이는 중이다. */
  query: string;
}

export interface EmojiMenuHandle {
  /** 메뉴가 처리한 키면 true (에디터에는 전달하지 않는다). */
  onKeyDown: (event: KeyboardEvent) => boolean;
}

/** 제안 칸 격자의 한 줄 칸 수. */
const COLUMNS = 6;

/**
 * 이모지 자동완성 메뉴. 검색어가 없으면 최근·제안 이모지를 6열 격자로 모아 보이고 아래에 고른 이모지의 `:이름:`을 미리 보여 준다(←→↑↓로 옮긴다).
 * 검색어가 있으면 이모지와 `:이름:`을 한 줄씩 보이는 목록(↑↓). 둘 다 Home·End Enter Tab과 마우스로 고른다. 후보가 없으면 아무것도 그리지 않는다(`:`가 글자일 수 있다).
 */
export const EmojiMenuList = forwardRef<EmojiMenuHandle, EmojiMenuListProps>(function EmojiMenuList({ items, command, query }, ref) {
  const strings = useEditorStrings().extras.emojiMenu;
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);
  const scrollToActive = useRef(false);
  const grid = query === "";

  useEffect(() => {
    setActive(0);
    if (listRef.current) listRef.current.scrollTop = 0;
  }, [items]);

  useEffect(() => {
    if (!scrollToActive.current) return;
    scrollToActive.current = false;
    listRef.current?.querySelector("[data-active=true]")?.scrollIntoView({ block: "nearest" });
  }, [active, items]);

  useImperativeHandle(ref, () => ({
    onKeyDown(event) {
      // 한글 조합 중의 키는 입력기의 것이다. 메뉴가 가로채지 않는다.
      if (event.isComposing || event.keyCode === 229) return false;
      if (items.length === 0) return false;
      const last = items.length - 1;
      const move = (to: number) => {
        scrollToActive.current = true;
        setActive(to);
        return true;
      };
      switch (event.key) {
        case "ArrowDown":
          // 격자의 맨 아랫줄에서 아래로 가면 같은 열의 맨 윗칸으로 돈다.
          return grid ? move(active + COLUMNS <= last ? active + COLUMNS : active % COLUMNS) : move((active + 1) % items.length);
        case "ArrowUp": {
          if (!grid) return move((active - 1 + items.length) % items.length);
          if (active - COLUMNS >= 0) return move(active - COLUMNS);
          // 맨 윗줄에서 위로 가면 같은 열의 맨 아랫칸으로 돈다.
          const column = active % COLUMNS;
          return move(last - ((last - column) % COLUMNS));
        }
        case "ArrowRight":
          return grid ? move((active + 1) % items.length) : false;
        case "ArrowLeft":
          return grid ? move((active - 1 + items.length) % items.length) : false;
        case "Home":
          return move(0);
        case "End":
          return move(last);
        case "Enter":
        case "Tab": {
          const item = items[active];
          if (item) command(item);
          return true;
        }
        default:
          return false;
      }
    },
  }));

  if (items.length === 0) return null;

  const current = items[Math.min(active, items.length - 1)];
  return (
    <div className={`md-menu md-menu-emoji${grid ? " is-grid" : ""}`}>
      {grid && <div className="md-menu-heading">{items[0]?.recent ? strings.recent : strings.suggested}</div>}
      <ul ref={listRef} role="listbox" aria-label={strings.label} className={grid ? "md-menu-list md-menu-grid" : "md-menu-list"}>
        {items.map((item, index) => (
          <li
            key={item.name}
            role="option"
            aria-selected={index === active}
            aria-label={grid ? `:${item.name}:` : undefined}
            data-active={index === active}
            data-emoji-name={item.name}
            // 클릭해도 에디터의 포커스가 빠지지 않게 mousedown을 막는다.
            onMouseDown={(event) => event.preventDefault()}
            onMouseMove={() => setActive(index)}
            onClick={() => command(item)}
            className={grid ? "md-menu-cell" : "md-menu-item"}
          >
            <span className="md-menu-emoji-char">{item.emoji}</span>
            {!grid && <span className="md-menu-label md-menu-label-mono">:{item.name}:</span>}
          </li>
        ))}
      </ul>
      {grid && current && (
        <div className="md-menu-preview" aria-hidden>
          <span className="md-menu-preview-char">{current.emoji}</span>
          <span className="md-menu-label md-menu-label-mono">:{current.name}:</span>
        </div>
      )}
    </div>
  );
}
);
