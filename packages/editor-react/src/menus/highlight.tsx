import type { ReactNode } from "react";

/** 라벨에서 검색어와 맞은 첫 부분을 `<mark>`로 감싼다(대소문자 무시). 맞는 부분이 없으면(별칭·설명으로 찾은 경우) 그대로. */
export function highlightMatch(text: string, query: string): ReactNode {
  const needle = query.trim().toLowerCase();
  if (needle === "") return text;
  const at = text.toLowerCase().indexOf(needle);
  if (at < 0) return text;
  return (
    <>
      {text.slice(0, at)}
      <mark className="md-menu-mark">{text.slice(at, at + needle.length)}</mark>
      {text.slice(at + needle.length)}
    </>
  );
}

/** 단어가 검색어로 시작하면 그 앞부분을 굵게 한다(자동완성 후보용). */
export function boldPrefix(word: string, query: string): ReactNode {
  const needle = query.trim();
  if (needle === "" || !word.toLowerCase().startsWith(needle.toLowerCase())) return word;
  return (
    <>
      <b className="md-menu-prefix">{word.slice(0, needle.length)}</b>
      {word.slice(needle.length)}
    </>
  );
}
