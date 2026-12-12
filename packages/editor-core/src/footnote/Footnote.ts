import { mergeAttributes, Node } from "@tiptap/core";
import { NodeSelection, Plugin, PluginKey } from "@tiptap/pm/state";
import { Decoration, DecorationSet, type EditorView } from "@tiptap/pm/view";

import { blockFlashKey } from "../extensions/BlockFlash";
import { stringsOf, uiOf } from "../ports/editorPorts";
import { collectFootnotes, transactionMayChangeFootnotes } from "./footnotes";
import type { NodeViewOptions } from "../ports/ui";

const listKey = new PluginKey<string[]>("footnoteList");

/** 목록에서 본문으로 돌아가 이동했을 때 그 문단을 강조해 두는 시간(ms). */
const FLASH_MS = 1600;

/** 본문의 `index`번째 각주를 선택하고 화면에 보이게 하며, 그 문단에 블록 id가 있으면 잠깐 강조한다. 문서는 바꾸지 않는다. */
export function jumpToFootnote(view: EditorView, index: number): boolean {
  const note = collectFootnotes(view.state.doc)[index];
  if (!note) return false;
  const tr = view.state.tr.setSelection(NodeSelection.create(view.state.doc, note.pos)).scrollIntoView();
  const blockId = view.state.doc.resolve(note.pos).parent.attrs.id as string | undefined;
  if (blockId) tr.setMeta(blockFlashKey, blockId);
  view.dispatch(tr);
  view.focus();
  if (blockId) {
    setTimeout(() => {
      if (!view.isDestroyed) view.dispatch(view.state.tr.setMeta(blockFlashKey, null));
    }, FLASH_MS);
  }
  return true;
}

/**
 * 각주: 문장 안에 번호(위첨자)로 보이는 인라인 노드. 내용은 **평문 문자열**(`text`)이고, 번호는 문서 순서로 정해져서(CSS 카운터)
 * 앞에 각주를 끼우거나 지우면 번호가 저절로 바뀐다. 페이지 맨 끝에 각주들이 목록으로 모여 보인다(저장되는 것이 아니라 그려지는 것).
 * 내용은 번호를 눌러 열리는 입력 창에서 고친다. `/각주`로 만든다. 미주는 같은 기능으로 본다(페이지 끝에 모인다).
 */
export const Footnote = Node.create<NodeViewOptions>({
  name: "footnote",

  // 노드 뷰는 소비자가 주입한다(`createCoreExtensions({ views })`). 없으면 renderHTML 기본 렌더.
  addOptions: () => ({ nodeView: null }),
  group: "inline",
  inline: true,
  atom: true,
  selectable: true,

  addAttributes() {
    return {
      text: {
        default: "",
        parseHTML: (element) => element.getAttribute("data-text") ?? "",
        renderHTML: (attributes) => ({ "data-text": String(attributes.text ?? "") }),
      },
    };
  },

  parseHTML() {
    return [{ tag: "sup[data-footnote]" }];
  },

  renderHTML({ HTMLAttributes }) {
    return ["sup", mergeAttributes({ "data-footnote": "", class: "footnote-ref" }, HTMLAttributes)];
  },

  addNodeView() {
    return this.options.nodeView;
  },

  addProseMirrorPlugins() {
    const editor = this.editor;
    const strings = () => stringsOf(editor).footnote;

    /** 페이지 끝의 각주 목록. 항목을 누르면 그 각주의 편집 창이 열린다(위치는 누를 때의 문서에서 순서로 찾는다). */
    const buildList = (view: EditorView, texts: string[]) => {
      const section = document.createElement("section");
      section.className = "footnote-list";
      section.contentEditable = "false";
      section.setAttribute("data-footnote-list", "");
      const heading = document.createElement("p");
      heading.className = "footnote-list-title";
      heading.textContent = strings().heading;
      const list = document.createElement("ol");
      texts.forEach((text, index) => {
        const item = document.createElement("li");
        const label = document.createElement("span");
        label.className = "footnote-text";
        label.textContent = text === "" ? strings().empty : text;
        // 내용이 빈 각주는 안내 글이라 다르게(기울임·흐린 색) 보인다.
        if (text === "") item.setAttribute("data-empty", "true");
        // ↩ 본문: 본문에서 이 각주가 달린 자리로 돌아가 보여 준다(그 문단을 잠깐 강조).
        const back = document.createElement("button");
        back.type = "button";
        back.className = "footnote-back";
        back.setAttribute("data-footnote-back", "");
        back.textContent = strings().backToText;
        back.title = strings().backToTextTitle;
        back.addEventListener("mousedown", (event) => event.preventDefault());
        back.addEventListener("click", (event) => {
          event.stopPropagation();
          jumpToFootnote(view, index);
        });
        item.append(label, back);
        item.addEventListener("click", () => {
          const current = collectFootnotes(view.state.doc)[index];
          if (current) uiOf(editor).openFootnoteEditor(editor, current.pos);
        });
        list.appendChild(item);
      });
      section.append(heading, list);
      return section;
    };

    return [
      new Plugin<string[]>({
        key: listKey,
        state: {
          init: (_config, state) => collectFootnotes(state.doc).map((note) => note.text),
          // 각주와 상관없는 편집(글자 입력 등)에서는 문서를 다시 훑지 않고 이전 목록을 그대로 쓴다.
          apply: (tr, previous, _oldState, newState) =>
            transactionMayChangeFootnotes(tr) ? collectFootnotes(newState.doc).map((note) => note.text) : previous,
        },
        props: {
          decorations: (state) => {
            const texts = listKey.getState(state);
            if (!texts || texts.length === 0) return null;
            return DecorationSet.create(state.doc, [
              Decoration.widget(state.doc.content.size, (view) => buildList(view, texts), {
                side: 1,
                ignoreSelection: true,
                // 내용이 같으면 같은 DOM을 다시 쓴다.
                key: `footnotes:${texts.join("\u0000")}`,
              }),
            ]);
          },
        },
      }),
    ];
  },
});
