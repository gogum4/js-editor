// @vitest-environment happy-dom
// 마우스를 올려 활성 항목이 바뀔 때는 목록이 스크롤되지 않는다(밀리면 클릭이 빗나간다). 키보드로 옮길 때만 스크롤한다.
import { act, useState } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { LatexCommand } from "@gogum4/editor-core";

import { LatexCompletionMenu } from "./menus/LatexCompletionMenu";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const items: LatexCommand[] = ["alpha", "beta", "gamma", "delta", "epsilon", "zeta"].map((name) => ({
  name,
  kind: "그리스",
  desc: name,
  insert: `\\${name}`,
  example: `\\${name}`,
  keys: name,
}));
let root: Root | null = null;
let setActiveFromOutside: (index: number) => void = () => {};
const scrollIntoView = vi.fn();

beforeEach(() => {
  scrollIntoView.mockClear();
  Element.prototype.scrollIntoView = scrollIntoView;
});
afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.innerHTML = "";
});

function Harness() {
  const [active, setActive] = useState(0);
  setActiveFromOutside = setActive;
  return <LatexCompletionMenu items={items} active={active} above={false} onPick={() => {}} onHover={setActive} />;
}

function mount() {
  const host = document.createElement("div");
  document.body.append(host);
  root = createRoot(host);
  act(() => root!.render(<Harness />));
  // 첫 그리기에서 한 번 맞추는 스크롤은 세지 않는다.
  scrollIntoView.mockClear();
}

describe("LaTeX 자동완성 목록 스크롤", () => {
  it("마우스를 올려 활성 항목이 바뀌어도 스크롤하지 않는다", () => {
    mount();
    const rows = document.querySelectorAll<HTMLElement>(".md-latex-item");
    act(() => {
      rows[3]!.dispatchEvent(new MouseEvent("mousemove", { bubbles: true }));
    });
    expect(document.querySelector('[data-active="true"]')).toBe(rows[3]);
    expect(scrollIntoView).not.toHaveBeenCalled();
  });

  it("키보드처럼 바깥에서 활성 항목을 바꾸면 스크롤한다", () => {
    mount();
    act(() => setActiveFromOutside(4));
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });

  it("마우스로 바꾼 뒤의 키보드 이동은 다시 스크롤한다", () => {
    mount();
    const rows = document.querySelectorAll<HTMLElement>(".md-latex-item");
    act(() => {
      rows[2]!.dispatchEvent(new MouseEvent("mousemove", { bubbles: true }));
    });
    act(() => setActiveFromOutside(5));
    expect(scrollIntoView).toHaveBeenCalledTimes(1);
  });
});

describe("LaTeX 자동완성 자세히 보기", () => {
  it("넣을 글의 커서 자리(▮)만 강조 span으로 감싼다", () => {
    const frac: LatexCommand = { name: "frac", kind: "구조", desc: "분수", insert: "\\frac{$0}{}", example: "\\frac{a}{b}", keys: "frac" };
    const host = document.createElement("div");
    document.body.append(host);
    root = createRoot(host);
    act(() => root!.render(<LatexCompletionMenu items={[frac]} active={0} above={false} onPick={() => {}} onHover={() => {}} />));
    const insert = document.querySelector(".md-latex-insert")!;
    expect(insert.textContent).toBe("\\frac{▮}{}");
    expect(insert.querySelector(".md-latex-caret")?.textContent).toBe("▮");
    expect(document.querySelector(".md-latex-kind")?.textContent).toBe("구조");
  });
});
