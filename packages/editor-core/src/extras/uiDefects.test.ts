// @vitest-environment happy-dom
// UI 결함 수정(docs/JS-EDITOR-UI.md Phase 1)의 회귀 시험: 목차 점프, 한글 조합 중 Enter, 정의 목록 안내 글.
import { TextSelection } from "@tiptap/pm/state";
import { type Editor, Node } from "@tiptap/core";
import { afterEach, describe, expect, it } from "vitest";

import { createCoreExtensions } from "../coreExtensions";
import { memoryPorts } from "../ports/memory";
import { koStrings } from "../strings/ko";
import { newEditor } from "../testing/typing";

const extras = { comments: true, definitions: true, toc: true } as const;
const created: Editor[] = [];
afterEach(() => {
  for (const editor of created.splice(0)) editor.destroy();
});
const mount = (content: object) => {
  const editor = newEditor(content, createCoreExtensions(null, { extras }));
  created.push(editor);
  return editor;
};
const heading = (text: string, level = 2) => ({ type: "heading", attrs: { level }, content: [{ type: "text", text }] });

describe("목차 점프", () => {
  it("같은 제목이 여럿이어도 누른 항목의 제목으로 이동한다", () => {
    const editor = mount({
      type: "doc",
      content: [{ type: "toc" }, heading("개요"), { type: "paragraph" }, heading("개요"), { type: "paragraph" }, heading("개요")],
    });
    const buttons = [...editor.view.dom.querySelectorAll<HTMLButtonElement>(".md-toc li button")];
    expect(buttons).toHaveLength(3);

    const positions: number[] = [];
    editor.state.doc.forEach((node, offset) => {
      if (node.type.name === "heading") positions.push(offset);
    });

    for (const [index, button] of buttons.entries()) {
      button.click();
      // 제목 안쪽(시작 +1)에 커서가 놓여야 한다.
      expect(editor.state.selection.from).toBe(positions[index]! + 1);
    }
  });
});

describe("목차의 제목 글자", () => {
  // 소비자 쪽 인라인 atom(노트 앱의 페이지 링크처럼 id만 저장하는 것).
  const PageRef = Node.create({ name: "pageRef", group: "inline", inline: true, atom: true, addAttributes: () => ({ id: { default: null } }), renderHTML: () => ["span", { "data-page-ref": "" }] });
  const titles = new Map([["a", "Binary"], ["b", "Decimal"]]);
  const listeners = new Set<() => void>();
  const ports = memoryPorts({
    inlineText: {
      text: (node) => (node.type.name === "pageRef" ? (titles.get(String(node.attrs.id)) ?? "") : undefined),
      subscribe: (listener) => {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
    },
  });
  const ref = (id: string) => ({ type: "pageRef", attrs: { id } });
  const items = (editor: Editor) => [...editor.view.dom.querySelectorAll<HTMLButtonElement>(".md-toc li button")].map((button) => button.textContent);

  it("제목 안의 atom을 포트가 준 글자로, 코어 atom은 기본 글자로 넣는다", () => {
    const editor = newEditor(
      {
        type: "doc",
        content: [
          { type: "toc" },
          { type: "heading", attrs: { level: 2 }, content: [ref("a"), { type: "text", text: ", " }, ref("b"), { type: "text", text: ", Hexadecimal" }] },
          { type: "heading", attrs: { level: 2 }, content: [ref("a")] },
          { type: "heading", attrs: { level: 2 }, content: [{ type: "text", text: "주제 " }, { type: "tag", attrs: { name: "수학" } }] },
        ],
      },
      [...createCoreExtensions(null, { extras: { ...extras, tags: true }, ports }), PageRef],
    );
    created.push(editor);
    expect(items(editor)).toEqual(["Binary, Decimal, Hexadecimal", "Binary", "주제 #수학"]);

    // 문서 밖에서 글자가 바뀌면(페이지 이름 바꾸기) 알림으로 다시 그린다.
    titles.set("a", "이진수");
    for (const listener of listeners) listener();
    expect(items(editor)).toEqual(["이진수, Decimal, Hexadecimal", "이진수", "주제 #수학"]);

    editor.destroy();
    expect(listeners.size).toBe(0);
  });
});

describe("한글 조합 중 Enter", () => {
  const key = (init: KeyboardEventInit) => new KeyboardEvent("keydown", { key: "Enter", bubbles: true, cancelable: true, ...init });

  it("주석 입력칸: 조합 중의 Enter는 저장이 아니다", () => {
    const editor = mount({ type: "doc", content: [{ type: "paragraph", content: [{ type: "comment", attrs: { text: "메모" } }] }] });
    const chip = editor.view.dom.querySelector<HTMLElement>(".md-comment, [class*='comment']")!;
    chip.click();
    const input = editor.view.dom.querySelector<HTMLInputElement>("input")!;
    expect(input).toBeTruthy();

    const saved = () => (editor.getJSON().content![0]!.content![0] as { attrs: { text: string } }).attrs.text;

    input.value = "고친";
    input.dispatchEvent(key({ isComposing: true }));
    input.dispatchEvent(key({ keyCode: 229 }));
    // 조합을 확정하는 Enter가 저장으로 새면 글이 바뀐다.
    expect(saved()).toBe("메모");

    input.dispatchEvent(key({}));
    expect(saved()).toBe("고친");
  });

  it("주석 입력칸의 폭은 글자 수가 아니라 보이는 폭을 따른다", () => {
    const editor = mount({ type: "doc", content: [{ type: "paragraph", content: [{ type: "comment", attrs: { text: "가나다라마바사아자차카타파" } }] }] });
    editor.view.dom.querySelector<HTMLElement>(".md-comment, [class*='comment']")!.click();
    const input = editor.view.dom.querySelector<HTMLInputElement>("input")!;
    // 전각 13자 = 26칸 + 여유 2칸
    expect(input.size).toBe(28);
    input.value = "가";
    input.dispatchEvent(new Event("input", { bubbles: true }));
    expect(input.size).toBe(12);
  });
});

describe("정의 목록 안내 글", () => {
  it("빈 용어·설명 줄에 커서가 있으면 사전의 안내 글이 붙는다", () => {
    const editor = mount({
      type: "doc",
      content: [{ type: "definitionList", content: [{ type: "definitionTerm" }, { type: "definitionDetail" }] }],
    });
    const place = (selector: string) => {
      let target = -1;
      editor.state.doc.descendants((node, pos) => {
        if (target < 0 && node.type.name === selector) target = pos + 1;
      });
      editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, target)));
    };

    place("definitionTerm");
    expect(editor.view.dom.querySelector("dt")!.getAttribute("data-placeholder")).toBe(koStrings.extras.definition.termPlaceholder);

    place("definitionDetail");
    expect(editor.view.dom.querySelector("dd")!.getAttribute("data-placeholder")).toBe(koStrings.extras.definition.detailPlaceholder);
  });
});
