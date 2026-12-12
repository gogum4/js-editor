import { describe, expect, it } from "vitest";

import {
  CALLOUT_META,
  CALLOUT_PRESET_META,
  CALLOUT_TYPES,
  DEFAULT_CALLOUT_ICON,
  calloutMeta,
  calloutTypeFromName,
  isBuiltinCalloutType,
  isCalloutType,
  normalizeCalloutType,
} from "./callout.ts";

describe("callout types", () => {
  it("has the five GitHub-style kinds, each with a label and an icon", () => {
    expect(CALLOUT_TYPES).toEqual(["note", "tip", "important", "warning", "caution"]);
    for (const type of CALLOUT_TYPES) {
      expect(CALLOUT_META[type].label).not.toBe("");
      expect(CALLOUT_META[type].icon).not.toBe("");
    }
  });

  it("accepts any well-formed name, not only the five", () => {
    expect(isCalloutType("warning")).toBe(true);
    expect(isCalloutType("danger")).toBe(true);
    expect(isCalloutType("my-kind_2")).toBe(true);
    expect(isCalloutType("WARNING")).toBe(false);
    expect(isCalloutType("1st")).toBe(false);
    expect(isCalloutType("a b")).toBe(false);
    expect(isCalloutType("x".repeat(33))).toBe(false);
    expect(isCalloutType(undefined)).toBe(false);
  });

  it("knows which names are the built-in five", () => {
    expect(isBuiltinCalloutType("tip")).toBe(true);
    expect(isBuiltinCalloutType("danger")).toBe(false);
  });

  it("normalizes anything unexpected to a valid kind and keeps custom names", () => {
    expect(normalizeCalloutType("tip")).toBe("tip");
    expect(normalizeCalloutType("  CAUTION ")).toBe("caution");
    expect(normalizeCalloutType("danger")).toBe("danger");
    expect(normalizeCalloutType("Rocket")).toBe("rocket");
    expect(normalizeCalloutType("")).toBe("note");
    expect(normalizeCalloutType("not valid!")).toBe("note");
    expect(normalizeCalloutType(null)).toBe("note");
    expect(normalizeCalloutType(42)).toBe("note");
  });
});

describe("calloutTypeFromName", () => {
  it("이름을 그대로 종류로 쓰고 대소문자는 무시한다(별칭으로 합치지 않는다)", () => {
    expect(calloutTypeFromName("NOTE")).toBe("note");
    expect(calloutTypeFromName("Warning")).toBe("warning");
    expect(calloutTypeFromName("info")).toBe("info");
    expect(calloutTypeFromName("hint")).toBe("hint");
    expect(calloutTypeFromName("rocket")).toBe("rocket");
  });

  it("이름으로 쓸 수 없으면 null이다", () => {
    expect(calloutTypeFromName("")).toBeNull();
    expect(calloutTypeFromName("a b")).toBeNull();
    expect(calloutTypeFromName("1st")).toBeNull();
  });
});

describe("calloutMeta", () => {
  it("기본 5종과 Obsidian 이름은 정해진 모양이다", () => {
    expect(calloutMeta("tip")).toEqual(CALLOUT_META.tip);
    expect(calloutMeta("danger")).toEqual(CALLOUT_PRESET_META.danger);
  });

  it("모르는 이름은 이름을 글로, 아이콘은 표에서 찾고 없으면 기본 아이콘이다", () => {
    expect(calloutMeta("rocket")).toEqual({ label: "rocket", icon: DEFAULT_CALLOUT_ICON });
    expect(calloutMeta("rocket", { rocket: "🚀" })).toEqual({ label: "rocket", icon: "🚀" });
  });

  it("아이콘 표는 정해진 아이콘도 덮는다", () => {
    expect(calloutMeta("tip", { tip: "✨" }).icon).toBe("✨");
    expect(calloutMeta("tip", { tip: "✨" }).label).toBe(CALLOUT_META.tip.label);
  });
});

import {
  CALLOUT_COLORS,
  CALLOUT_SVG_ICON_NAMES,
  CALLOUT_SVG_ICONS,
  calloutMetaComment,
  normalizeCalloutColor,
  normalizeCalloutIcon,
  parseCalloutMetaComment,
  resolveCalloutIcon,
} from "./callout.ts";

describe("callout color", () => {
  it("accepts the seven palette keys and ignores case and spaces", () => {
    expect(CALLOUT_COLORS).toHaveLength(7);
    for (const color of CALLOUT_COLORS) expect(normalizeCalloutColor(color)).toBe(color);
    expect(normalizeCalloutColor("  Cyan ")).toBe("cyan");
  });

  it("returns null for anything else", () => {
    for (const value of [undefined, null, 3, "", "teal", "#fff", "red; background:url(x)"]) expect(normalizeCalloutColor(value)).toBeNull();
  });
});

