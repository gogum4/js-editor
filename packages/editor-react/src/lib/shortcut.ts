/** 단추 이름에 붙일 플랫폼별 단축키 표기. `Mod`는 macOS에서 ⌘, 그 밖에서 Ctrl이다. */

/** macOS·iOS 계열인가(서버에서 렌더하면 false). */
export function isApplePlatform(): boolean {
  if (typeof navigator === "undefined") return false;
  const platform = (navigator as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ?? navigator.platform ?? "";
  return /mac|iphone|ipad|ipod/i.test(platform);
}

const KEY_NAMES: Readonly<Record<string, string>> = { arrowup: "↑", arrowdown: "↓", arrowleft: "←", arrowright: "→", enter: "Enter", escape: "Esc" };

/**
 * `Mod-Shift-b` 꼴의 키 묶음을 사람이 읽는 글로 바꾼다. macOS: `⌘⇧B`, 그 밖: `Ctrl+Shift+B`.
 * 키 이름은 TipTap 단축키 표기를 따른다(`Mod`·`Shift`·`Alt`·`Ctrl`).
 */
export function shortcutLabel(keys: string, apple: boolean = isApplePlatform()): string {
  const parts = keys.split("-").filter(Boolean);
  const out: string[] = [];
  for (const part of parts) {
    const lower = part.toLowerCase();
    if (lower === "mod") out.push(apple ? "⌘" : "Ctrl");
    else if (lower === "shift") out.push(apple ? "⇧" : "Shift");
    else if (lower === "alt") out.push(apple ? "⌥" : "Alt");
    else if (lower === "ctrl") out.push(apple ? "⌃" : "Ctrl");
    else out.push(KEY_NAMES[lower] ?? (part.length === 1 ? part.toUpperCase() : part));
  }
  return apple ? out.join("") : out.join("+");
}

/** 단추의 `title`: 이름 뒤에 단축키를 괄호로 붙인다. 단축키가 없으면 이름만. */
export function withShortcut(label: string, keys?: string, apple?: boolean): string {
  return keys ? `${label} (${shortcutLabel(keys, apple)})` : label;
}

/** 서식 막대 단추의 단축키(TipTap 기본). 확장이 이 키를 쓰지 않는 소비자에서는 안내가 어긋날 수 있어 기본값이 있는 것만 적는다. */
export const SHORTCUTS: Readonly<Record<string, string>> = {
  undo: "Mod-z",
  redo: "Mod-Shift-z",
  bold: "Mod-b",
  italic: "Mod-i",
  underline: "Mod-u",
  strike: "Mod-Shift-s",
  code: "Mod-e",
  bulletList: "Mod-Shift-8",
  orderedList: "Mod-Shift-7",
  taskList: "Mod-Shift-9",
  blockquote: "Mod-Shift-b",
  alignLeft: "Mod-Shift-l",
  alignCenter: "Mod-Shift-e",
  alignRight: "Mod-Shift-r",
};
