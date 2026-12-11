import type { Editor } from "@tiptap/core";
import type { Transaction } from "@tiptap/pm/state";

export const MATH_INLINE_NODE = "mathInline";
export const MATH_BLOCK_NODE = "mathBlock";

export const isMathNode = (name: string) => name === MATH_INLINE_NODE || name === MATH_BLOCK_NODE;

/**
 * 열려 있는 수식 편집 창의 상태(저장소는 화면 쪽 `mathEditStore.ts`). 입력창은 에디터 바깥(`MathEditorHost`)에 그려서 한글 조합이 에디터 안의 중첩 편집과 섞이지 않게 한다
 * (각주 창과 같은 방식).
 */
export interface MathEditState {
  editor: Editor;
  /** 수식 노드의 위치. */
  pos: number;
  /** 인라인 수식(한 줄)인지 블록 수식(여러 줄 가능)인지. */
  display: boolean;
  /** 열 때의 LaTeX. 비어 있으면 방금 만든 수식이다. */
  original: string;
  rect: { left: number; top: number; bottom: number };
}

/** 수식의 LaTeX를 바꾼다. 빈 글자면 수식을 지운다. 그 자리에 수식이 없으면 false. */
export function setMathLatex(editor: Editor, pos: number, latex: string): boolean {
  const next = latex.trim();
  return editor
    .chain()
    .command(({ tr }) => {
      const node = tr.doc.nodeAt(pos);
      if (!node || !isMathNode(node.type.name)) return false;
      if (next === "") tr.delete(pos, pos + node.nodeSize);
      else if (node.attrs.latex !== next) tr.setNodeMarkup(pos, undefined, { ...node.attrs, latex: next });
      return true;
    })
    .run();
}

/**
 * 방금 끼운 빈 수식(블록)의 위치: 커서에서 가장 가까운 빈 `mathBlock`. 슬래시 명령이 끼운 직후 편집 창을 열 때 쓴다
 * (블록 노드는 끼운 뒤 커서가 어디로 가는지가 상황마다 달라서 위치를 직접 찾는다).
 */
export function findEmptyMathBlock(editor: Editor): number | null {
  const head = editor.state.selection.head;
  let best: { pos: number; distance: number } | null = null;
  editor.state.doc.descendants((node, pos) => {
    if (node.type.name === MATH_BLOCK_NODE && String(node.attrs.latex ?? "") === "") {
      const distance = Math.abs(pos - head);
      if (!best || distance < best.distance) best = { pos, distance };
    }
    return true;
  });
  return best ? (best as { pos: number }).pos : null;
}

/** 수식 편집 창의 "자주 쓰는 식" 조각: 넣을 LaTeX와 넣은 뒤 커서 자리(조각 안의 글자 수). */
export const MATH_SNIPPETS = [
  { id: "frac", latex: "\\frac{}{}", caret: 6 },
  { id: "sqrt", latex: "\\sqrt{}", caret: 6 },
  { id: "sum", latex: "\\sum_{i=1}^{n}", caret: 14 },
  { id: "integral", latex: "\\int_{a}^{b}", caret: 12 },
  { id: "matrix", latex: "\\begin{pmatrix} a & b \\\\ c & d \\end{pmatrix}", caret: 44 },
] as const;

export type MathSnippetId = (typeof MATH_SNIPPETS)[number]["id"];

/**
 * 인라인 수식 ↔ 블록 수식으로 바꾸는 편집을 `tr`에 적용한다. 바뀐 수식의 자리를 돌려주고, 바꿀 수 없으면 null(`tr`은 건드리지 않는다).
 * - 인라인 → 블록: 문단 안의 수식만 바꾼다. 문단을 수식 앞·뒤로 갈라 그 사이에 블록 수식을 끼우고, 빈 조각은 남기지 않는다.
 * - 블록 → 인라인: 수식 하나만 든 문단으로 바꾼다.
 * 수식 내용은 `latex`로 정한다(편집 창에서 쓰던 글을 함께 저장한다).
 */
export function convertMathInTr(tr: Transaction, pos: number, toDisplay: boolean, latex: string): number | null {
  const node = tr.doc.nodeAt(pos);
  if (!node || !isMathNode(node.type.name)) return null;
  const schema = tr.doc.type.schema;
  const blockType = schema.nodes[MATH_BLOCK_NODE];
  const inlineType = schema.nodes[MATH_INLINE_NODE];
  const paragraph = schema.nodes.paragraph;
  if (!blockType || !inlineType || !paragraph) return null;
  const next = latex.trim() === "" ? String(node.attrs.latex ?? "") : latex.trim();

  if (toDisplay) {
    if (node.type !== inlineType) return null;
    const $pos = tr.doc.resolve(pos);
    const parent = $pos.parent;
    if (parent.type !== paragraph || $pos.depth < 1) return null;
    const container = $pos.node($pos.depth - 1);
    if (!container.canReplaceWith($pos.index($pos.depth - 1), $pos.index($pos.depth - 1), blockType)) return null;
    const block = blockType.create({ latex: next });
    const start = $pos.before();
    if (parent.childCount === 1) {
      tr.replaceWith(start, $pos.after(), block);
      return start;
    }
    tr.delete(pos, pos + 1);
    tr.split(pos);
    // 갈라진 두 문단 사이(첫 문단이 끝나는 자리)에 블록을 끼운다.
    const at = pos + 1;
    tr.insert(at, block);
    // 비어 버린 조각은 지운다(뒤쪽부터 지워야 앞쪽 자리가 안 밀린다).
    const after = tr.doc.nodeAt(at + block.nodeSize);
    if (after && after.type === paragraph && after.content.size === 0) tr.delete(at + block.nodeSize, at + block.nodeSize + after.nodeSize);
    const before = tr.doc.resolve(at).nodeBefore;
    if (before && before.type === paragraph && before.content.size === 0) {
      tr.delete(at - before.nodeSize, at);
      return at - before.nodeSize;
    }
    return at;
  }

  if (node.type !== blockType) return null;
  const inline = inlineType.create({ latex: next });
  tr.replaceWith(pos, pos + node.nodeSize, paragraph.create(null, inline));
  return pos + 1;
}

/** 수식을 인라인↔블록으로 바꾼다. 바뀐 수식의 새 자리를 돌려주고, 바꿀 수 없으면 null. */
export function convertMath(editor: Editor, pos: number, toDisplay: boolean, latex: string): number | null {
  let result: number | null = null;
  editor
    .chain()
    .command(({ tr }) => {
      result = convertMathInTr(tr, pos, toDisplay, latex);
      return result !== null;
    })
    .run();
  return result;
}

/** 지금 이 수식을 바꿀 수 있는가(편집 창의 전환 단추를 켤지 정한다). 문서는 바꾸지 않는다. */
export function canConvertMath(editor: Editor, pos: number, toDisplay: boolean): boolean {
  return editor.can().command(({ tr }) => convertMathInTr(tr, pos, toDisplay, "") !== null);
}
