import { describe, expect, it } from "vitest";

import { shortcutLabel, withShortcut } from "./shortcut";

describe("shortcutLabel", () => {
  it("Windows·Linux는 Ctrl+Shift+B 꼴이다", () => {
    expect(shortcutLabel("Mod-b", false)).toBe("Ctrl+B");
    expect(shortcutLabel("Mod-Shift-b", false)).toBe("Ctrl+Shift+B");
    expect(shortcutLabel("Mod-Alt-ArrowUp", false)).toBe("Ctrl+Alt+↑");
  });

  it("macOS는 ⌘⇧B 꼴이다", () => {
    expect(shortcutLabel("Mod-b", true)).toBe("⌘B");
    expect(shortcutLabel("Mod-Shift-z", true)).toBe("⌘⇧Z");
  });

  it("withShortcut은 이름 뒤에 괄호로 붙이고 단축키가 없으면 이름만 돌려준다", () => {
    expect(withShortcut("굵게", "Mod-b", false)).toBe("굵게 (Ctrl+B)");
    expect(withShortcut("링크", undefined)).toBe("링크");
  });
});
