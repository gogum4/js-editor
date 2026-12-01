import { Extension } from "@tiptap/core";
import { type Node as PmNodeType } from "@tiptap/pm/model";
import { NodeSelection, Plugin, PluginKey, TextSelection } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    blockHandle: {
      /** 커서가 있는 바깥쪽 블록을 한 칸 위·아래로 옮긴다(끝이면 아무것도 하지 않고 false). */
      moveBlock: (direction: "up" | "down") => ReturnType;
    };
  }
}

export interface BlockHandleOptions {
  /** 핸들의 보조 기술용 이름·툴팁(화면 글 사전에서 온다). */
  label: string;
}

/** 핸들 크기(px). 스타일(`.md-block-handle`)의 크기와 같아야 한다. */
const HANDLE_SIZE = 22;
/** 핸들을 블록 왼쪽 끝에서 이만큼 떨어뜨려 놓는다. */
const HANDLE_GAP = 6;
/** 마우스가 본문을 벗어난 뒤 핸들을 거둘 때까지의 유예(핸들 쪽으로 옮겨 가는 동안은 남아 있어야 한다). */
const HIDE_DELAY_MS = 220;

const GRIP =
  '<svg viewBox="0 0 10 16" width="10" height="16" aria-hidden="true" focusable="false"><g fill="currentColor"><circle cx="2.5" cy="3" r="1.3"/><circle cx="7.5" cy="3" r="1.3"/><circle cx="2.5" cy="8" r="1.3"/><circle cx="7.5" cy="8" r="1.3"/><circle cx="2.5" cy="13" r="1.3"/><circle cx="7.5" cy="13" r="1.3"/></g></svg>';

export const blockHandleKey = new PluginKey("blockHandle");

/** 바깥쪽(문서 바로 아래) 블록의 자리. 못 찾으면 null. */
function topLevelBlockAt(view: EditorView, clientX: number, clientY: number): { pos: number; node: PmNodeType } | null {
  const found = view.posAtCoords({ left: clientX, top: clientY });
  if (!found) return null;
  const { doc } = view.state;
  const $pos = doc.resolve(found.pos);
  let pos: number;
  if ($pos.depth >= 1) pos = $pos.before(1);
  else if (found.inside >= 0) pos = found.inside;
  else return null;
  const node = doc.nodeAt(pos);
  return node ? { pos, node } : null;
}

/**
 * 블록 왼쪽에 마우스를 올리면 뜨는 **끌기 핸들**. 끌어서 바깥쪽 블록의 순서를 바꾸고, 누르면 그 블록을 선택한다.
 * 핸들은 에디터 DOM 밖(`document.body`)에 `position: fixed`로 둔다 — 본문 DOM에 넣으면 ProseMirror가 건드린다.
 * 끌기는 ProseMirror의 기본 끌어 놓기에 맡긴다(`view.dragging`에 블록 선택을 실어 주면 놓는 자리에서 옮겨 준다 — Yjs 본문에서도 같은 트랜잭션이다).
 * 읽기 전용에서는 아무것도 하지 않는다. 키보드로는 **Alt+Shift+↑/↓**(`moveBlock`)로 옮긴다.
 */
