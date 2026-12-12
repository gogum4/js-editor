// @vitest-environment happy-dom
// 2단계 화면 개편: 색상·링크 패널, 표 막대의 묶음과 삭제 확인, 슬래시·이모지·자동완성 메뉴.
import { Editor } from "@tiptap/core";
import { TextSelection } from "@tiptap/pm/state";
import { act, createRef, useEffect, useReducer } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it, vi } from "vitest";
import * as Y from "yjs";

import { createCoreExtensions, type EmojiSuggestion, type SlashItem } from "@gogum4/editor-core";
import { createReactExtensions } from "./createReactExtensions";
import { TableToolbar } from "./hosts/TableToolbar";
import { CompletionMenuList } from "./menus/CompletionMenuList";
import { type EmojiMenuHandle, EmojiMenuList } from "./menus/EmojiMenuList";
import { type SlashMenuHandle, SlashMenuList } from "./menus/SlashMenuList";
import { ColorPanel } from "./parts/ColorPanel";
import { LinkForm } from "./parts/LinkForm";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let editor: Editor | null = null;
let root: Root | null = null;
afterEach(() => {
  act(() => root?.unmount());
  editor?.destroy();
  editor = null;
  root = null;
  document.body.innerHTML = "";
});

function render(node: React.ReactElement) {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root!.render(node));
}

/** 에디터가 바뀔 때마다 다시 그려 주는 감싸개(패널은 그릴 때의 상태를 읽는다). */
function Live({ editor: target, children }: { editor: Editor; children: () => React.ReactNode }) {
  const [, refresh] = useReducer((n: number) => n + 1, 0);
  useEffect(() => {
    target.on("transaction", refresh);
    return () => void target.off("transaction", refresh);
  }, [target]);
  return <>{children()}</>;
}

function makeEditor(options: Parameters<typeof createReactExtensions>[1] = {}): Editor {
  const element = document.createElement("div");
  document.body.append(element);
  editor = new Editor({ element, extensions: createReactExtensions(new Y.Doc(), options) });
  return editor;
}

const click = (selector: string) => {
  const target = document.querySelector<HTMLElement>(selector);
  expect(target, selector).not.toBeNull();
  act(() => target!.click());
};

describe("ColorPanel", () => {
  it("글자색은 A 칩, 배경색은 채운 칩이고, 걸린 색에는 aria-pressed가 켜진다", () => {
    const e = makeEditor({ extras: { marks: true } });
    e.commands.insertContent("글자");
    e.commands.selectAll();
    render(
      <Live editor={e}>
        {() => <ColorPanel editor={e} />}
      </Live>,
    );
    const textRed = '[data-kind="text"][data-color="red"]';
    expect(document.querySelector(textRed)!.textContent).toBe("A");
    expect(document.querySelector('[data-kind="background"][data-color="red"]')!.textContent).toBe("");
    expect(document.querySelector(textRed)!.getAttribute("aria-pressed")).toBe("false");
    click(textRed);
    expect(e.isActive("textColor")).toBe(true);
    expect(document.querySelector(textRed)!.getAttribute("aria-pressed")).toBe("true");
    click('[data-kind="text"][data-color="none"]');
    expect(e.isActive("textColor")).toBe(false);
  });
});

