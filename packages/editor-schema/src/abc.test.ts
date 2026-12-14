import { describe, expect, it } from "vitest";

import {
  appendAbcToken,
  detectAbcKey,
  formatAbcNotes,
  isAbcLanguage,
  isFlatAbcKey,
  midiToAbcPitch,
  midiToFrequency,
  normalizeAbcTracks,
  removeLastAbcToken,
} from "./abc";

describe("isAbcLanguage", () => {
  it("대소문자와 앞뒤 공백을 무시하고 abc를 알아본다", () => {
    expect(isAbcLanguage("abc")).toBe(true);
    expect(isAbcLanguage("  ABC ")).toBe(true);
    expect(isAbcLanguage("Abc")).toBe(true);
    expect(isAbcLanguage("mermaid")).toBe(false);
    expect(isAbcLanguage("plot")).toBe(false);
    expect(isAbcLanguage("")).toBe(false);
    expect(isAbcLanguage(null)).toBe(false);
    expect(isAbcLanguage(undefined)).toBe(false);
  });
});

describe("midiToFrequency", () => {
  it("표준 평균율 진동수로 바꾼다 (A4=440Hz, C4≈261.63Hz)", () => {
    expect(midiToFrequency(69)).toBeCloseTo(440, 4);
    expect(midiToFrequency(81)).toBeCloseTo(880, 4);
    expect(midiToFrequency(57)).toBeCloseTo(220, 4);
    expect(midiToFrequency(60)).toBeCloseTo(261.6256, 3);
    expect(midiToFrequency(69, 100)).toBeCloseTo(midiToFrequency(70), 4);
  });
});

describe("normalizeAbcTracks", () => {
  it("온음표 단위 트랙을 시작 시각 순의 초 단위 음표로 바꾼다", () => {
    // 4/4, Q:1/4=120 → 온음표 1개 = 2초
    const result = normalizeAbcTracks(
      [
        [
          { cmd: "program" },
          { cmd: "note", pitch: 67, start: 0, duration: 0.25, volume: 100 },
          { cmd: "note", pitch: 60, start: 0, duration: 0.25, volume: 100 },
          { cmd: "note", pitch: 64, start: 0.5, duration: 0.25, gap: 0.05, volume: 64 },
        ],
      ],
      2,
      1,
    );

    expect(result.duration).toBeCloseTo(2, 5);
    expect(result.notes).toHaveLength(3);
    // 같은 시각의 화음은 낮은 음부터 정렬된다.
    expect(result.notes[0]).toMatchObject({ pitch: 60, start: 0, duration: 0.5 });
    expect(result.notes[1]).toMatchObject({ pitch: 67, start: 0, duration: 0.5 });
    expect(result.notes[2]!.start).toBeCloseTo(1, 5);
    expect(result.notes[2]!.duration).toBeCloseTo(0.4, 5);
  });

  it("잘못된 속도나 빈 트랙은 안전하게 빈 결과를 돌려준다", () => {
    expect(normalizeAbcTracks([], 2)).toEqual({ notes: [], duration: 0 });
    expect(normalizeAbcTracks([[{ cmd: "note", pitch: 60, start: 0, duration: 0.25 }]], 0)).toEqual({ notes: [], duration: 0 });
  });
});

describe("MIDI → ABC 음표 변환과 조표 인식", () => {
  it("C장조에서 옥타브와 ♯/♭ 표기를 정확히 만든다", () => {
    expect(midiToAbcPitch(48)).toBe("C,");
    expect(midiToAbcPitch(60)).toBe("C");
    expect(midiToAbcPitch(61)).toBe("^C");
    expect(midiToAbcPitch(61, { preferFlats: true })).toBe("_D");
    expect(midiToAbcPitch(72)).toBe("c");
    expect(midiToAbcPitch(84)).toBe("c'");
  });

  it("조표가 걸린 음은 임시표를 생략하고 제자리 흰 건반에는 =를 붙인다", () => {
    // K:G (F♯)
    expect(midiToAbcPitch(66, { key: "G" })).toBe("F");
    expect(midiToAbcPitch(65, { key: "G" })).toBe("=F");
    // K:F (B♭)
    expect(isFlatAbcKey("F")).toBe(true);
    expect(midiToAbcPitch(70, { key: "F" })).toBe("B");
    expect(midiToAbcPitch(71, { key: "F" })).toBe("=B");
    // K:Dm (B♭)
    expect(midiToAbcPitch(70, { key: "Dm" })).toBe("B");
  });

  it("소스에서 마지막 조표(줄 헤더 또는 인라인)를 찾는다", () => {
    expect(detectAbcKey("X:1\nK:G\nC D [K:Bb] E F")).toBe("Bb");
    expect(detectAbcKey("X:1\nK:Dm\nD E F")).toBe("Dm");
    expect(detectAbcKey("C D E")).toBeNull();
  });

  it("단음과 화음을 정렬·중복 제거해 ABC 토큰으로 만든다", () => {
    expect(formatAbcNotes([60], "2")).toBe("C2");
    expect(formatAbcNotes([67, 60, 64, 60], "2")).toBe("[CEG]2");
    expect(formatAbcNotes([62, 65, 69, 72], "", { key: "C" })).toBe("[DFAc]");
  });
});

describe("appendAbcToken / removeLastAbcToken", () => {
  it("빈 소스에는 기본 헤더와 함께 첫 음표를 넣고, 끝세로줄 |] 앞에 이어 붙인다", () => {
    expect(appendAbcToken("", "[CEG]")).toBe("X:1\nM:4/4\nL:1/4\nK:C\n[CEG]");
    expect(appendAbcToken("K:C\nC D |]", "E")).toBe("K:C\nC D E |]");
    expect(appendAbcToken("K:C\nC D", "|")).toBe("K:C\nC D |");
  });

  it("마지막 본문 토큰만 지우고 헤더 줄은 보호한다", () => {
    expect(removeLastAbcToken("K:C\nC D [CEG] |]")).toBe("K:C\nC D |]");
    expect(removeLastAbcToken("K:C\nC D")).toBe("K:C\nC");
    expect(removeLastAbcToken("K:C\n")).toBe("K:C\n");
  });
});
