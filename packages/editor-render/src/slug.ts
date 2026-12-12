import type { PmNode } from "@gogum4/editor-schema/pmDoc";
import { citationKeys } from "@gogum4/editor-schema/extras";
import { orderedCitedKeys } from "@gogum4/editor-schema/csl";

/**
 * 노드 안의 글자를 모두 이은 것(제목의 앵커·목차에 쓴다). `inlineText`가 글자를 돌려주는 노드는 그 글자로 넣는다
 * (페이지 링크처럼 글자를 저장하지 않는 atom의 보이는 글자 — `undefined`면 아래 기본 규칙).
 */
export function textOf(node: PmNode, inlineText?: (node: PmNode) => string | undefined): string {
  const custom = inlineText?.(node);
  if (custom !== undefined) return custom;
  if (node.type === "text") return node.text ?? "";
  if (node.type === "hardBreak") return " ";
  if (node.type === "rawInline") return typeof node.attrs?.text === "string" ? node.attrs.text : "";
  if (node.type === "tag") return `#${typeof node.attrs?.name === "string" ? node.attrs.name : ""}`;
  if (node.type === "citation") return `[${typeof node.attrs?.source === "string" ? node.attrs.source : ""}]`;
  if (node.type === "comment") return "";
  if (node.type === "mathInline") return typeof node.attrs?.latex === "string" ? node.attrs.latex : "";
  return (node.content ?? []).map((child) => textOf(child, inlineText)).join("");
}

/** 제목 글자 → 앵커 id. 글자·숫자(모든 언어)만 남기고 공백은 `-`로 잇는다. 비면 `section`. */
export function slugify(text: string): string {
  const slug = text
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s-]/gu, "")
    .trim()
    .replace(/[\s-]+/g, "-")
    .replace(/^-+|-+$/g, "");
  return slug === "" ? "section" : slug;
}

export interface HeadingInfo {
  level: number;
  text: string;
  /** 문서 안에서 겹치지 않는 앵커 id (겹치면 `-2`, `-3`을 붙인다). */
  id: string;
}

/** 문서의 제목들을 문서 순서대로. 렌더러가 다는 앵커 id와 같은 규칙이라 목차에 그대로 쓴다. */
export function collectHeadings(doc: PmNode, inlineText?: (node: PmNode) => string | undefined): HeadingInfo[] {
  const seen = new Map<string, number>();
  const out: HeadingInfo[] = [];
  const visit = (node: PmNode) => {
    if (node.type === "heading") {
      // 앵커 id는 저장된 글자로만 정한다(`[[글#제목]]` 링크가 가리키는 값이라 보이는 글자에 따라 바뀌면 안 된다).
      const base = slugify(textOf(node).replace(/\s+/g, " ").trim());
      const text = textOf(node, inlineText).replace(/\s+/g, " ").trim();
      const count = (seen.get(base) ?? 0) + 1;
      seen.set(base, count);
      out.push({ level: Math.min(Math.max(Number(node.attrs?.level) || 1, 1), 6), text, id: count === 1 ? base : `${base}-${count}` });
      return;
    }
    for (const child of node.content ?? []) visit(child);
  };
  visit(doc);
  return out;
}

/** 문서에 인용된 키들(처음 나온 순서, 중복 없음) — 참고문헌 블록이 쓴다. */
export function collectCitedKeys(doc: PmNode): string[] {
  const sources: string[] = [];
  const walk = (node: PmNode) => {
    if (node.type === "citation" && typeof node.attrs?.source === "string") sources.push(node.attrs.source);
    node.content?.forEach(walk);
  };
  walk(doc);
  return orderedCitedKeys(sources, citationKeys);
}
