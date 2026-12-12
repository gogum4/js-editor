import { useEffect, useMemo, useRef, useState } from "react";

import { languageOptions, searchLanguages } from "@gogum4/editor-schema/codeLanguages";
import type { AnchorRect } from "@gogum4/editor-schema/menuPosition";
import { useEditorStrings } from "../context";
import { anchorOf, FloatingPanel } from "../parts/FloatingPanel";
import { recentLanguages, rememberLanguage } from "./recentLanguages";

interface LanguagePickerProps {
  /** 지금 쓰는 언어의 정식 이름. 없으면 null (색 없는 일반 텍스트). */
  value: string | null;
  /** 고른 언어의 정식 이름. 일반 텍스트로 되돌리면 null. */
  onChange: (language: string | null) => void;
}

const MAX_VISIBLE = 200;

/**
 * 코드 블록의 언어를 고르는 목록. 193개 언어를 이름·별칭으로 검색할 수 있다.
 * 목록은 `FloatingPanel`(화면 좌표)로 띄워 아래에 자리가 모자라면 위로, 오른쪽이 모자라면 왼쪽으로 밀려 좁은 창·나눠 보기에서도 잘리지 않는다.
 */
export function LanguagePicker({ value, onChange }: LanguagePickerProps) {
  const strings = useEditorStrings();
  /** 열렸으면 단추의 화면 위치(패널의 앵커), 닫혔으면 null. */
  const [anchor, setAnchor] = useState<AnchorRect | null>(null);
  const open = anchor !== null;
  const close = () => setAnchor(null);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const rootRef = useRef<HTMLDivElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const insideRefs = useMemo(() => [rootRef], []);
  const [recent, setRecent] = useState<string[]>([]);

  const results = useMemo(
    () => (open ? searchLanguages(query).slice(0, MAX_VISIBLE) : []),
    [open, query],
  );

  // 키보드로 옮길 때만 활성 항목이 보이게 스크롤한다(마우스를 올렸을 때 목록이 밀리면 클릭이 빗나간다).
  const scrollToActive = useRef(false);
  useEffect(() => {
    if (!scrollToActive.current) return;
    scrollToActive.current = false;
    listRef.current?.querySelector("[data-active=true]")?.scrollIntoView({ block: "nearest" });
  }, [active, results]);

  const openPicker = (button: Element) => {
    setRecent(recentLanguages());
    setQuery("");
    setActive(0);
    setAnchor(anchorOf(button));
  };

  const choose = (name: string | null) => {
    onChange(name);
    if (name) rememberLanguage(name);
    close();
  };

  return (
    <div ref={rootRef} className="language-picker">
      <button
        type="button"
        className="language-picker-button"
        aria-haspopup="listbox"
        aria-expanded={open}
        title={strings.languagePicker.title}
        onMouseDown={(event) => event.preventDefault()}
        onClick={(event) => (open ? close() : openPicker(event.currentTarget))}
      >
        {value ?? strings.languagePicker.plainText}
        <span aria-hidden="true"> ▾</span>
      </button>

      {anchor !== null && (
        // 바깥 누름·Esc·스크롤·창 크기 변경에서는 FloatingPanel이 닫는다.
        <FloatingPanel anchor={anchor} insideRefs={insideRefs} onClose={() => close()} className="language-picker-popup">
          <input
            autoFocus
            value={query}
            placeholder={strings.languagePicker.searchPlaceholder}
            aria-label={strings.languagePicker.searchLabel}
            onChange={(event) => {
              setQuery(event.target.value);
              setActive(0);
            }}
            onKeyDown={(event) => {
              // 한글 조합 중의 Enter·방향키·Esc는 입력기의 키이므로 무시한다.
              if (event.nativeEvent.isComposing || event.keyCode === 229) return;
              if (event.key === "ArrowDown") {
                event.preventDefault();
                scrollToActive.current = true;
                setActive((i) => Math.min(i + 1, results.length - 1));
              } else if (event.key === "ArrowUp") {
                event.preventDefault();
                scrollToActive.current = true;
                setActive((i) => Math.max(i - 1, 0));
              } else if (event.key === "Enter") {
                event.preventDefault();
                const picked = results[active];
                if (picked) choose(picked.name);
              } else if (event.key === "Escape") {
                event.preventDefault();
                event.stopPropagation();
                close();
              }
            }}
          />
          {query === "" && (
            <div className="language-picker-chips" role="group" aria-label={strings.languagePicker.recent}>
              <button
                type="button"
                className="language-picker-chip is-plain"
                data-language-chip="plain"
                aria-pressed={value === null}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => choose(null)}
              >
                {strings.languagePicker.plainText}
              </button>
              {recent.map((name) => (
                <button
                  key={name}
                  type="button"
                  className="language-picker-chip"
                  data-language-chip={name}
                  aria-pressed={name === value}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(name)}
                >
                  {name}
                </button>
              ))}
            </div>
          )}
          {results.length === 0 ? (
            <p className="language-picker-empty">{strings.languagePicker.empty}</p>
          ) : (
            <ul ref={listRef} role="listbox" aria-label={strings.languagePicker.listLabel}>
              {results.map((option, index) => (
                <li
                  key={option.name}
                  role="option"
                  aria-selected={option.name === value}
                  data-active={index === active}
                  data-language={option.name}
                  onMouseMove={() => setActive(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(option.name)}
                >
                  <span>{option.name}</span>
                  {option.aliases.length > 0 && (
                    <span className="language-picker-aliases">{option.aliases.slice(0, 4).join(", ")}</span>
                  )}
                </li>
              ))}
            </ul>
          )}
          <p className="language-picker-count">
            {query.trim() ? strings.languagePicker.matches(results.length) : strings.languagePicker.total(languageOptions().length)}
          </p>
        </FloatingPanel>
      )}
    </div>
  );
}
