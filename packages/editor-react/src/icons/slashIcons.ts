import { shortcutLabel } from "../lib/shortcut";
import type { IconName } from "./Icon";

const ICONS: Readonly<Record<string, IconName>> = {
  paragraph: "paragraph",
  heading1: "heading1",
  heading2: "heading2",
  heading3: "heading3",
  heading4: "heading",
  heading5: "heading",
  heading6: "heading",
  bulletList: "bulletList",
  orderedList: "orderedList",
  taskList: "taskList",
  blockquote: "quote",
  codeBlock: "codeBlock",
  table: "table",
  toggle: "toggle",
  horizontalRule: "horizontalRule",
  alignLeft: "alignLeft",
  alignCenter: "alignCenter",
  alignRight: "alignRight",
  alignJustify: "alignJustify",
  image: "image",
  embed: "embed",
  mathBlock: "math",
  mathInline: "math",
  footnote: "footnote",
  toc: "toc",
  definitionList: "definition",
  comment: "comment",
  citation: "citation",
  kbd: "kbd",
  bibliography: "bibliography",
  highlight: "highlight",
  superscript: "superscript",
  subscript: "subscript",
  insert: "insert",
  "color-reset": "color",
};

/** 슬래시 항목 id에 맞는 아이콘. 콜아웃·색상 항목은 묶음으로, 모르는 항목(소비자가 더한 것)은 `plus`. */
export function slashIcon(id: string): IconName {
  if (ICONS[id]) return ICONS[id]!;
  if (id.startsWith("callout-")) return "callout";
  if (id.startsWith("color-") || id.startsWith("bg-")) return "color";
  return "plus";
}

const MARKDOWN: Readonly<Record<string, string>> = {
  heading1: "#",
  heading2: "##",
  heading3: "###",
  heading4: "####",
  heading5: "#####",
  heading6: "######",
  bulletList: "-",
  orderedList: "1.",
  taskList: "[ ]",
  blockquote: ">",
  codeBlock: "```",
  horizontalRule: "---",
  mathBlock: "$$",
  mathInline: "$",
  footnote: "[^1]",
  "callout-note": "[!NOTE]",
  "callout-tip": "[!TIP]",
  "callout-important": "[!IMPORTANT]",
  "callout-warning": "[!WARNING]",
  "callout-caution": "[!CAUTION]",
  highlight: "==",
  insert: "++",
  superscript: "^",
  subscript: "~",
  comment: "%%",
};

const SHORTCUT_KEYS: Readonly<Record<string, string>> = {
  alignLeft: "Mod-Shift-l",
  alignCenter: "Mod-Shift-e",
  alignRight: "Mod-Shift-r",
  alignJustify: "Mod-Shift-j",
};

/** 메뉴 오른쪽에 작게 붙는 Markdown 문법 또는 단축키(둘 다 없으면 null). */
export function slashHint(id: string): string | null {
  const keys = SHORTCUT_KEYS[id];
  if (keys) return shortcutLabel(keys);
  return MARKDOWN[id] ?? null;
}