describe("callout icon", () => {
  it("has ten built-in vector icons made only of path data", () => {
    expect(CALLOUT_SVG_ICON_NAMES).toHaveLength(10);
    for (const paths of Object.values(CALLOUT_SVG_ICONS)) {
      expect(paths.length).toBeGreaterThan(0);
      for (const d of paths) expect(d).toMatch(/^[MmLlHhVvCcSsQqTtAaZz0-9eE.,\s-]+$/);
    }
  });

  it("accepts svg:<known name> and a single emoji", () => {
    expect(normalizeCalloutIcon("svg:bolt")).toBe("svg:bolt");
    for (const emoji of ["🚀", "⚠️", "👨‍👩‍👧", "🇰🇷", "1️⃣", "👍🏽"]) expect(normalizeCalloutIcon(emoji), emoji).toBe(emoji);
    expect(normalizeCalloutIcon("  🚀 ")).toBe("🚀");
  });

  it("rejects unknown names, plain text, several emoji and markup", () => {
    for (const value of [undefined, 1, "", "svg:", "svg:nope", "svg:__proto__", "svg:Bolt", "a", "ab", "🚀🚀", "🚀 x", "<b>", "\"🚀\"", "svg:bolt\"onload=1"]) {
      expect(normalizeCalloutIcon(value), String(value)).toBeNull();
    }
  });

  it("resolves to the own icon, or falls back to the kind's icon", () => {
    expect(resolveCalloutIcon("svg:bolt", "note")).toMatchObject({ kind: "svg", name: "bolt" });
    expect(resolveCalloutIcon("🚀", "note")).toEqual({ kind: "text", text: "🚀" });
    // 우선순위: 개별 icon > 소비자 표 > 종류의 내장 SVG(모르는 이름은 info)
    expect(resolveCalloutIcon(null, "tip")).toMatchObject({ kind: "svg", name: "tip" });
    expect(resolveCalloutIcon(null, "danger")).toMatchObject({ kind: "svg", name: "bolt" });
    expect(resolveCalloutIcon(null, "rocket")).toMatchObject({ kind: "svg", name: "info" });
    expect(resolveCalloutIcon("junk", "tip", { tip: "✨" })).toEqual({ kind: "text", text: "✨" });
  });
});

describe("callout meta comment", () => {
  it("writes nothing for defaults and a comment for custom values", () => {
    expect(calloutMetaComment(null, null)).toBeNull();
    expect(calloutMetaComment("teal", "junk")).toBeNull();
    expect(calloutMetaComment("cyan", "🚀")).toBe("<!-- callout: color=cyan icon=🚀 -->");
    expect(calloutMetaComment(null, "svg:star")).toBe("<!-- callout: icon=svg:star -->");
  });

  it("reads it back and ignores unknown keys and bad values", () => {
    expect(parseCalloutMetaComment("<!-- callout: color=cyan icon=🚀 -->")).toEqual({ color: "cyan", icon: "🚀" });
    expect(parseCalloutMetaComment("<!--callout:icon=svg:star future=1-->")).toEqual({ color: null, icon: "svg:star" });
    expect(parseCalloutMetaComment("<!-- callout: color=teal icon=nope -->")).toEqual({ color: null, icon: null });
    expect(parseCalloutMetaComment("<!-- something else -->")).toBeNull();
    expect(parseCalloutMetaComment("text")).toBeNull();
  });
});

describe("callout palette and preset defaults", () => {
  it("has the 7 semantic colors and drops the old names", () => {
    expect([...CALLOUT_COLORS]).toEqual(["blue", "emerald", "purple", "amber", "rose", "cyan", "slate"]);
    for (const old of ["green", "red", "gray"]) expect(normalizeCalloutColor(old), old).toBeNull();
    expect(normalizeCalloutColor(" Rose ")).toBe("rose");
  });

  it("has the 10 documented icon keys", () => {
    expect([...CALLOUT_SVG_ICON_NAMES].sort()).toEqual(["bolt", "bookmark", "caution", "checkCirc", "important", "info", "star", "term", "tip", "warn"]);
  });

  it("gives every built-in kind and Obsidian preset a default color and icon", () => {
    const expected: Record<string, [string, string]> = {
      note: ["blue", "info"], tip: ["emerald", "tip"], important: ["purple", "important"], warning: ["amber", "warn"], caution: ["rose", "caution"],
      info: ["blue", "info"], abstract: ["cyan", "bookmark"], todo: ["blue", "checkCirc"], success: ["emerald", "checkCirc"], question: ["purple", "info"],
      failure: ["rose", "caution"], danger: ["rose", "bolt"], bug: ["rose", "warn"], example: ["purple", "term"], quote: ["slate", "bookmark"],
    };
    for (const [type, [color, svg]] of Object.entries(expected)) expect(calloutMeta(type), type).toMatchObject({ color, svg });
    expect(calloutMeta("rocket").color).toBeUndefined();
  });
});
