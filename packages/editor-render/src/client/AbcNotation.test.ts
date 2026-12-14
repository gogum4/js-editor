// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { renderToStaticMarkup } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { AbcNotation } from "./AbcNotation.tsx";

(globalThis as unknown as { IS_REACT_ACT_ENVIRONMENT: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

let root: Root | null = null;
let container: HTMLElement;

beforeEach(() => {
  container = document.createElement("div");
  document.body.appendChild(container);
});
afterEach(() => {
  act(() => root?.unmount());
  root = null;
  document.body.innerHTML = "";
});

describe("AbcNotation", () => {
  it("서버 출력은 소스를 담은 <pre class=abc>이다 (JS가 꺼져도 소스가 보인다)", () => {
    expect(renderToStaticMarkup(createElement(AbcNotation, { source: "K:C\nC D E F |]" }))).toBe(
      '<pre class="abc">K:C\nC D E F |]</pre>',
    );
  });

  it("브라우저에서 abcjs로 SVG 오선보와 재생 단추를 그린다", async () => {
    root = createRoot(container);
    await act(async () => {
      root!.render(createElement(AbcNotation, { source: "X:1\nM:4/4\nL:1/4\nK:C\n[CEG] [GBd] |]" }));
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 50));
    });
    expect(container.querySelector("figure.abc-notation svg")).not.toBeNull();
    expect(container.querySelector(".abc-notation-btn")).not.toBeNull();
    expect(container.querySelector("pre.abc")).toBeNull();
  });

  it("빈 소스는 <pre class=abc>로 남는다", async () => {
    root = createRoot(container);
    await act(async () => {
      root!.render(createElement(AbcNotation, { source: "   " }));
    });
    await act(async () => {
      await new Promise((resolve) => setTimeout(resolve, 20));
    });
    expect(container.querySelector("pre.abc")).not.toBeNull();
  });
});
