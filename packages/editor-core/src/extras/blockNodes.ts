import { type Editor, mergeAttributes, Node } from "@tiptap/core";
import type { Node as PmNode } from "@tiptap/pm/model";
import { Plugin, PluginKey, TextSelection } from "@tiptap/pm/state";
import { canJoin } from "@tiptap/pm/transform";

import { orderedCitedKeys } from "@gogum4/editor-schema/csl";
import { citationKeys } from "@gogum4/editor-schema/extras";
import { portsOf, stringsOf } from "../ports/editorPorts";

declare module "@tiptap/core" {
  interface Commands<ReturnType> {
    extraBlocks: {
      /** 목차 블록을 끼운다. */
      insertToc: () => ReturnType;
      /** 용어 하나와 설명 하나가 든 정의 목록을 끼운다. */
      insertDefinitionList: () => ReturnType;
      /** 참고문헌 목록 블록을 끼운다. */
      insertBibliography: () => ReturnType;
    };
  }
}

/** 정의 목록: 용어(`definitionTerm`) 다음에 설명(`definitionDetail`)이 하나 이상. */
export const DefinitionList = Node.create({
  name: "definitionList",
  group: "block",
  content: "(definitionTerm definitionDetail+)+",
  defining: true,
  parseHTML: () => [{ tag: "dl" }],
  renderHTML: ({ HTMLAttributes }) => ["dl", mergeAttributes({ class: "md-dl" }, HTMLAttributes), 0],

  addCommands() {
    return {
      insertDefinitionList:
        () =>
        ({ commands }) =>
          commands.insertContent({
            type: this.name,
            content: [
              { type: "definitionTerm" },
              { type: "definitionDetail" },
            ],
          }),
    };
  },

  // 정의 목록 둘이 바로 이어지면 Markdown에서는 구별되지 않아 한 목록으로 읽힌다 — 편집기에서도 하나로 합쳐 화면과 파일이 같게 한다.
  addProseMirrorPlugins() {
    const name = this.name;
    return [
      new Plugin({
        key: new PluginKey("definitionListMerge"),
        appendTransaction: (transactions, _oldState, newState) => {
          if (!transactions.some((transaction) => transaction.docChanged)) return null;
          // 이웃한 정의 목록 사이의 자리(두 목록 사이의 위치)를 모은다. 문서 루트의 내용은 0에서, 다른 노드의 내용은 그 노드 시작 + 1에서 시작한다.
          const boundaries: number[] = [];
          const scan = (parent: PmNode, base: number) => {
            parent.forEach((child, offset, index) => {
              if (index > 0 && child.type.name === name && parent.child(index - 1).type.name === name) boundaries.push(base + offset);
            });
          };
          scan(newState.doc, 0);
          newState.doc.descendants((node, pos) => {
            scan(node, pos + 1);
          });
          const unique = [...new Set(boundaries)].filter((pos) => canJoin(newState.doc, pos)).sort((a, b) => b - a);
          if (unique.length === 0) return null;
          const tr = newState.tr;
          for (const pos of unique) tr.join(pos);
          return tr;
        },
      }),
    ];
  },

  addKeyboardShortcuts() {
    const inside = (editor: Editor, names: readonly string[]) => names.includes(editor.state.selection.$from.parent.type.name);
    return {
      // 용어에서 Enter: 바로 아래에 설명을 만든다.
      Enter: ({ editor }) => {
        const { $from, empty } = editor.state.selection;
        if (!empty) return false;
        if (inside(editor, ["definitionTerm"])) {
          const after = $from.after();
          const detail = editor.schema.nodes.definitionDetail!.create();
          const tr = editor.state.tr.insert(after, detail);
          // 이미 설명이 이어지면 그 앞에 새 설명을 끼운 것이므로 커서는 새 설명으로.
          tr.setSelection(TextSelection.create(tr.doc, after + 1));
          editor.view.dispatch(tr.scrollIntoView());
          return true;
        }
        // 빈 설명에서 Enter: 목록을 빠져나와 아래에 빈 문단을 만든다(설명이 하나뿐이면 목록 안에 남긴다).
        if (inside(editor, ["definitionDetail"]) && $from.parent.content.size === 0) {
          const list = $from.node($from.depth - 1);
          if (list.type.name !== this.name) return false;
          const listEnd = $from.after($from.depth - 1);
          const tr = editor.state.tr.delete($from.before(), $from.after());
          const insertAt = tr.mapping.map(listEnd);
          tr.insert(insertAt, editor.schema.nodes.paragraph!.create());
          tr.setSelection(TextSelection.create(tr.doc, insertAt + 1));
          editor.view.dispatch(tr.scrollIntoView());
          return true;
        }
        return false;
      },
    };
  },
});

