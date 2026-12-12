import { describe, expect, it } from "vitest";

import { computeFloatingPosition, computeMenuPosition } from "./menuPosition.ts";

const viewport = { width: 1000, height: 700 };
const menu = { width: 300, height: 320 };

describe("computeMenuPosition", () => {
  it("opens below the cursor when there is room", () => {
    const pos = computeMenuPosition({ left: 200, top: 100, bottom: 124 }, menu, viewport);
    expect(pos).toEqual({ left: 200, top: 130, placement: "below" });
  });

  it("opens above the cursor when it does not fit below but fits above", () => {
    const pos = computeMenuPosition({ left: 200, top: 600, bottom: 624 }, menu, viewport);
    expect(pos.placement).toBe("above");
    expect(pos.top).toBe(600 - 6 - 320);
  });

  it("keeps the menu inside the window horizontally", () => {
    expect(computeMenuPosition({ left: 950, top: 100, bottom: 124 }, menu, viewport).left).toBe(692);
    expect(computeMenuPosition({ left: -40, top: 100, bottom: 124 }, menu, viewport).left).toBe(8);
  });

  it("falls back to below, pulled inside the window, when neither side fits", () => {
    const small = { width: 1000, height: 400 };
    const pos = computeMenuPosition({ left: 100, top: 200, bottom: 224 }, menu, small);
    expect(pos.placement).toBe("below");
    expect(pos.top).toBe(400 - 320 - 8);
  });

  it("never returns a negative position even in a tiny window", () => {
    const tiny = { width: 200, height: 200 };
    const pos = computeMenuPosition({ left: 50, top: 50, bottom: 70 }, menu, tiny);
    expect(pos.left).toBeGreaterThanOrEqual(8);
    expect(pos.top).toBeGreaterThanOrEqual(8);
  });
});

describe("computeFloatingPosition", () => {
  const viewport = { width: 1000, height: 700 };
  const size = { width: 300, height: 36 };

  it("앵커 가운데에 맞춰 위에 띄운다", () => {
    const position = computeFloatingPosition({ center: 500, top: 300, bottom: 320 }, size, viewport);
    expect(position).toEqual({ left: 350, top: 300 - 8 - 36, placement: "above" });
  });

  it("왼쪽·오른쪽 끝에서는 화면 안으로 끌어온다", () => {
    expect(computeFloatingPosition({ center: 10, top: 300, bottom: 320 }, size, viewport).left).toBe(8);
    expect(computeFloatingPosition({ center: 995, top: 300, bottom: 320 }, size, viewport).left).toBe(1000 - 300 - 8);
  });

  it("위에 자리가 없으면 아래에 둔다", () => {
    const position = computeFloatingPosition({ center: 500, top: 20, bottom: 40 }, size, viewport);
    expect(position).toEqual({ left: 350, top: 48, placement: "below" });
  });

  it("막대가 실제로 넓으면 그 폭으로 가운데를 맞춘다(고정 폭 어림 없음)", () => {
    const wide = { width: 600, height: 36 };
    expect(computeFloatingPosition({ center: 500, top: 300, bottom: 320 }, wide, viewport).left).toBe(200);
  });

  it("패널이 펼쳐져 키가 커져도 접힌 키로 위/아래를 정해 막대가 튀지 않는다", () => {
    const anchor = { center: 500, top: 300, bottom: 320 };
    const closed = computeFloatingPosition(anchor, { width: 300, height: 36 }, viewport, { anchorHeight: 36 });
    const opened = computeFloatingPosition(anchor, { width: 300, height: 180 }, viewport, { anchorHeight: 36 });
    expect(opened.top).toBe(closed.top);
    expect(opened.placement).toBe("above");
  });

  it("펼친 전체가 화면 아래로 잘리면 그만큼 끌어올린다", () => {
    const position = computeFloatingPosition({ center: 500, top: 20, bottom: 40 }, { width: 300, height: 200 }, { width: 1000, height: 220 }, { anchorHeight: 36 });
    expect(position.top).toBe(12);
    expect(position.top + 200).toBeLessThanOrEqual(220 - 8);
  });
});