describe("LinkForm", () => {
  const typeAndSubmit = (value: string) => {
    const input = document.querySelector<HTMLInputElement>("input")!;
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(input, value);
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    act(() => void input.form!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
  };

  it("링크가 걸린 글에서는 해제 단추가 있고, 누르면 링크가 풀린다", () => {
    const e = makeEditor();
    e.commands.insertContent("글");
    e.commands.selectAll();
    e.commands.setLink({ href: "https://a.example" });
    const done = vi.fn();
    render(<LinkForm editor={e} onDone={done} />);
    expect(document.querySelector<HTMLInputElement>("input")!.value).toBe("https://a.example");
    click('[data-action="remove-link"]');
    expect(e.isActive("link")).toBe(false);
    expect(done).toHaveBeenCalled();
  });

  it("링크가 없으면 해제 단추가 없고, 열기(↗)는 주소가 올바를 때만 켜진다", () => {
    const e = makeEditor();
    e.commands.insertContent("글");
    e.commands.selectAll();
    render(<LinkForm editor={e} onDone={() => {}} />);
    expect(document.querySelector('[data-action="remove-link"]')).toBeNull();
    expect(document.querySelector('[data-action="copy-link"]')).toBeNull();
    expect(document.querySelector<HTMLButtonElement>('[data-action="open-link"]')!.disabled).toBe(true);
    typeAndSubmit("javascript:alert(1)");
    expect(e.isActive("link")).toBe(false);
    expect(document.querySelector('[role="alert"]')).not.toBeNull();
  });

  it("걸린 링크가 있을 때만 복사 단추가 보이고, 누르면 주소를 복사하고 잠깐 ✓로 알린다", async () => {
    const writeText = vi.fn(() => Promise.resolve());
    Object.defineProperty(navigator, "clipboard", { value: { writeText }, configurable: true });
    const e = makeEditor();
    e.commands.insertContent("글");
    e.commands.selectAll();
    e.commands.setLink({ href: "https://a.example/x" });
    render(<LinkForm editor={e} onDone={() => {}} />);
    const button = document.querySelector<HTMLButtonElement>('[data-action="copy-link"]')!;
    expect(button.dataset.state).toBe("idle");
    vi.useFakeTimers();
    try {
      await act(async () => button.click());
      expect(writeText).toHaveBeenCalledWith("https://a.example/x");
      expect(button.dataset.state).toBe("copied");
      act(() => void vi.advanceTimersByTime(1500));
      expect(button.dataset.state).toBe("idle");
    } finally {
      vi.useRealTimers();
    }
  });

  it("빈 칸으로 적용하면 링크를 해제한다", () => {
    const e = makeEditor();
    e.commands.insertContent("글");
    e.commands.selectAll();
    e.commands.setLink({ href: "https://a.example" });
    render(<LinkForm editor={e} onDone={() => {}} />);
    typeAndSubmit("   ");
    expect(e.isActive("link")).toBe(false);
  });
});

describe("TableToolbar", () => {
  function mountTable() {
    const e = makeEditor();
    e.commands.insertContent({
      type: "table",
      content: [
        { type: "tableRow", content: [{ type: "tableHeader", content: [{ type: "paragraph", content: [{ type: "text", text: "가" }] }] }, { type: "tableHeader", content: [{ type: "paragraph", content: [{ type: "text", text: "나" }] }] }] },
      ],
    });
    act(() => void e.view.dispatch(e.state.tr.setSelection(TextSelection.create(e.state.doc, 4))));
    render(<TableToolbar editor={e} />);
    return e;
  }

  it("단추가 행·열·셀·정렬·표 묶음으로 나뉘고 아이콘이 있다", () => {
    mountTable();
    const groups = [...document.querySelectorAll(".table-toolbar-group")].map((g) => g.getAttribute("aria-label"));
    expect(groups).toEqual(["행", "열", "셀", "열 정렬", "표"]);
    expect(document.querySelectorAll(".table-toolbar-sep").length).toBe(4);
    expect(document.querySelectorAll("[data-table-action] svg.md-icon").length).toBe(14);
  });

  it("표 삭제는 두 번 눌러야 하고, 확인 상태는 시간이 지나면 풀린다", () => {
    vi.useFakeTimers();
    try {
      const e = mountTable();
      click('[data-table-action="deleteTable"]');
      const button = document.querySelector<HTMLElement>('[data-table-action="deleteTable"]')!;
      expect(button.dataset.confirming).toBe("true");
      expect(JSON.stringify(e.getJSON())).toContain('"table"');
      act(() => void vi.advanceTimersByTime(3100));
      expect(document.querySelector<HTMLElement>('[data-table-action="deleteTable"]')!.dataset.confirming).toBeUndefined();
      click('[data-table-action="deleteTable"]');
      click('[data-table-action="deleteTable"]');
      expect(JSON.stringify(e.getJSON())).not.toContain('"table"');
    } finally {
      vi.useRealTimers();
    }
  });
});

describe("SlashMenuList", () => {
  const items = (): SlashItem[] => {
    const slash = createCoreExtensions(null, { extras: { marks: true } }).find((extension) => extension.name === "slashCommand");
    return (slash!.options as { items: SlashItem[] }).items;
  };

  it("검색어가 없으면 분류 머리글로 묶고 색상 항목은 한 줄로 접는다", () => {
    render(<SlashMenuList items={items()} command={() => {}} query="" />);
    const headings = [...document.querySelectorAll(".md-menu-heading")].map((h) => h.textContent);
    expect(headings).toEqual(["기본 블록", "구조·미디어", "수식·다이어그램", "서식·색상"]);
    expect(document.querySelector('[data-slash-id="color-red"]')).toBeNull();
    expect(document.querySelector('[data-slash-group="colors"]')).not.toBeNull();
    expect(document.querySelector('[data-slash-id="heading1"] .md-menu-hint')!.textContent).toBe("#");
    expect(document.querySelector('[data-slash-id="heading1"] svg.md-icon')).not.toBeNull();
  });

  it("접힌 색상 줄을 고르면(Enter) 색상 항목이 펼쳐진다", () => {
    const handle = createRef<SlashMenuHandle>();
    const picked = vi.fn();
    render(<SlashMenuList ref={handle} items={items()} command={picked} query="" />);
    act(() => void handle.current!.onKeyDown(new KeyboardEvent("keydown", { key: "End" })));
    expect(document.querySelector('[data-slash-group="colors"]')!.getAttribute("data-active")).toBe("true");
    act(() => void handle.current!.onKeyDown(new KeyboardEvent("keydown", { key: "Enter" })));
    expect(picked).not.toHaveBeenCalled();
    expect(document.querySelector('[data-slash-group="colors"]')).toBeNull();
    expect(document.querySelector('[data-slash-id="color-red"]')).not.toBeNull();
  });

  it("검색어가 있으면 머리글 없이 보이고 맞은 글자를 강조한다", () => {
    const found = items().filter((item) => item.label.includes("제목"));
    render(<SlashMenuList items={found} command={() => {}} query="제목" />);
    expect(document.querySelector(".md-menu-heading")).toBeNull();
    expect(document.querySelector('[data-slash-id="heading1"] mark.md-menu-mark')!.textContent).toBe("제목");
  });

  it("Home·End로 처음과 끝 항목으로 간다", () => {
    const handle = createRef<SlashMenuHandle>();
    render(<SlashMenuList ref={handle} items={items().slice(0, 5)} command={() => {}} query="x" />);
    act(() => void handle.current!.onKeyDown(new KeyboardEvent("keydown", { key: "End" })));
    expect(document.querySelectorAll("[data-active=true]")[0]!.getAttribute("data-slash-id")).toBe(items()[4]!.id);
    act(() => void handle.current!.onKeyDown(new KeyboardEvent("keydown", { key: "Home" })));
    expect(document.querySelectorAll("[data-active=true]")[0]!.getAttribute("data-slash-id")).toBe(items()[0]!.id);
  });
});

describe("CompletionMenuList", () => {
  it("앞부분 일치를 굵게 하고 종류를 이름표로 보인다", () => {
    render(<CompletionMenuList items={[{ word: "function", kind: "keyword" }, { word: "fun", kind: "word" }]} command={() => {}} query="fu" />);
    expect(document.querySelector('[data-completion-word="function"] b.md-menu-prefix')!.textContent).toBe("fu");
    expect(document.querySelector('[data-completion-word="function"] .md-menu-badge.is-keyword')!.textContent).toBe("예약어");
    expect(document.querySelector('[data-completion-word="fun"] .md-menu-badge.is-word')!.textContent).toBe("코드 안");
  });
});

describe("EmojiMenuList", () => {
  const emoji = (count: number): EmojiSuggestion[] => Array.from({ length: count }, (_, i) => ({ emoji: String.fromCodePoint(0x1f600 + i), name: `e${i}`, recent: false }) as EmojiSuggestion);
  const key = (handle: React.RefObject<EmojiMenuHandle | null>, name: string) => act(() => void handle.current!.onKeyDown(new KeyboardEvent("keydown", { key: name })));
  const activeName = () => document.querySelector("[data-active=true]")!.getAttribute("data-emoji-name");

  it("검색어가 없으면 격자와 미리 보기 줄, 있으면 한 줄씩의 목록이다", () => {
    render(<EmojiMenuList items={emoji(12)} command={() => {}} query="" />);
    expect(document.querySelector(".md-menu-grid")).not.toBeNull();
    expect(document.querySelector(".md-menu-preview")!.textContent).toContain(":e0:");
    act(() => root!.render(<EmojiMenuList items={emoji(3)} command={() => {}} query="e" />));
    expect(document.querySelector(".md-menu-grid")).toBeNull();
    expect(document.querySelector(".md-menu-preview")).toBeNull();
  });

  it("격자에서는 ←→가 한 칸, ↑↓가 한 줄(6칸)이고 Home·End가 처음·끝이다", () => {
    const handle = createRef<EmojiMenuHandle>();
    render(<EmojiMenuList ref={handle} items={emoji(12)} command={() => {}} query="" />);
    key(handle, "ArrowRight");
    expect(activeName()).toBe("e1");
    key(handle, "ArrowDown");
    expect(activeName()).toBe("e7");
    key(handle, "ArrowUp");
    expect(activeName()).toBe("e1");
    key(handle, "ArrowUp"); // 맨 윗줄에서 위로 → 같은 열의 맨 아랫칸
    expect(activeName()).toBe("e7");
    key(handle, "End");
    expect(activeName()).toBe("e11");
    key(handle, "Home");
    expect(activeName()).toBe("e0");
  });
});
