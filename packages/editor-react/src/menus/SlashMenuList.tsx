import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from "react";

import { isColorSlashItem, slashCategoriesOf, slashItemCategory } from "@gogum4/editor-core";
import type { SlashItem } from "@gogum4/editor-core";
import { useEditorStrings } from "../context";
import { Icon } from "../icons/Icon";
import { slashHint, slashIcon } from "../icons/slashIcons";
import { highlightMatch } from "./highlight";

interface SlashMenuListProps {
  items: SlashItem[];
  command: (item: SlashItem) => void;
  /** `/` 뒤에 친 글자. 비어 있으면 분류 구역으로 묶어 보이고, 있으면 찾은 순서대로 한 줄로 보인다. */
  query?: string;
}

export interface SlashMenuHandle {
  /** 메뉴가 처리한 키면 true (에디터에는 전달하지 않는다). */
  onKeyDown: (event: KeyboardEvent) => boolean;
}

/** 메뉴의 한 줄: 항목, 분류 머리글, 접힌 색상 그룹. 키보드로 움직이는 것(`navigable`)은 머리글을 뺀 줄이다. */
type Row = { kind: "heading"; category: string } | { kind: "item"; item: SlashItem } | { kind: "colors"; count: number };

/** 빈 검색어: 분류별 구역, 글자색·배경색 항목은 한 줄로 접는다(펼치면 그 분류 안에 나온다). 검색어가 있으면 머리글 없이 그대로. */
function buildRows(items: readonly SlashItem[], query: string, colorsOpen: boolean): Row[] {
  if (query.trim() !== "") return items.map((item) => ({ kind: "item", item }));
  const rows: Row[] = [];
  for (const category of slashCategoriesOf(items)) {
    const inCategory = items.filter((item) => slashItemCategory(item) === category);
    if (inCategory.length === 0) continue;
    rows.push({ kind: "heading", category });
    const colors = inCategory.filter((item) => isColorSlashItem(item.id));
    for (const item of inCategory) if (colorsOpen || !isColorSlashItem(item.id)) rows.push({ kind: "item", item });
    if (!colorsOpen && colors.length > 0) rows.push({ kind: "colors", count: colors.length });
  }
  return rows;
}

/** `/` 명령 메뉴의 항목 목록. 키보드(↑↓ Home End Enter Tab)와 마우스로 고를 수 있다. */
export const SlashMenuList = forwardRef<SlashMenuHandle, SlashMenuListProps>(function SlashMenuList(
  { items, command, query = "" },
  ref,
) {
  const strings = useEditorStrings();
  const [active, setActive] = useState(0);
  const [colorsOpen, setColorsOpen] = useState(false);
  const listRef = useRef<HTMLUListElement>(null);
  // 키보드로 옮길 때만 활성 항목을 보이는 곳으로 스크롤한다. 마우스를 올렸을 때 목록이 밀리면 클릭이 빗나간다.
  const scrollToActive = useRef(false);

  const rows = buildRows(items, query, colorsOpen);
  /** 고를 수 있는 줄(머리글 제외)의 `rows` 안 위치. */
  const navigable = rows.flatMap((row, at) => (row.kind === "heading" ? [] : [at]));

  // 검색 결과가 바뀌면 맨 위부터 시작하고 색상 그룹은 다시 접는다.
  useEffect(() => {
    setActive(0);
    setColorsOpen(false);
    if (listRef.current) listRef.current.scrollTop = 0;
  }, [items]);

  useEffect(() => {
    if (!scrollToActive.current) return;
    scrollToActive.current = false;
    listRef.current?.querySelector("[data-active=true]")?.scrollIntoView({ block: "nearest" });
  }, [active, items, colorsOpen]);

  const pick = (row: Row | undefined) => {
    if (!row || row.kind === "heading") return;
    if (row.kind === "colors") {
      // 접힌 색상 그룹을 펼친다. 활성은 그 자리에 두어 바로 아래로 이어서 고를 수 있게 한다.
      scrollToActive.current = true;
      setColorsOpen(true);
      return;
    }
    command(row.item);
  };

  useImperativeHandle(ref, () => ({
    onKeyDown(event) {
      // 한글 조합 중의 키는 입력기의 것이다. 메뉴가 가로채지 않는다.
      if (event.isComposing || event.keyCode === 229) return false;
      if (navigable.length === 0) return false;
      const last = navigable.length - 1;

      if (event.key === "ArrowDown") {
        scrollToActive.current = true;
        setActive((i) => (i + 1) % navigable.length);
        return true;
      }
      if (event.key === "ArrowUp") {
        scrollToActive.current = true;
        setActive((i) => (i - 1 + navigable.length) % navigable.length);
        return true;
      }
      if (event.key === "Home") {
        scrollToActive.current = true;
        setActive(0);
        return true;
      }
      if (event.key === "End") {
        scrollToActive.current = true;
        setActive(last);
        return true;
      }
      if (event.key === "Enter" || event.key === "Tab") {
        pick(rows[navigable[Math.min(active, last)]!]);
        return true;
      }
      return false;
    },
  }));

  if (items.length === 0) {
    return (
      <div className="md-menu md-menu-slash md-menu-empty">
        {strings.slash.noMatch}
      </div>
    );
  }

  return (
    <div className="md-menu md-menu-slash">
      <ul ref={listRef} role="listbox" aria-label={strings.slash.menuLabel} className="md-menu-list">
        {rows.map((row, at) => {
          if (row.kind === "heading") {
            return (
              <li key={`h-${row.category}`} role="presentation" className="md-menu-heading">
                {(strings.slash.categories as Readonly<Record<string, string>>)[row.category] ?? row.category}
              </li>
            );
          }
          const index = navigable.indexOf(at);
          const isActive = index === active;
          if (row.kind === "colors") {
            return (
              <li
                key="colors"
                role="option"
                aria-selected={isActive}
                aria-expanded={false}
                data-active={isActive}
                data-slash-group="colors"
                onMouseDown={(event) => event.preventDefault()}
                onMouseMove={() => setActive(index)}
                onClick={() => pick(row)}
                className="md-menu-item"
              >
                <span className="md-menu-icon">
                  <Icon name="color" />
                </span>
                <span className="md-menu-text">
                  <span className="md-menu-label">{strings.slash.colorGroup(row.count)}</span>
                </span>
                <Icon name="chevronDown" size={14} />
              </li>
            );
          }
          const hint = slashHint(row.item.id);
          return (
            <li
              key={row.item.id}
              role="option"
              aria-selected={isActive}
              data-active={isActive}
              data-slash-id={row.item.id}
              // 클릭해도 에디터의 포커스가 빠지지 않게 mousedown을 막는다.
              onMouseDown={(event) => event.preventDefault()}
              onMouseMove={() => setActive(index)}
              onClick={() => command(row.item)}
              className="md-menu-item"
            >
              <span className="md-menu-icon">
                <Icon name={slashIcon(row.item.id)} />
              </span>
              <span className="md-menu-text">
                <span className="md-menu-label">{highlightMatch(row.item.label, query)}</span>
                <span className="md-menu-desc">{row.item.description}</span>
              </span>
              {hint && <kbd className="md-menu-hint">{hint}</kbd>}
            </li>
          );
        })}
      </ul>
    </div>
  );
});
