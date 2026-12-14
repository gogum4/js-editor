// @vitest-environment happy-dom
import { Editor } from "@tiptap/core";
import { EditorContent } from "@tiptap/react";
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { memoryPorts } from "@gogum4/editor-core";
import { EditorPortsProvider } from "../context";
import { createReactExtensions } from "../createReactExtensions";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let editor: Editor | null = null;

beforeEach(() => {
  document.body.innerHTML = "";
});

afterEach(() => {
  act(() => root?.unmount());
  editor?.destroy();
  root = null;
  editor = null;
  document.body.innerHTML = "";
});

async function mountAbc(code: string) {
  const ports = memoryPorts();
  const container = document.createElement("div");
  document.body.appendChild(container);
  editor = new Editor({
    extensions: createReactExtensions(null, { ports }),
    content: {
      type: "doc",
      content: [
        {
          type: "codeBlock",
          attrs: { language: "abc" },
          content: code ? [{ type: "text", text: code }] : [],
        },
      ],
    },
  });
  root = createRoot(container);
  await act(async () => {
    root!.render(createElement(EditorPortsProvider, { ports, children: createElement(EditorContent, { editor }) }));
  });
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 60));
  });
  return container;
}

describe("AbcPreview (abc 코드 블록)", () => {
  it("빈 abc 블록에는 안내 글을 보인다", async () => {
    const container = await mountAbc("");
    expect(container.querySelector(".abc-empty")?.textContent).toContain("ABC");
  });

  it("abc 코드를 SVG 오선보로 그리고 코드 접기 단추를 제공한다", async () => {
    const container = await mountAbc("X:1\nM:4/4\nL:1/4\nK:C\n[CEG] [FAc] [GBd] [ceg] |]");
    expect(container.querySelector(".abc-score svg")).not.toBeNull();
    const toggle = container.querySelector<HTMLButtonElement>(".code-block-toggle");
    expect(toggle).not.toBeNull();
    const pre = container.querySelector("pre");
    expect(pre?.hidden).toBe(false);
    await act(async () => {
      toggle!.click();
    });
    expect(pre?.hidden).toBe(true);
  });

  it("건반 입력기를 열어 단음·화음·마디선·되돌리기로 ABC 코드를 바로 편집한다", async () => {
    const container = await mountAbc("");
    const kbToggle = container.querySelector<HTMLButtonElement>('[data-abc-control="keyboard"]');
    expect(kbToggle).not.toBeNull();
    await act(async () => {
      kbToggle!.click();
    });

    // 단음 입력: 빈 블록에서 C4(60)를 누르면 기본 헤더 + C가 들어간다.
    const c4 = container.querySelector<HTMLButtonElement>('[data-midi="60"]');
    expect(c4).not.toBeNull();
    await act(async () => {
      c4!.click();
    });
    expect(editor!.state.doc.textContent).toBe("X:1\nM:4/4\nL:1/4\nK:C\nC");

    // 화음 모드 전환 후 C4·E4·G4를 쌓고 넣기
    await act(async () => {
      container.querySelector<HTMLButtonElement>('[data-abc-kb="chord"]')!.click();
    });
    await act(async () => {
      container.querySelector<HTMLButtonElement>('[data-midi="60"]')!.click();
      container.querySelector<HTMLButtonElement>('[data-midi="64"]')!.click();
      container.querySelector<HTMLButtonElement>('[data-midi="67"]')!.click();
    });
    expect(container.querySelector(".abc-kb-chord-preview")?.textContent).toBe("[CEG]");

    await act(async () => {
      container.querySelector<HTMLButtonElement>('[data-abc-kb="chord-insert"]')!.click();
    });
    expect(editor!.state.doc.textContent).toBe("X:1\nM:4/4\nL:1/4\nK:C\nC [CEG]");

    // 마지막 음 지우기(⌫)
    await act(async () => {
      container.querySelector<HTMLButtonElement>('[data-abc-kb="undo"]')!.click();
    });
    expect(editor!.state.doc.textContent).toBe("X:1\nM:4/4\nL:1/4\nK:C\nC");
  });
});