export const DefinitionTerm = Node.create({
  name: "definitionTerm",
  content: "inline*",
  defining: true,
  parseHTML: () => [{ tag: "dt" }],
  renderHTML: ({ HTMLAttributes }) => ["dt", mergeAttributes({ class: "md-dt" }, HTMLAttributes), 0],
});

export const DefinitionDetail = Node.create({
  name: "definitionDetail",
  content: "inline*",
  defining: true,
  parseHTML: () => [{ tag: "dd" }],
  renderHTML: ({ HTMLAttributes }) => ["dd", mergeAttributes({ class: "md-dd" }, HTMLAttributes), 0],
});

interface HeadingInfo {
  level: number;
  text: string;
  pos: number;
}

/**
 * 문서 위치의 블록이 보이도록 부드럽게 스크롤한다(목차 클릭). 운영체제의 "움직임 줄이기"를 켠 사람에게는 바로 옮긴다.
 * 위쪽 여백은 CSS의 `scroll-margin-top`(제목)이 정하므로 고정 도구 막대에 가리지 않는다.
 */
function smoothScrollToBlock(editor: Editor, pos: number): void {
  const dom = editor.view.nodeDOM(pos);
  const element = dom instanceof Element ? dom : dom?.parentElement;
  if (!element || typeof element.scrollIntoView !== "function") return;
  const reduced = typeof window.matchMedia === "function" && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  element.scrollIntoView({ behavior: reduced ? "auto" : "smooth", block: "start" });
}

/** 글자가 아닌 인라인 요소의 보이는 글자: 소비자 포트(`inlineText`)가 먼저, 모르면 코어 노드의 기본 글자. 각주·주석처럼 보이는 글자가 없는 것은 뺀다. */
function inlineAtomText(editor: Editor, node: PmNode): string {
  const custom = portsOf(editor).inlineText?.text(node);
  if (typeof custom === "string") return custom;
  const str = (value: unknown) => (typeof value === "string" ? value : "");
  switch (node.type.name) {
    case "tag":
      return str(node.attrs.name) === "" ? "" : `#${str(node.attrs.name)}`;
    case "citation":
      return str(node.attrs.source) === "" ? "" : `[@${str(node.attrs.source)}]`;
    case "mathInline":
      return str(node.attrs.latex);
    case "hardBreak":
      return " ";
    default:
      return "";
  }
}

/** 문서의 제목들. 제목 안의 페이지 링크 같은 atom도 보이는 글자로 넣는다(`textContent`는 빠뜨려 링크뿐인 제목이 통째로 사라졌다). */
function headingsOf(editor: Editor): HeadingInfo[] {
  const list: HeadingInfo[] = [];
  editor.state.doc.descendants((node, pos) => {
    if (node.type.name !== "heading") return true;
    const text = node.textBetween(0, node.content.size, "", (leaf) => inlineAtomText(editor, leaf)).replace(/\s+/g, " ").trim();
    if (text !== "") list.push({ level: Number(node.attrs.level) || 1, text, pos });
    return false;
  });
  return list;
}

