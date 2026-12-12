import type { Editor } from "@tiptap/core";
import { type EditorState, NodeSelection, TextSelection } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";

/**
 * 블록 핸들이 쓰는 바깥쪽(문서 바로 아래) 블록 단위 동작. 모두 `view.dispatch` 한 번이라 Yjs 본문에서도 한 트랜잭션이다.
 * (TipTap 명령 안에서 직접 dispatch하면 안 되므로 명령이 아니라 함수다.)
 */

/** 바깥쪽 블록 `pos`가 가리키는 노드와 그 순번. 아니면 null. */
export function blockAt(state: EditorState, pos: number): { index: number; size: number } | null {
  const node = state.doc.nodeAt(pos);
  if (!node) return null;
  const $pos = state.doc.resolve(pos);
  if ($pos.depth !== 0) return null;
  return { index: $pos.index(0), size: node.nodeSize };
}

/** 블록을 선택한다(선택할 수 없는 노드면 그 안의 처음 자리에 커서를 둔다). */
export function selectBlockAt(view: EditorView, pos: number): boolean {
  const node = view.state.doc.nodeAt(pos);
  if (!node) return false;
  const selection = node.type.spec.selectable === false ? TextSelection.near(view.state.doc.resolve(pos + 1)) : NodeSelection.create(view.state.doc, pos);
  view.dispatch(view.state.tr.setSelection(selection));
  return true;
}

/** 블록 바로 아래에 같은 블록을 하나 더 만든다(블록 id는 `BlockId`가 겹친 쪽에 새로 준다). 새 블록에 커서를 둔다. */
export function duplicateBlockAt(view: EditorView, pos: number): boolean {
  const block = blockAt(view.state, pos);
  const node = view.state.doc.nodeAt(pos);
  if (!block || !node) return false;
  const at = pos + block.size;
  const tr = view.state.tr.insert(at, node.copy(node.content));
  tr.setSelection(node.isTextblock || !node.type.spec.selectable ? TextSelection.near(tr.doc.resolve(at + 1)) : NodeSelection.create(tr.doc, at));
  view.dispatch(tr.scrollIntoView());
  return true;
}

/** 블록을 지운다. 하나뿐인 블록이면 빈 문단이 남는다(문서가 비지 않는다). */
export function deleteBlockAt(view: EditorView, pos: number): boolean {
  const block = blockAt(view.state, pos);
  if (!block) return false;
  const tr = view.state.tr.delete(pos, pos + block.size);
  tr.setSelection(TextSelection.near(tr.doc.resolve(Math.min(pos, tr.doc.content.size)), -1));
  view.dispatch(tr.scrollIntoView());
  return true;
}

/** 블록을 한 칸 위·아래로 옮긴다(`moveBlock` 명령과 같다). 끝이면 false. */
export function moveBlockAt(editor: Editor, pos: number, direction: "up" | "down"): boolean {
  const block = blockAt(editor.state, pos);
  if (!block) return false;
  const target = direction === "up" ? block.index - 1 : block.index + 1;
  if (target < 0 || target >= editor.state.doc.childCount) return false;
  if (!selectBlockAt(editor.view, pos)) return false;
  return editor.commands.moveBlock(direction);
}

/**
 * 블록 `from`을 블록 `target`의 앞(`before`)이나 뒤로 옮긴다. 제자리(바로 앞·뒤)면 아무것도 하지 않고 false.
 * 끌어 놓기가 쓰고, 놓일 자리를 바깥쪽 블록 사이로만 정해서 "가이드선이 가리킨 곳"에 그대로 놓이게 한다.
 */
export function moveBlockTo(view: EditorView, from: number, target: number, before: boolean): boolean {
  const { doc } = view.state;
  const node = doc.nodeAt(from);
  const targetNode = doc.nodeAt(target);
  if (!node || !targetNode || doc.resolve(from).depth !== 0 || doc.resolve(target).depth !== 0) return false;
  const insertAt = before ? target : target + targetNode.nodeSize;
  if (insertAt >= from && insertAt <= from + node.nodeSize) return false;
  const tr = view.state.tr.delete(from, from + node.nodeSize);
  const mapped = tr.mapping.map(insertAt);
  tr.insert(mapped, node);
  tr.setSelection(NodeSelection.create(tr.doc, mapped));
  view.dispatch(tr.scrollIntoView());
  return true;
}

/**
 * 블록 아래에 빈 문단을 만들어 커서를 두고 `/`를 쳐서 명령 메뉴를 연다. 그 블록이 이미 빈 문단이면 새로 만들지 않고 그 자리에서 연다.
 * 연 문단의 자리를 돌려준다.
 */
export function addBlockBelow(editor: Editor, pos: number): number | null {
  const { view } = editor;
  const node = view.state.doc.nodeAt(pos);
  const paragraph = view.state.schema.nodes.paragraph;
  if (!node || !paragraph || view.state.doc.resolve(pos).depth !== 0) return null;
  let at = pos;
  if (!(node.type === paragraph && node.content.size === 0)) {
    at = pos + node.nodeSize;
    view.dispatch(view.state.tr.insert(at, paragraph.create()));
  }
  view.dispatch(view.state.tr.setSelection(TextSelection.near(view.state.doc.resolve(at + 1))).scrollIntoView());
  editor.chain().focus().insertContent("/").run();
  return at;
}