export const BlockHandle = Extension.create<BlockHandleOptions>({
  name: "blockHandle",

  addOptions() {
    return { label: "" };
  },

  addCommands() {
    return {
      moveBlock:
        (direction) =>
        ({ state, tr, dispatch }) => {
          const { selection, doc } = state;
          // 바깥쪽 블록 하나 안의 선택만 옮긴다(블록 선택이면 그 블록, 글 선택이면 그 글이 든 블록).
          let index: number;
          let start: number;
          if (selection instanceof NodeSelection && selection.$from.depth === 0) {
            index = selection.$from.index(0);
            start = selection.from;
          } else if (selection.$from.depth >= 1 && selection.$from.index(0) === selection.$to.index(0)) {
            index = selection.$from.index(0);
            start = selection.$from.before(1);
          } else return false;
          const target = direction === "up" ? index - 1 : index + 1;
          if (target < 0 || target >= doc.childCount) return false;
          if (!dispatch) return true;
          const node = doc.child(index);
          const end = start + node.nodeSize;
          let insertAt: number;
          if (direction === "up") insertAt = start - doc.child(target).nodeSize;
          else insertAt = end + doc.child(target).nodeSize - node.nodeSize; // 지운 뒤의 좌표
          tr.delete(start, end);
          tr.insert(insertAt, node);
          // 선택을 옮긴 블록 안의 같은 자리에 둔다.
          const delta = insertAt - start;
          if (selection instanceof NodeSelection) tr.setSelection(NodeSelection.create(tr.doc, selection.from + delta));
          else tr.setSelection(TextSelection.create(tr.doc, selection.anchor + delta, selection.head + delta));
          tr.scrollIntoView();
          return true;
        },
    };
  },

  addKeyboardShortcuts() {
    return {
      "Alt-Shift-ArrowUp": () => this.editor.commands.moveBlock("up"),
      "Alt-Shift-ArrowDown": () => this.editor.commands.moveBlock("down"),
    };
  },

  addProseMirrorPlugins() {
    const label = this.options.label;
    return [
      new Plugin({
        key: blockHandleKey,
        view(view) {
          if (typeof document === "undefined") return {};
          const handle = document.createElement("div");
          handle.className = "md-block-handle";
          handle.draggable = true;
          handle.hidden = true;
          handle.setAttribute("role", "button");
          handle.setAttribute("aria-label", label);
          handle.title = label;
          handle.setAttribute("data-block-handle", "");
          handle.innerHTML = GRIP;
          document.body.appendChild(handle);

          let current: { pos: number; node: PmNodeType } | null = null;
          let hideTimer: number | undefined;
          let frame = 0;
          let dragging = false;

          const hide = () => {
            window.clearTimeout(hideTimer);
            handle.hidden = true;
            current = null;
          };
          const scheduleHide = () => {
            window.clearTimeout(hideTimer);
            hideTimer = window.setTimeout(hide, HIDE_DELAY_MS);
          };
          const cancelHide = () => window.clearTimeout(hideTimer);

          /** 현재 블록의 화면 위치에 핸들을 둔다. */
          const place = () => {
            if (!current || !view.editable) return hide();
            const dom = view.nodeDOM(current.pos);
            if (!(dom instanceof HTMLElement)) return hide();
            const rect = dom.getBoundingClientRect();
            const lineHeight = parseFloat(getComputedStyle(dom).lineHeight);
            const first = Number.isFinite(lineHeight) ? lineHeight : 24;
            handle.hidden = false;
            handle.style.top = `${Math.round(rect.top + Math.max(0, (first - HANDLE_SIZE) / 2))}px`;
            handle.style.left = `${Math.round(Math.max(4, rect.left - HANDLE_SIZE - HANDLE_GAP))}px`;
          };

          const onMove = (event: MouseEvent) => {
            if (dragging || !view.editable) return;
            cancelAnimationFrame(frame);
            frame = requestAnimationFrame(() => {
              const block = topLevelBlockAt(view, event.clientX, event.clientY);
              cancelHide();
              if (!block) return;
              if (!current || current.pos !== block.pos) {
                current = block;
                place();
              }
            });
          };
          const onLeave = () => scheduleHide();
          const onScroll = () => {
            if (current) place();
          };

          handle.addEventListener("mouseenter", cancelHide);
          handle.addEventListener("mouseleave", scheduleHide);
          // 누르면 그 블록을 선택한다(옮기기·지우기·복사 같은 블록 단위 동작을 이어서 할 수 있게).
          handle.addEventListener("click", () => {
            if (!current) return;
            const node = view.state.doc.nodeAt(current.pos);
            if (!node) return;
            view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, current.pos)));
            view.focus();
          });
          handle.addEventListener("dragstart", (event) => {
            if (!current || !event.dataTransfer) return;
            const selection = NodeSelection.create(view.state.doc, current.pos);
            view.dispatch(view.state.tr.setSelection(selection));
            // 놓을 때 ProseMirror가 이 조각을 옮긴다(`move`) — 원래 자리는 `node`로 지운다.
            view.dragging = { slice: selection.content(), move: true, node: selection } as never;
            event.dataTransfer.effectAllowed = "copyMove";
            event.dataTransfer.setData("text/plain", selection.node.textContent);
            const dom = view.nodeDOM(current.pos);
            if (dom instanceof HTMLElement) event.dataTransfer.setDragImage(dom, 0, 0);
            dragging = true;
            handle.classList.add("is-dragging");
          });
          handle.addEventListener("dragend", () => {
            dragging = false;
            handle.classList.remove("is-dragging");
            view.dragging = null;
            hide();
          });

          view.dom.addEventListener("mousemove", onMove);
          view.dom.addEventListener("mouseleave", onLeave);
          view.dom.addEventListener("keydown", hide);
          window.addEventListener("scroll", onScroll, true);
          window.addEventListener("resize", onScroll);

          return {
            update(updated, prev) {
              if (updated.state.doc !== prev.doc) hide(); // 본문이 바뀌면 자리가 어긋나므로 거둔다(다음 마우스 움직임에 다시 뜬다)
            },
            destroy() {
              cancelAnimationFrame(frame);
              window.clearTimeout(hideTimer);
              view.dom.removeEventListener("mousemove", onMove);
              view.dom.removeEventListener("mouseleave", onLeave);
              view.dom.removeEventListener("keydown", hide);
              window.removeEventListener("scroll", onScroll, true);
              window.removeEventListener("resize", onScroll);
              handle.remove();
            },
          };
        },
      }),
    ];
  },
});
