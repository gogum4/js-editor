// @vitest-environment happy-dom
import { Editor } from "@tiptap/core";
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import * as Y from "yjs";

import { createReactExtensions } from "./createReactExtensions";
import { FixedToolbar } from "./hosts/FixedToolbar";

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

function mount(options: Parameters<typeof createReactExtensions>[1] = {}): Editor {
  const element = document.createElement("div");
  const bar = document.createElement("div");
  document.body.append(bar, element);
  editor = new Editor({ element, extensions: createReactExtensions(new Y.Doc(), options) });
  root = createRoot(bar);
  act(() => root!.render(<FixedToolbar editor={editor} />));
  return editor;
}

const click = (selector: string) => {
  const target = document.querySelector<HTMLElement>(selector);
  expect(target, selector).not.toBeNull();
  act(() => target!.click());
};

describe("FixedToolbar", () => {
  it("서식·블록 단추를 누르면 에디터가 바뀌고 눌림 표시가 따라온다", () => {
    const e = mount();
    e.commands.insertContent("안녕 세계"); // Collaboration이 있어서 content 옵션은 무시된다
    e.commands.selectAll();
    click('[data-mark="bold"]');
    expect(e.isActive("bold")).toBe(true);
    expect(document.querySelector('[data-mark="bold"]')!.getAttribute("aria-pressed")).toBe("true");

    e.commands.setTextSelection(2);
    click('[data-block="bulletList"]');
    expect(e.isActive("bulletList")).toBe(true);
  });

  it("블록 종류 목록에서 제목을 고르면 제목이 되고, 지금 블록 이름이 단추에 보인다", () => {
    const e = mount();
    const trigger = () => document.querySelector<HTMLButtonElement>('[data-action="block-type"]')!;
    expect(trigger().dataset.value).toBe("paragraph");
    click('[data-action="block-type"]');
    expect(document.querySelector('[role="listbox"]')).not.toBeNull();
    // 제목 크기를 미리 보여 주고 Markdown 힌트가 붙는다
    expect(document.querySelector('[data-item="heading2"] .fixed-toolbar-block-preview.is-heading2')).not.toBeNull();
    expect(document.querySelector('[data-item="heading2"] kbd')!.textContent).toBe("##");
    click('[data-item="heading2"]');
    expect(e.isActive("heading", { level: 2 })).toBe(true);
    expect(document.querySelector('[role="listbox"]')).toBeNull();
    expect(trigger().dataset.value).toBe("heading2");
    expect(trigger().textContent).toContain("제목 2");
  });

  it("블록 종류 목록은 키보드(↑↓ Home End Enter Esc)로 고른다", () => {
    const e = mount();
    click('[data-action="block-type"]');
    const list = document.querySelector<HTMLElement>('[role="listbox"]')!;
    const key = (name: string) => act(() => void list.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true })));
    expect(list.querySelector('[data-active="true"]')!.getAttribute("data-item")).toBe("paragraph");
    key("End");
    expect(list.querySelector('[data-active="true"]')!.getAttribute("data-item")).toBe("heading3");
    key("ArrowUp");
    expect(list.querySelector('[data-active="true"]')!.getAttribute("data-item")).toBe("heading2");
    key("Enter");
    expect(e.isActive("heading", { level: 2 })).toBe(true);
    click('[data-action="block-type"]');
    act(() => void document.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true })));
    expect(document.querySelector('[role="listbox"]')).toBeNull();
  });

  it("목록에 없는 블록의 이름을 보이고, 모르는 블록은 —로 보인다", () => {
    const e = mount();
    const shown = () => document.querySelector<HTMLElement>('[data-action="block-type"] .fixed-toolbar-block-label')!.textContent;
    act(() => {
      e.commands.setHeading({ level: 3 });
    });
    expect(shown()).toBe("제목 3");
    // 코드 블록 안에서는 서식 단추가 잠기고 블록 종류도 바꿀 수 없다
    act(() => {
      e.commands.setCodeBlock();
    });
    expect(document.querySelector<HTMLButtonElement>('[data-action="block-type"]')!.disabled).toBe(true);
    expect(document.querySelector<HTMLButtonElement>('[data-mark="bold"]')!.disabled).toBe(true);
    act(() => {
      e.commands.setHorizontalRule();
      e.commands.setNodeSelection(e.state.selection.from - 1 < 0 ? 0 : e.state.selection.from - 1);
    });
    expect(shown()).not.toBe("");
  });

  it("실행 취소·다시 실행은 할 수 있을 때만 켜진다", () => {
    const e = mount();
    const undo = () => document.querySelector<HTMLButtonElement>('[data-action="undo"]')!;
    const redo = () => document.querySelector<HTMLButtonElement>('[data-action="redo"]')!;
    expect(undo().disabled).toBe(true);
    expect(redo().disabled).toBe(true);
    act(() => {
      e.commands.setTextSelection(1);
      e.commands.insertContent("가나다");
    });
    expect(undo().disabled).toBe(false);
    click('[data-action="undo"]');
    expect(e.getText()).not.toContain("가나다");
    expect(redo().disabled).toBe(false);
    click('[data-action="redo"]');
    expect(e.getText()).toContain("가나다");
  });

  it("단추 이름에 단축키가 붙고 서식 단추에는 아이콘(SVG)이 있다", () => {
    mount();
    const bold = document.querySelector<HTMLElement>('[data-mark="bold"]')!;
    expect(bold.title).toMatch(/^굵게 \((Ctrl\+B|⌘B)\)$/);
    expect(bold.querySelector("svg.md-icon")).not.toBeNull();
    expect(document.querySelector('[data-action="undo"]')!.getAttribute("title")).toMatch(/실행 취소 \((Ctrl\+Z|⌘Z)\)/);
  });

  it("링크 단추는 주소 폼을 열고, 위험한 주소는 거절하고 안내를 보인다", () => {
    const e = mount();
    e.commands.insertContent("글");
    act(() => {
      e.commands.selectAll();
    });
    click('[data-action="link"]');
    const input = document.querySelector<HTMLInputElement>(".selection-toolbar-form input")!;
    const submit = (value: string) => {
      act(() => {
        const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!;
        setter.call(input, value);
        input.dispatchEvent(new Event("input", { bubbles: true }));
      });
      act(() => void input.form!.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true })));
    };
    submit("javascript:alert(1)");
    expect(document.querySelector(".selection-toolbar-hint")).not.toBeNull();
    expect(e.isActive("link")).toBe(false);
    submit("example.com");
    expect(e.getAttributes("link").href).toBe("https://example.com");
  });

  it("삽입 메뉴는 막대에 있는 항목을 뺀 슬래시 항목을 보이고, 고르면 닫힌다", () => {
    const e = mount();
    expect(document.querySelector(".fixed-toolbar-menu")).toBeNull();
    click('[data-action="insert"]');
    expect(document.querySelector('[data-item="table"]')).not.toBeNull();
    // 막대 안(overflow)에 갇히지 않게 화면 좌표로 띄운다
    expect(document.querySelector<HTMLElement>(".fixed-toolbar-menu")!.style.top).not.toBe("");
    expect(document.querySelector('[data-item="bulletList"]')).toBeNull();
    click('[data-item="horizontalRule"]');
    expect(document.querySelector(".fixed-toolbar-menu")).toBeNull();
    expect(JSON.stringify(e.getJSON())).toContain("horizontalRule");
  });

  it("삽입 메뉴는 분류 구역으로 묶이고, 찾기 칸으로 거르며, 색상 항목은 검색할 때만 나온다", () => {
    mount({ extras: { marks: true } });
    click('[data-action="insert"]');
    const headings = [...document.querySelectorAll(".fixed-toolbar-insert-menu .md-menu-heading")].map((h) => h.textContent);
    expect(headings).toEqual(expect.arrayContaining(["구조·미디어"]));
    expect(document.querySelector('[data-item="color-red"]')).toBeNull();
    const filter = document.querySelector<HTMLInputElement>(".fixed-toolbar-filter")!;
    act(() => {
      Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, "value")!.set!.call(filter, "글자색");
      filter.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(document.querySelector(".fixed-toolbar-insert-menu .md-menu-heading")).toBeNull();
    expect(document.querySelector('[data-item="color-red"]')).not.toBeNull();
  });

  it("삽입 메뉴는 ↓·Enter로 고르고 Esc로 닫는다", () => {
    const e = mount();
    click('[data-action="insert"]');
    const filter = document.querySelector<HTMLInputElement>(".fixed-toolbar-filter")!;
    const key = (name: string) => act(() => void filter.dispatchEvent(new KeyboardEvent("keydown", { key: name, bubbles: true, cancelable: true })));
    const first = document.querySelector('[data-active="true"]')!.getAttribute("data-item");
    key("ArrowDown");
    expect(document.querySelector('[data-active="true"]')!.getAttribute("data-item")).not.toBe(first);
    key("Home");
    expect(document.querySelector('[data-active="true"]')!.getAttribute("data-item")).toBe(first);
    key("Enter");
    expect(document.querySelector(".fixed-toolbar-insert-menu")).toBeNull();
    expect(JSON.stringify(e.getJSON()).length).toBeGreaterThan(0);
    click('[data-action="insert"]');
    act(() => void document.querySelector(".fixed-toolbar-filter")!.dispatchEvent(new KeyboardEvent("keydown", { key: "Escape", bubbles: true, cancelable: true })));
    expect(document.querySelector(".fixed-toolbar-insert-menu")).toBeNull();
  });

  it("편집할 수 없으면 아무것도 그리지 않는다", () => {
    const e = mount();
    act(() => e.setEditable(false));
    expect(document.querySelector('[data-testid="fixed-toolbar"]')).toBeNull();
  });
});