/** 목차 `[toc]`: 저장하는 것은 자리뿐이고, 목록은 문서의 제목들로 그때그때 그려진다. 항목을 누르면 그 제목으로 이동한다. */
export const Toc = Node.create({
  name: "toc",
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,
  parseHTML: () => [{ tag: "nav[data-toc]" }],
  renderHTML: ({ HTMLAttributes }) => ["nav", mergeAttributes({ "data-toc": "", class: "md-toc" }, HTMLAttributes)],

  addCommands() {
    return { insertToc: () => ({ commands }) => commands.insertContent({ type: this.name }) };
  },

  addNodeView() {
    return ({ editor }) => {
      const dom = document.createElement("nav");
      dom.className = "md-toc";
      dom.setAttribute("data-toc", "");
      dom.contentEditable = "false";

      // 접힌 상태는 이 화면에서만 기억한다(문서에는 저장하지 않는다).
      let collapsed = false;
      const render = () => {
        const strings = stringsOf(editor).extras.toc;
        dom.replaceChildren();
        dom.dataset.collapsed = collapsed ? "true" : "false";
        const head = document.createElement("div");
        head.className = "md-toc-head";
        const title = document.createElement("p");
        title.className = "md-toc-title";
        title.textContent = strings.title;
        const toggle = document.createElement("button");
        toggle.type = "button";
        toggle.className = "md-toc-toggle";
        toggle.textContent = "▾";
        toggle.setAttribute("aria-expanded", String(!collapsed));
        toggle.setAttribute("aria-label", collapsed ? strings.expand : strings.collapse);
        toggle.title = collapsed ? strings.expand : strings.collapse;
        toggle.addEventListener("mousedown", (event) => event.preventDefault());
        toggle.addEventListener("click", () => {
          collapsed = !collapsed;
          render();
        });
        head.append(title, toggle);
        dom.append(head);
        if (collapsed) return;
        const headings = headingsOf(editor);
        if (headings.length === 0) {
          const empty = document.createElement("p");
          empty.className = "md-toc-empty";
          empty.textContent = strings.empty;
          dom.append(empty);
          return;
        }
        const top = Math.min(...headings.map((heading) => heading.level));
        const list = document.createElement("ul");
        headings.forEach((heading, index) => {
          const item = document.createElement("li");
          const depth = heading.level - top;
          item.style.marginLeft = `${depth * 1.1}em`;
          // 하위 계층에는 왼쪽 가이드선을 둔다(CSS가 data-depth로 그린다).
          if (depth > 0) item.dataset.depth = String(depth);
          const button = document.createElement("button");
          button.type = "button";
          button.textContent = heading.text;
          button.title = strings.jump;
          button.addEventListener("mousedown", (event) => event.preventDefault());
          button.addEventListener("click", () => {
            // 글자로 찾으면 같은 제목이 여럿일 때 늘 첫 번째로 간다. 목록은 문서가 바뀔 때마다 다시 그려지므로 순서(index)가 곧 위치다.
            const found = headingsOf(editor)[index];
            if (!found || found.level !== heading.level) return;
            // 선택은 옮기되 스크롤은 직접(부드럽게) 한다 — `focus()`의 기본 scrollIntoView와 ProseMirror의 scrollIntoView는 바로 뛰어 부드러운 이동을 끊는다.
            editor.chain().focus(null, { scrollIntoView: false }).setTextSelection(found.pos + 1).run();
            smoothScrollToBlock(editor, found.pos);
          });
          item.append(button);
          list.append(item);
        });
        dom.append(list);
      };

      // 제목이 바뀌면 다시 그린다(글자 입력마다 문서를 훑지 않도록 제목 목록이 달라졌을 때만).
      let last = "";
      const refresh = () => {
        const signature = JSON.stringify(headingsOf(editor).map((heading) => [heading.level, heading.text]));
        if (signature === last) return;
        last = signature;
        render();
      };
      editor.on("update", refresh);
      // 페이지 이름 바꾸기처럼 문서 밖에서 제목의 보이는 글자가 바뀌면 소비자가 알린다.
      const unsubscribe = portsOf(editor).inlineText?.subscribe?.(refresh);
      refresh();
      return {
        dom,
        destroy: () => {
          editor.off("update", refresh);
          unsubscribe?.();
        },
        stopEvent: (event: Event) => event.target instanceof HTMLElement && event.target.tagName === "BUTTON",
        ignoreMutation: () => true,
      };
    };
  },
});

/** 문서에 인용된 키들(처음 나온 순서, 중복 없음). */
function citedKeysOf(doc: PmNode): string[] {
  const sources: string[] = [];
  doc.descendants((node) => {
    if (node.type.name === "citation") sources.push(String(node.attrs.source ?? ""));
    return true;
  });
  return orderedCitedKeys(sources, citationKeys);
}

