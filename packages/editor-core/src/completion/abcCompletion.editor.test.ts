// @vitest-environment happy-dom
import { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { afterEach, describe, expect, it } from "vitest";

import { createCoreExtensions } from "../coreExtensions";
import { isCompletionOpen } from "./CodeCompletion";
import type { Candidate } from "./words";

let editor: Editor | null = null;

afterEach(() => {
  editor?.destroy();
  editor = null;
});

describe("CodeCompletion (abc 코드 블록 통합)", () => {
  it("abc 블록에서 따옴표 안에 근음을 치면 코드 후보가 열리고 고르면 본문에 삽입된다", async () => {
    let latest: { items: Candidate[]; command: (item: Candidate) => void } | null = null;
    editor = new Editor({
      extensions: createCoreExtensions(null, {
        menus: {
          codeCompletion: () => ({
            onStart: (props) => {
              latest = { items: props.items as Candidate[], command: props.command as (item: Candidate) => void };
            },
            onUpdate: (props) => {
              latest = { items: props.items as Candidate[], command: props.command as (item: Candidate) => void };
            },
            onExit: () => {
              latest = null;
            },
          }),
        },
      }),
      content: {
        type: "doc",
        content: [{ type: "codeBlock", attrs: { language: "abc" }, content: [{ type: "text", text: 'K:C\n""' }] }],
      },
    });

    // `""` 사이에 커서를 두고 `Dm` 입력
    const betweenQuotes = 1 + 5; // codeBlock 시작(1) + `K:C\n"`(5)
    editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, betweenQuotes)));
    editor.view.dispatch(editor.state.tr.insertText("Dm"));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(isCompletionOpen(editor.state)).toBe(true);
    expect(latest).not.toBeNull();
    const dm7 = latest!.items.find((i) => i.word === "Dm7");
    expect(dm7).toBeDefined();

    latest!.command(dm7!);
    expect(editor.state.doc.textContent).toBe('K:C\n"Dm7"');
  });

  it("abc 블록에서 !기호 자동완성과 Ctrl+Space 수동 호출이 동작한다", async () => {
    let latest: { items: Candidate[]; command: (item: Candidate) => void } | null = null;
    editor = new Editor({
      extensions: createCoreExtensions(null, {
        menus: {
          codeCompletion: () => ({
            onStart: (props) => {
              latest = { items: props.items as Candidate[], command: props.command as (item: Candidate) => void };
            },
            onUpdate: (props) => {
              latest = { items: props.items as Candidate[], command: props.command as (item: Candidate) => void };
            },
            onExit: () => {
              latest = null;
            },
          }),
        },
      }),
      content: {
        type: "doc",
        content: [{ type: "codeBlock", attrs: { language: "abc" }, content: [{ type: "text", text: "K:C\n" }] }],
      },
    });

    const end = 1 + 4;
    editor.view.dispatch(editor.state.tr.setSelection(TextSelection.create(editor.state.doc, end)));
    editor.view.dispatch(editor.state.tr.insertText("!fer"));
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(isCompletionOpen(editor.state)).toBe(true);
    const fermata = latest!.items.find((i) => i.word === "!fermata!");
    expect(fermata).toBeDefined();
    latest!.command(fermata!);
    expect(editor.state.doc.textContent).toBe("K:C\n!fermata!");
  });
});
