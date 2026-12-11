import { describe, expect, it } from "vitest";

import { displayCells, inputSizeFor } from "./inputWidth";

describe("inputWidth", () => {
  it("영문·숫자는 글자마다 한 칸이다", () => {
    expect(displayCells("abc123")).toBe(6);
  });

  it("한글·한자·전각 기호는 두 칸이다", () => {
    expect(displayCells("가나다")).toBe(6);
    expect(displayCells("漢字")).toBe(4);
    expect(displayCells("ＡＢ")).toBe(4);
  });

  it("영문과 한글이 섞이면 폭을 합친다", () => {
    expect(displayCells("a가b")).toBe(4);
  });

  it("서로게이트 쌍(이모지)을 한 글자로 센다", () => {
    expect(displayCells("😀")).toBe(2);
  });

  it("최소 칸과 여유를 반영한다", () => {
    expect(inputSizeFor("", 12)).toBe(12);
    expect(inputSizeFor("가나다라마바사아자차", 12)).toBe(22);
    expect(inputSizeFor("ab", 4, 0)).toBe(4);
  });
});