/** `key`를 처음 인용한 자리(인용 노드 바로 앞). 없으면 null. */
function firstCitationPos(doc: PmNode, key: string): number | null {
  let found: number | null = null;
  doc.descendants((node, pos) => {
    if (found !== null) return false;
    if (node.type.name === "citation" && citationKeys(String(node.attrs.source ?? "")).includes(key)) found = pos;
    return true;
  });
  return found;
}

/**
 * 참고문헌 `[bibliography]`: 저장하는 것은 자리뿐이고, 목록은 문서에 인용된 키들(처음 나온 순서)로 그때그때 그려진다.
 * 한 줄 글은 소비자의 포트(`citations.entries`)가 준다. 포트가 없거나 모르는 키는 키만 보인다.
 */
export const Bibliography = Node.create({
  name: "bibliography",
  group: "block",
  atom: true,
  selectable: true,
  draggable: true,
  parseHTML: () => [{ tag: "section[data-bibliography]" }],
  renderHTML: ({ HTMLAttributes }) => ["section", mergeAttributes({ "data-bibliography": "", class: "md-bibliography" }, HTMLAttributes)],

  addCommands() {
    return { insertBibliography: () => ({ commands }) => commands.insertContent({ type: this.name }) };
  },

  addNodeView() {
    return ({ editor }) => {
      const dom = document.createElement("section");
      dom.className = "md-bibliography";
      dom.setAttribute("data-bibliography", "");
      dom.contentEditable = "false";

      let generation = 0;
      const render = (keys: string[], entries: ReadonlyArray<string | null>) => {
        const strings = stringsOf(editor).extras.bibliography;
        dom.replaceChildren();
        const title = document.createElement("p");
        title.className = "md-bibliography-title";
        title.textContent = strings.title;
        dom.append(title);
        if (keys.length === 0) {
          const empty = document.createElement("p");
          empty.className = "md-bibliography-empty";
          empty.textContent = strings.empty;
          dom.append(empty);
          return;
        }
        const list = document.createElement("ul");
        keys.forEach((key, index) => {
          const item = document.createElement("li");
          item.setAttribute("data-key", key);
          const text = document.createElement("span");
          text.className = "md-bibliography-text";
          text.textContent = entries[index] ?? `@${key}`;
          const actions = document.createElement("span");
          actions.className = "md-bibliography-actions";
          const copy = document.createElement("button");
          copy.type = "button";
          copy.className = "md-bibliography-action";
          copy.textContent = strings.copy;
          copy.title = strings.copy;
          copy.addEventListener("mousedown", (event) => event.preventDefault());
          copy.addEventListener("click", () => {
            void navigator.clipboard
              .writeText(text.textContent ?? "")
              .then(() => {
                copy.textContent = strings.copied;
                window.setTimeout(() => (copy.textContent = strings.copy), 1500);
              })
              .catch(() => {});
          });
          const back = document.createElement("button");
          back.type = "button";
          back.className = "md-bibliography-action";
          back.textContent = "↩";
          back.title = strings.back;
          back.setAttribute("aria-label", strings.back);
          back.addEventListener("mousedown", (event) => event.preventDefault());
          back.addEventListener("click", () => {
            const pos = firstCitationPos(editor.state.doc, key);
            if (pos !== null) editor.chain().focus().setTextSelection(pos).scrollIntoView().run();
          });
          actions.append(copy, back);
          item.append(text, actions);
          list.append(item);
        });
        dom.append(list);
      };

      let last = "";
      const refresh = () => {
        const keys = citedKeysOf(editor.state.doc);
        const signature = keys.join("\u0000");
        if (signature === last) return;
        last = signature;
        const mine = ++generation;
        render(keys, []);
        const entries = portsOf(editor).citations?.entries;
        if (!entries || keys.length === 0) return;
        void entries(keys)
          .then((lines) => {
            if (mine === generation) render(keys, lines);
          })
          .catch(() => {});
      };
      editor.on("update", refresh);
      refresh();
      return {
        dom,
        destroy: () => editor.off("update", refresh),
        stopEvent: (event: Event) => event.target instanceof HTMLElement && event.target.tagName === "BUTTON",
        ignoreMutation: () => true,
      };
    };
  },
});
