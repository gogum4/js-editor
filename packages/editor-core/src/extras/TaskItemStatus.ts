import { TaskItem } from "@tiptap/extension-list";

import { nextTaskStatus, normalizeTaskStatus, TASK_STATUSES, type TaskStatus } from "@gogum4/editor-schema/extras";
import { stringsOf } from "../ports/editorPorts";

/** 빠른 선택 목록의 차례(없음 → 진행 중 → 미룸 → 질문 → 중요 → 취소)와 항목의 상태 글자. */
const PICKER_ORDER: Array<TaskStatus | null> = [null, "/", ">", "?", "!", "-"];
const PICKER_GLYPH: Record<string, string> = { "/": "/", ">": ">", "?": "?", "!": "!", "-": "\u2013" };

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    taskStatus: {
      /** 커서(또는 선택)가 있는 할 일 항목들의 상태를 정한다. null이면 상태를 지운다. 상태가 있는 항목은 완료 표시를 끈다. */
      setTaskStatus: (status: TaskStatus | null) => ReturnType;
      /** 상태를 돌려 가며 바꾼다(없음 → 진행 중 → 미룸 → 질문 → 중요 → 취소 → 없음). */
      cycleTaskStatus: () => ReturnType;
    };
  }
}

/**
 * 상태가 있는 할 일 항목: 완료 여부(`checked`) 말고 `status` 한 글자(`/` 진행 중 · `-` 취소 · `>` 미룸 · `?` 질문 · `!` 중요)를 더 가진다.
 * 상태를 바꾸는 방법: 항목에 마우스를 올리면 오른쪽에 뜨는 **상태 단추**(빠른 선택 목록), 체크 상자 **Alt+클릭**, 단축키 Ctrl/⌘+Alt+Enter(돌려 가며), 명령 \`setTaskStatus\`.
 * Markdown은 \`- [/] 글\`이다(Obsidian 테마·Tasks 플러그인과 같다).
 */
