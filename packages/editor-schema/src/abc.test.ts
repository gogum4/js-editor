import { describe, expect, it } from "vitest";

import { isAbcLanguage, midiToFrequency, normalizeAbcTracks } from "./abc";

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
