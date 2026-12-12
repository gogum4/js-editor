import { Extension } from "@tiptap/core";
import { type Node as PmNodeType } from "@tiptap/pm/model";
import { NodeSelection, Plugin, PluginKey, TextSelection } from "@tiptap/pm/state";
import type { EditorView } from "@tiptap/pm/view";

import type { BlockActionsRender } from "../ports/ui";
import { addBlockBelow, moveBlockTo } from "./blockActions";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    blockHandle: {
      /** 커서가 있는 바깥쪽 블록을 한 칸 위·아래로 옮긴다(끝이면 아무것도 하지 않고 false). */
      moveBlock: (direction: "up" | "down") => ReturnType;
    };
  }
}

export interface BlockHandleOptions {
  /** `⋮⋮`의 보조 기술용 이름·툴팁(화면 글 사전에서 온다). */
  label: string;
  /** `+`의 이름. */
  addLabel: string;
  /** `⋮⋮`을 누르면 열 동작 메뉴(React 등 그리는 쪽이 주입). 없으면 블록을 선택하기만 한다. */
  menu: BlockActionsRender | null;
}

/** 단추 한 개의 크기(px). 스타일(`.md-block-handle`)의 크기와 같아야 한다. */
const HANDLE_SIZE = 22;
/** `+`와 `⋮⋮` 사이 간격(px). */
const HANDLE_INNER_GAP = 2;
/** `+`·`⋮⋮` 두 단추를 합친 폭. 왼쪽 여백이 이보다 좁으면 `⋮⋮`만 둔다. */
const HANDLE_WIDTH = HANDLE_SIZE * 2 + HANDLE_INNER_GAP;
/** 핸들을 블록 왼쪽 끝에서 이만큼 떨어뜨려 놓는다. */
const HANDLE_GAP = 6;
/** 마우스가 본문을 벗어난 뒤 핸들을 거둘 때까지의 유예(핸들 쪽으로 옮겨 가는 동안은 남아 있어야 한다). */
const HIDE_DELAY_MS = 220;

const PLUS =
  '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 5v14M5 12h14"/></svg>';

const GRIP =
  '<svg viewBox="0 0 10 16" width="10" height="16" aria-hidden="true" focusable="false"><g fill="currentColor"><circle cx="2.5" cy="3" r="1.3"/><circle cx="7.5" cy="3" r="1.3"/><circle cx="2.5" cy="8" r="1.3"/><circle cx="7.5" cy="8" r="1.3"/><circle cx="2.5" cy="13" r="1.3"/><circle cx="7.5" cy="13" r="1.3"/></g></svg>';

export const blockHandleKey = new PluginKey("blockHandle");

/** 가로로 스크롤되는 가장 가까운 조상(없으면 null = 화면). */
function scrollParentOf(element: HTMLElement): HTMLElement | null {
  for (let node = element.parentElement; node; node = node.parentElement) {
    const { overflowY } = getComputedStyle(node);
    if (overflowY === "auto" || overflowY === "scroll") return node;
  }
  return null;
}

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
 * 블록 왼쪽에 마우스를 올리면 뜨는 **`[+] [⋮⋮]` 듀얼 핸들**. `+`는 아래에 빈 문단을 만들고 `/` 메뉴를 연다.
 * `⋮⋮`은 끌어서 바깥쪽 블록의 순서를 바꾸고(놓일 자리에 2px 가이드선), 누르면 그 블록을 선택하고 동작 메뉴(`menu`)를 연다.
 * 핸들은 에디터 DOM 밖(`document.body`)에 `position: fixed`로 둔다 — 본문 DOM에 넣으면 ProseMirror가 건드린다.
 * 놓기는 우리가 처리한다(`handleDrop` → `moveBlockTo`): 가이드선이 가리킨 바깥쪽 블록 사이로만 옮겨서 보이는 자리와 놓이는 자리가 같다. Yjs 본문에서도 한 트랜잭션이다.
 * 읽기 전용에서는 아무것도 하지 않는다. 키보드로는 **Alt+Shift+↑/↓**(`moveBlock`)로 옮긴다.
 */