export const TaskItemStatus = TaskItem.extend({
  addAttributes() {
    return {
      ...this.parent?.(),
      status: {
        default: null,
        parseHTML: (element: HTMLElement) => normalizeTaskStatus(element.getAttribute("data-status-char")),
        renderHTML: (attributes: Record<string, unknown>) => {
          const status = normalizeTaskStatus(attributes.status);
          return status === null ? {} : { "data-status-char": status, "data-status": TASK_STATUSES[status] };
        },
      },
    };
  },

  addCommands() {
    const apply = (decide: (current: unknown) => TaskStatus | null) => () => ({ state, tr, dispatch }: { state: import("@tiptap/pm/state").EditorState; tr: import("@tiptap/pm/state").Transaction; dispatch?: (tr: import("@tiptap/pm/state").Transaction) => void }) => {
      const type = state.schema.nodes[this.name];
      if (!type) return false;
      const targets: Array<{ pos: number; attrs: Record<string, unknown> }> = [];
      const { from, to } = state.selection;
      state.doc.nodesBetween(from, to, (node, pos) => {
        if (node.type === type) targets.push({ pos, attrs: node.attrs });
      });
      if (targets.length === 0) return false;
      if (dispatch) {
        // 선택한 항목이 여럿이면 첫 항목의 다음 상태를 모두에게 적용한다(항목마다 따로 돌리면 뒤섞인다).
        const next = decide(targets[0]!.attrs.status);
        for (const { pos, attrs } of targets) tr.setNodeMarkup(pos, undefined, { ...attrs, status: next, checked: next !== null ? false : attrs.checked });
        dispatch(tr);
      }
      return true;
    };
    return {
      setTaskStatus: (status: TaskStatus | null) => apply(() => status)(),
      cycleTaskStatus: () => apply(nextTaskStatus)(),
    };
  },

  addKeyboardShortcuts() {
    return { ...this.parent?.(), "Mod-Alt-Enter": () => this.editor.commands.cycleTaskStatus() };
  },

  addNodeView() {
    const parent = this.parent?.();
    if (!parent) return null;
    return (props) => {
      const view = parent(props);
      const dom = view.dom as HTMLElement;
      let currentStatus = normalizeTaskStatus(props.node.attrs.status);
      const reflect = (status: unknown) => {
        const value = normalizeTaskStatus(status);
        currentStatus = value;
        if (value === null) {
          delete dom.dataset.status;
          delete dom.dataset.statusChar;
        } else {
          dom.dataset.status = TASK_STATUSES[value];
          dom.dataset.statusChar = value;
        }
      };
      reflect(props.node.attrs.status);

      /** 이 항목의 상태를 정한다(상태가 있으면 완료 표시를 끈다). */
      const setStatus = (status: TaskStatus | null) => {
        const pos = typeof props.getPos === "function" ? props.getPos() : undefined;
        if (typeof pos !== "number") return;
        props.editor
          .chain()
          .command(({ tr }) => {
            const node = tr.doc.nodeAt(pos);
            if (!node) return false;
            tr.setNodeMarkup(pos, undefined, { ...node.attrs, status, checked: status !== null ? false : node.attrs.checked });
            return true;
          })
          .run();
      };

      // 빠른 선택: 항목 오른쪽의 상태 단추 → 목록. 에디터 문서 밖의 장식이라 편집 대상이 아니고 변경 감시에서도 뺀다.
      const ui = document.createElement("span");
      ui.className = "task-status-ui";
      ui.contentEditable = "false";
      const button = document.createElement("button");
      button.type = "button";
      button.className = "task-status-btn";
      button.setAttribute("aria-haspopup", "menu");
      button.setAttribute("aria-expanded", "false");
      ui.append(button);
      dom.append(ui);
      let menu: HTMLElement | null = null;
      const closeMenu = () => {
        menu?.remove();
        menu = null;
        button.setAttribute("aria-expanded", "false");
        document.removeEventListener("pointerdown", onOutside, true);
      };
      function onOutside(event: Event) {
        if (!(event.target instanceof Node) || !ui.contains(event.target)) closeMenu();
      }
      const openMenu = () => {
        const strings = stringsOf(props.editor).taskStatus;
        const current = currentStatus;
        const names: Record<string, string> = { "/": strings.progress, ">": strings.deferred, "?": strings.question, "!": strings.important, "-": strings.cancelled };
        menu = document.createElement("div");
        menu.className = "task-status-menu";
        menu.setAttribute("role", "menu");
        menu.setAttribute("aria-label", strings.menuLabel);
        for (const status of PICKER_ORDER) {
          const item = document.createElement("button");
          item.type = "button";
          item.setAttribute("role", "menuitemradio");
          item.setAttribute("aria-checked", String(status === current));
          item.dataset.taskStatusPick = status ?? "";
          if (status !== null) item.dataset.status = TASK_STATUSES[status];
          const glyph = document.createElement("span");
          glyph.className = "task-status-glyph";
          glyph.textContent = status === null ? "" : PICKER_GLYPH[status]!;
          const label = document.createElement("span");
          label.textContent = status === null ? strings.none : names[status]!;
          item.append(glyph, label);
          item.addEventListener("click", () => {
            closeMenu();
            setStatus(status);
          });
          menu.append(item);
        }
        menu.addEventListener("keydown", (event) => {
          if (event.key === "Escape") {
            event.preventDefault();
            closeMenu();
            button.focus();
          }
        });
        ui.append(menu);
        button.setAttribute("aria-expanded", "true");
        document.addEventListener("pointerdown", onOutside, true);
        (menu.querySelector("[aria-checked=true]") as HTMLElement | null)?.focus();
      };
      button.addEventListener("mousedown", (event) => event.preventDefault());
      button.addEventListener("click", () => {
        if (!props.editor.isEditable) return;
        const strings = stringsOf(props.editor).taskStatus;
        button.setAttribute("aria-label", strings.button);
        button.title = strings.button;
        if (menu) closeMenu();
        else openMenu();
      });
      button.setAttribute("aria-label", stringsOf(props.editor).taskStatus.button);
      button.title = stringsOf(props.editor).taskStatus.button;

      // Alt+클릭: 체크 상태는 건드리지 않고 상태만 돌린다. 캡처 단계에서 가로채 기본 체크 토글(change)이 일어나지 않게 한다.
      dom.addEventListener(
        "click",
        (event) => {
          if (!event.altKey || !(event.target instanceof HTMLInputElement) || !props.editor.isEditable) return;
          event.preventDefault();
          event.stopPropagation();
          const pos = typeof props.getPos === "function" ? props.getPos() : undefined;
          if (typeof pos !== "number") return;
          props.editor
            .chain()
            .command(({ tr }) => {
              const node = tr.doc.nodeAt(pos);
              if (!node) return false;
              const next = nextTaskStatus(node.attrs.status);
              tr.setNodeMarkup(pos, undefined, { ...node.attrs, status: next, checked: next !== null ? false : node.attrs.checked });
              return true;
            })
            .run();
        },
        true,
      );

      const update = view.update?.bind(view);
      const parentIgnore = view.ignoreMutation?.bind(view);
      return {
        ...view,
        dom: view.dom,
        contentDOM: view.contentDOM,
        ignoreMutation: (mutation) => (mutation.target instanceof Node && ui.contains(mutation.target)) || (parentIgnore ? parentIgnore(mutation) : false),
        destroy: () => {
          closeMenu();
          view.destroy?.();
        },
        update: (node, decorations, innerDecorations) => {
          const ok = update ? update(node, decorations, innerDecorations) : node.type === props.node.type;
          if (ok) reflect(node.attrs.status);
          return ok;
        },
      };
    };
  },
});
