/**
 * 표 설명(캡션). 표 노드의 `caption` 속성(문자열)으로 저장한다.
 * `null`(속성 없음)은 표 설명이 없다는 뜻이고, `""`는 입력 칸은 열렸지만 아직 비어 있다는 편집 중 상태다(저장 전에 `null`로 정리된다).
 */

/** 표 설명의 가장 긴 글자 수. */
export const TABLE_CAPTION_MAX = 200;

/** 저장·표시할 표 설명: 줄바꿈과 겹친 공백을 한 칸으로, 앞뒤 공백은 없애고, 너무 길면 자른다. 문자열이 아니면 null. */
export function normalizeTableCaption(value: unknown): string | null {
  if (typeof value !== "string") return null;
  return value.replace(/\s+/g, " ").trim().slice(0, TABLE_CAPTION_MAX);
}

/** Markdown에서 표 바로 아래 줄에 쓰는 표 설명 줄의 머리말(pandoc 관례). `Table: 설명`. */
export const TABLE_CAPTION_PREFIX = "Table:";
