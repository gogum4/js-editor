import { describe, expect, it } from "vitest";

import { abcCompletion } from "./abcWords";
import { completionLanguage } from "./keywordStore";

const words = (text: string, offset = text.length, manual = false) =>
  abcCompletion(text, offset, { manual })?.items.map((item) => item.word) ?? [];

describe("completionLanguage (abc)", () => {
  it("abc 언어를 전용 자동완성 대상으로 알아본다", () => {
    expect(completionLanguage("abc")).toEqual({ kind: "abc" });
    expect(completionLanguage(" ABC ")).toEqual({ kind: "abc" });
  });
});

describe("abcCompletion", () => {
  it("일반 음표 입력 중에는 자동으로 뜨지 않는다", () => {
    expect(abcCompletion("K:C\nCDEF", "K:C\nCDEF".length)).toBeNull();
    expect(abcCompletion("K:C\n[CEG]", "K:C\n[CEG]".length)).toBeNull();
    // `K:C` 직후 Enter가 방해받지 않도록 한 글자 조표는 자동으로 열지 않는다.
    expect(abcCompletion("K:C", 3)).toBeNull();
    expect(abcCompletion("V:1", 3)).toBeNull();
  });

  it("%% 지시어를 자동완성한다 (대보표·4성부·MIDI)", () => {
    expect(words("%%sc")).toEqual(["%%score {1 | 2}", "%%score (1 2) | (3 4)", "%%score (1 2)", "%%scale 1.0"]);
    expect(words("%%MI")).toContain("%%MIDI program 0");
  });

  it("따옴표 안의 코드 심볼과 자리바꿈 슬래시 코드를 제안한다", () => {
    // 자동 닫힌 `""` 사이에서도 동작한다.
    const text = 'K:C\n"C"';
    const match = abcCompletion(text, text.length - 1);
    expect(match?.prefix).toBe("C");
    expect(match?.items.map((i) => i.word)).toEqual(expect.arrayContaining(["Cm", "C7", "Cmaj7", "Cm7", "Cm7b5", "Cdim7"]));

    // 화성학 자리바꿈: Dm7/ → 1·2·3전위 베이스(F, A, C)가 맨 앞에 온다.
    const inv = 'K:C\n"Dm7/"';
    const invMatch = abcCompletion(inv, inv.length - 1);
    expect(invMatch?.items.slice(0, 3).map((i) => i.word)).toEqual(["Dm7/F", "Dm7/A", "Dm7/C"]);

    // 이미 완성한 코드와 정확히 같아지면(뒤에 더 긴 후보가 없으면) 닫힌다.
    expect(abcCompletion('"Cm7b5"', 6)).toBeNull();
  });

  it("! 주법·셈여림 기호를 제안하고 이미 있는 닫는 !를 겹치지 않게 교체한다", () => {
    expect(words("K:C\n!fer")).toEqual(["!fermata!"]);
    expect(words("K:C\n!cr")).toEqual(["!crescendo(!", "!crescendo)!"]);

    const text = "K:C\n!fer!C";
    const match = abcCompletion(text, 8);
    expect(match?.start).toBe(4);
    expect(match?.end).toBe(9); // 뒤의 `!`까지 포함해 교체한다.
  });

  it("헤더 값(K: 모드, M: 박자, L: 음가, Q: 템포, V: 음자리표)을 제안한다", () => {
    expect(words("K:Dd")).toEqual(["Ddor"]);
    expect(words("K:Gmi")).toEqual(["Gmin", "Gmix"]);
    expect(words("K:C cl")).toContain("clef=treble");
    expect(words("K:C cl")).toContain("clef=bass");
    expect(words("M:4")).toEqual(["4/4"]);
    expect(words("M:4/4")).toEqual([]); // 다 치면 닫혀 Enter가 줄바꿈된다.
    expect(words("L:1/")).toEqual(["1/4", "1/8", "1/16", "1/2", "1/1"]);
    expect(words("Q:1/4=")).toContain("1/4=96");
    expect(words("V:1 cl")).toContain("clef=bass");
    expect(words("K:C\nC D [K:Fl")).toEqual(["Flyd", "Floc"]);
  });

  it("수동 호출(Ctrl+Space)은 빈 줄·빈 헤더·빈 따옴표·본문 어디서나 후보를 연다", () => {
    expect(words("", 0, true)).toContain("X:1");
    expect(words("", 0, true)).toContain("%%score {1 | 2}");
    expect(words("K:", 2, true)).toContain("C");
    expect(words("K:C", 3, true)).toContain("Cdor");
    expect(words("M:", 2, true)).toContain("4/4");
    expect(words('""', 1, true)).toContain("Cmaj7");
    expect(words("K:C\nC D ", 8, true)).toContain("!fermata!");
  });
});