export const BlockHandle = Extension.create<BlockHandleOptions>({
  name: "blockHandle",

  addOptions() {
    return { label: "", addLabel: "", menu: null };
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
    const { label, addLabel, menu: menuFactory } = this.options;
    const editor = this.editor;
    /** 지금 끌고 있는 블록과 가이드선이 가리킨 놓을 자리(`handleDrop`이 읽는다). */
    let drag: { pos: number; target: { pos: number; before: boolean } | null } | null = null;

    /** 마우스 높이에 따라 바깥쪽 블록의 앞·뒤 어느 쪽에 놓일지. */
    const dropTargetAt = (view: EditorView, clientX: number, clientY: number): { pos: number; before: boolean; rect: DOMRect } | null => {
      const block = topLevelBlockAt(view, clientX, clientY);
      if (!block) return null;
      const dom = view.nodeDOM(block.pos);
      if (!(dom instanceof HTMLElement)) return null;
      const rect = dom.getBoundingClientRect();
      return { pos: block.pos, before: clientY < rect.top + rect.height / 2, rect };
    };

    return [
      new Plugin({
        key: blockHandleKey,
        props: {
          // 핸들로 끈 블록은 가이드선이 가리킨 자리로 옮긴다(그 밖의 끌어 놓기는 ProseMirror 기본 동작).
          handleDrop(view, event) {
            if (!drag) return false;
            const target = dropTargetAt(view, event.clientX, event.clientY);
            const from = drag.pos;
            drag = null;
            event.preventDefault();
            if (target) moveBlockTo(view, from, target.pos, target.before);
            return true;
          },
        },
        view(view) {
          if (typeof document === "undefined") return {};
          const menu = menuFactory ? menuFactory() : null;
          const handle = document.createElement("div");
          handle.className = "md-block-handle";
          handle.hidden = true;
          handle.setAttribute("data-block-handle", "");

          const add = document.createElement("button");
          add.type = "button";
          add.className = "md-block-add";
          add.setAttribute("data-block-add", "");
          add.setAttribute("aria-label", addLabel);
          add.title = addLabel;
          add.innerHTML = PLUS;

          const grip = document.createElement("div");
          grip.className = "md-block-grip";
          grip.setAttribute("draggable", "true");
          grip.setAttribute("role", "button");
          grip.setAttribute("aria-label", label);
          if (menu) grip.setAttribute("aria-haspopup", "menu");
          grip.setAttribute("aria-expanded", "false");
          grip.title = label;
          grip.setAttribute("data-block-grip", "");
          grip.innerHTML = GRIP;

          handle.append(add, grip);
          document.body.appendChild(handle);

          const guide = document.createElement("div");
          guide.className = "md-block-drop-guide";
          guide.hidden = true;
          guide.setAttribute("aria-hidden", "true");
          document.body.appendChild(guide);

          let current: { pos: number; node: PmNodeType } | null = null;
          let hideTimer: number | undefined;
          let frame = 0;
          let dragging = false;
          let menuOpen = false;
          /** 누르기 직전에 메뉴가 열려 있었는가(바깥 누름으로 닫힌 직후의 클릭이 다시 열지 않게). */
          let wasOpen = false;

          const closeMenu = () => {
            if (!menuOpen) return;
            menuOpen = false;
            grip.setAttribute("aria-expanded", "false");
            menu?.close();
          };
          const hide = () => {
            window.clearTimeout(hideTimer);
            closeMenu();
            handle.hidden = true;
            current = null;
          };
          const scheduleHide = () => {
            if (menuOpen) return;
            window.clearTimeout(hideTimer);
            hideTimer = window.setTimeout(hide, HIDE_DELAY_MS);
          };
          const cancelHide = () => window.clearTimeout(hideTimer);

          /** 현재 블록의 화면 위치에 핸들을 둔다. 블록이 스크롤 칸 밖이면 거두고, 왼쪽 여백이 좁으면 `⋮⋮`만 둔다. */
          const place = () => {
            if (!current || !view.editable) return hide();
            const dom = view.nodeDOM(current.pos);
            if (!(dom instanceof HTMLElement)) return hide();
            const rect = dom.getBoundingClientRect();
            const scroller = scrollParentOf(view.dom as HTMLElement);
            const bounds = scroller ? scroller.getBoundingClientRect() : { top: 0, bottom: window.innerHeight };
            if (rect.bottom < bounds.top || rect.top > bounds.bottom) return hide();
            const lineHeight = parseFloat(getComputedStyle(dom).lineHeight);
            const first = Number.isFinite(lineHeight) ? lineHeight : 24;
            const compact = rect.left - HANDLE_WIDTH - HANDLE_GAP < 4;
            handle.classList.toggle("is-compact", compact);
            const width = compact ? HANDLE_SIZE : HANDLE_WIDTH;
            handle.hidden = false;
            handle.style.top = `${Math.round(rect.top + Math.max(0, (first - HANDLE_SIZE) / 2))}px`;
            handle.style.left = `${Math.round(Math.max(4, rect.left - width - HANDLE_GAP))}px`;
          };

          const onMove = (event: MouseEvent) => {
            if (dragging || menuOpen || !view.editable) return;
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

          // + : 아래에 빈 문단을 만들고 / 메뉴를 연다.
          add.addEventListener("mousedown", (event) => event.preventDefault());
          add.addEventListener("click", () => {
            if (!current) return;
            const pos = current.pos;
            closeMenu();
            hide();
            addBlockBelow(editor, pos);
          });

          // ⋮⋮ : 누르면 블록을 선택하고 동작 메뉴를 연다(이미 열려 있으면 닫는다).
          grip.addEventListener("mousedown", () => {
            wasOpen = menuOpen;
          });
          grip.addEventListener("click", () => {
            if (!current) return;
            if (wasOpen) {
              wasOpen = false;
              closeMenu();
              return;
            }
            const node = view.state.doc.nodeAt(current.pos);
            if (!node) return;
            const pos = current.pos;
            view.dispatch(view.state.tr.setSelection(NodeSelection.create(view.state.doc, pos)));
            view.focus();
            if (!menu) return;
            const rect = grip.getBoundingClientRect();
            menuOpen = true;
            grip.setAttribute("aria-expanded", "true");
            menu.open({
              editor,
              pos,
              anchor: { left: rect.left, top: rect.top, bottom: rect.bottom },
              onClose: () => {
                if (!menuOpen) return;
                menuOpen = false;
                grip.setAttribute("aria-expanded", "false");
                scheduleHide();
              },
            });
          });

          const finishDrag = () => {
            dragging = false;
            drag = null;
            guide.hidden = true;
            grip.classList.remove("is-dragging");
            document.body.classList.remove("md-block-dragging");
          };
          grip.addEventListener("dragstart", (event) => {
            if (!current || !event.dataTransfer) return;
            closeMenu();
            const selection = NodeSelection.create(view.state.doc, current.pos);
            view.dispatch(view.state.tr.setSelection(selection));
            // 놓기는 handleDrop이 처리한다. 브라우저가 끌기를 시작하도록 데이터만 싣는다.
            event.dataTransfer.effectAllowed = "move";
            event.dataTransfer.setData("text/plain", selection.node.textContent);
            const dom = view.nodeDOM(current.pos);
            if (dom instanceof HTMLElement) event.dataTransfer.setDragImage(dom, 0, 0);
            drag = { pos: current.pos, target: null };
            dragging = true;
            grip.classList.add("is-dragging");
            document.body.classList.add("md-block-dragging");
          });
          grip.addEventListener("dragend", () => {
            finishDrag();
            hide();
          });

          // 놓일 자리에 2px 가이드선을 보인다(바깥쪽 블록의 위·아래 가장자리).
          const onDragOver = (event: DragEvent) => {
            if (!drag) return;
            const target = dropTargetAt(view, event.clientX, event.clientY);
            if (!target) {
              guide.hidden = true;
              return;
            }
            drag.target = { pos: target.pos, before: target.before };
            event.preventDefault();
            guide.hidden = false;
            guide.style.left = `${Math.round(target.rect.left)}px`;
            guide.style.width = `${Math.round(target.rect.width)}px`;
            guide.style.top = `${Math.round(target.before ? target.rect.top : target.rect.bottom) - 1}px`;
          };
          const onDragLeave = (event: DragEvent) => {
            if (event.relatedTarget && view.dom.contains(event.relatedTarget as Node)) return;
            guide.hidden = true;
          };
          const onDrop = () => {
            guide.hidden = true;
          };

          view.dom.addEventListener("mousemove", onMove);
          view.dom.addEventListener("mouseleave", onLeave);
          view.dom.addEventListener("keydown", hide);
          view.dom.addEventListener("dragover", onDragOver);
          view.dom.addEventListener("dragleave", onDragLeave);
          view.dom.addEventListener("drop", onDrop);
          window.addEventListener("scroll", onScroll, true);
          window.addEventListener("resize", onScroll);

          return {
            update(updated, prev) {
              if (updated.state.doc !== prev.doc) hide(); // 본문이 바뀌면 자리가 어긋나므로 거둔다(다음 마우스 움직임에 다시 뜬다)
            },
            destroy() {
              cancelAnimationFrame(frame);
              window.clearTimeout(hideTimer);
              closeMenu();
              finishDrag();
              view.dom.removeEventListener("mousemove", onMove);
              view.dom.removeEventListener("mouseleave", onLeave);
              view.dom.removeEventListener("keydown", hide);
              view.dom.removeEventListener("dragover", onDragOver);
              view.dom.removeEventListener("dragleave", onDragLeave);
              view.dom.removeEventListener("drop", onDrop);
              window.removeEventListener("scroll", onScroll, true);
              window.removeEventListener("resize", onScroll);
              handle.remove();
              guide.remove();
            },
          };
        },
      }),
    ];
  },
});
