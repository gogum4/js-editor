/**
 * 콜아웃 종류. 이름은 `> [!이름]`의 이름(Obsidian과 같다)이라 **아무 이름이나** 쓸 수 있다.
 * 기본 5종은 GitHub 알림(`> [!NOTE]` …)과 같아서 Markdown으로 내보낼 때 대문자로 대응하고, 그 밖의 이름은 소문자 그대로 내보낸다.
 * 모양(아이콘·글)은 `calloutMeta`가 정한다 — 기본 5종과 Obsidian 이름은 정해진 아이콘이 있고, 모르는 이름은 소비자가 준 아이콘 표나 기본 아이콘을 쓴다.
 */
export const CALLOUT_TYPES = ["note", "tip", "important", "warning", "caution"] as const;

/** 콜아웃 종류 이름. 위 5종 말고도 `NAME` 꼴이면 모두 올바르다. */
export type CalloutType = string;

export const DEFAULT_CALLOUT_TYPE = "note";

/** 종류 이름: 소문자로 시작하는 소문자·숫자·`_`·`-`, 32자까지. */
const NAME = /^[a-z][a-z0-9_-]{0,31}$/;

/** 제목 최대 길이(글자 수). */
export const CALLOUT_TITLE_MAX = 200;

/** 접기 표식: `+`는 접을 수 있고 펼친 채로 시작, `-`는 접힌 채로 시작(Obsidian의 `> [!note]-`). 없으면(null) 접지 않는다. */
export type CalloutFold = "+" | "-";

/** 저장된 제목을 한 줄 글로 정리한다(줄바꿈은 공백, 앞뒤 공백 제거, `CALLOUT_TITLE_MAX`자까지). 비었거나 글자가 아니면 null — 이때는 종류의 기본 제목을 쓴다. */
export function normalizeCalloutTitle(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.replace(/\s*[\r\n]+\s*/g, " ").trim().slice(0, CALLOUT_TITLE_MAX).trim();
  return text === "" ? null : text;
}

export function normalizeCalloutFold(value: unknown): CalloutFold | null {
  return value === "+" || value === "-" ? value : null;
}

export interface CalloutMeta {
  label: string;
  icon: string;
}

export const CALLOUT_META: Readonly<Record<(typeof CALLOUT_TYPES)[number], CalloutMeta>> = {
  note: { label: "정보", icon: "ℹ️" },
  tip: { label: "팁", icon: "💡" },
  important: { label: "중요", icon: "❗" },
  warning: { label: "경고", icon: "⚠️" },
  caution: { label: "주의", icon: "🚫" },
};

/** 기본 5종 밖에서, Obsidian이 기본으로 주는 이름들. 이름을 그대로 보존하고 모양만 정한다. */
export const CALLOUT_PRESET_META: Readonly<Record<string, CalloutMeta>> = {
  info: { label: "정보", icon: "ℹ️" },
  abstract: { label: "요약", icon: "📋" },
  todo: { label: "할 일", icon: "☑️" },
  success: { label: "성공", icon: "✅" },
  question: { label: "질문", icon: "❓" },
  failure: { label: "실패", icon: "❌" },
  danger: { label: "위험", icon: "⚡" },
  bug: { label: "버그", icon: "🐛" },
  example: { label: "예시", icon: "📑" },
  quote: { label: "인용", icon: "💬" },
};

/** 아이콘을 모르는 이름이 쓰는 기본 아이콘. */
export const DEFAULT_CALLOUT_ICON = "📝";

/** 소비자가 정하는 종류별 아이콘 표(이모지나 짧은 글). 기본 종류의 아이콘도 이 표로 바꿀 수 있다. */
export type CalloutIcons = Readonly<Record<string, string>>;

export function isCalloutType(value: unknown): value is CalloutType {
  return typeof value === "string" && NAME.test(value);
}

/** 기본 5종인가(Markdown으로 내보낼 때 GitHub 알림 이름으로 쓰는 종류). */
export function isBuiltinCalloutType(value: unknown): value is (typeof CALLOUT_TYPES)[number] {
  return typeof value === "string" && (CALLOUT_TYPES as readonly string[]).includes(value);
}

/** 저장된 값이나 HTML 속성이 이상해도 항상 유효한 종류로 돌려준다 (대소문자·앞뒤 공백은 무시). */
export function normalizeCalloutType(value: unknown): CalloutType {
  const lowered = typeof value === "string" ? value.trim().toLowerCase() : "";
  return isCalloutType(lowered) ? lowered : DEFAULT_CALLOUT_TYPE;
}

/** 콜아웃 이름(`NOTE`, `info`, `Warning`, `rocket` …)을 종류로(대소문자는 무시). 이름으로 쓸 수 없는 글자면 null. */
export function calloutTypeFromName(name: string): CalloutType | null {
  const lowered = name.trim().toLowerCase();
  return isCalloutType(lowered) ? lowered : null;
}

/** 종류의 모양. 기본 5종·Obsidian 이름은 정해진 값이고, 모르는 이름은 이름을 글로, 아이콘은 `icons`에서 찾고 없으면 기본 아이콘. `icons`는 정해진 아이콘도 덮는다. */
export function calloutMeta(type: CalloutType, icons?: CalloutIcons): CalloutMeta {
  const known = isBuiltinCalloutType(type) ? CALLOUT_META[type] : CALLOUT_PRESET_META[type];
  const icon = icons?.[type] ?? known?.icon ?? DEFAULT_CALLOUT_ICON;
  return { label: known?.label ?? type, icon };
}

/**
 * 개별 콜아웃의 테마 색(선택 속성 `color`). 기본 5종의 색(파랑·초록·보라·호박·빨강)에 청록·회색을 더한 7종이다.
 * 없으면(null) 종류가 정한 색을 쓴다.
 */
export const CALLOUT_COLORS = ["blue", "green", "purple", "amber", "red", "cyan", "gray"] as const;
export type CalloutColor = (typeof CALLOUT_COLORS)[number];

/** 저장된 값이나 HTML 속성이 이상하면 null(= 종류의 기본 색). 대소문자·앞뒤 공백은 무시한다. */
export function normalizeCalloutColor(value: unknown): CalloutColor | null {
  const lowered = typeof value === "string" ? value.trim().toLowerCase() : "";
  return (CALLOUT_COLORS as readonly string[]).includes(lowered) ? (lowered as CalloutColor) : null;
}

/**
 * 콜아웃에 고를 수 있는 내장 벡터 아이콘(24×24, 선 아이콘). 값은 `<path d>` 목록이라 React 화면·정적 렌더러·HTML 정화가 같은 데이터를 쓴다.
 * 선택 속성 `icon`에는 `svg:<이름>`으로 적는다.
 */
export const CALLOUT_SVG_ICONS = {
  info: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z", "M12 16v-4", "M12 8h.01"],
  lightbulb: ["M9 18h6", "M10 22h4", "M12 2a7 7 0 0 0-4 12.7c.7.6 1 1.3 1 2.3h6c0-1 .3-1.7 1-2.3A7 7 0 0 0 12 2z"],
  alert: ["M10.3 3.9 1.8 18a2 2 0 0 0 1.7 3h17a2 2 0 0 0 1.7-3L13.7 3.9a2 2 0 0 0-3.4 0z", "M12 9v4", "M12 17h.01"],
  ban: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z", "M4.9 4.9l14.2 14.2"],
  check: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z", "M8 12l3 3 5-6"],
  help: ["M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z", "M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3", "M12 17h.01"],
  bug: ["M12 20a6 6 0 0 0 6-6v-3a6 6 0 0 0-12 0v3a6 6 0 0 0 6 6z", "M12 20v-9", "M6.5 8.5 4 7", "M17.5 8.5 20 7", "M6 14H3", "M18 14h3", "M6.5 19 4 21", "M17.5 19l2.5 2"],
  rocket: [
    "M4.5 16.5c-1.5 1.3-2 5-2 5s3.7-.5 5-2c.7-.8.7-2.1-.1-2.9a2.2 2.2 0 0 0-2.9-.1z",
    "M12 15l-3-3a22 22 0 0 1 2-3.9A12.9 12.9 0 0 1 22 2c0 2.7-.8 7.5-6 11a22 22 0 0 1-4 2z",
    "M9 12H4s.6-3 2-4c1.6-1.1 5 0 5 0",
    "M12 15v5s3-.6 4-2c1.1-1.6 0-5 0-5",
  ],
  star: ["M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z"],
  bookmark: ["M19 21l-7-5-7 5V5a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2z"],
} as const satisfies Record<string, readonly string[]>;

export type CalloutSvgIcon = keyof typeof CALLOUT_SVG_ICONS;
export const CALLOUT_SVG_ICON_NAMES = Object.keys(CALLOUT_SVG_ICONS) as CalloutSvgIcon[];

const SVG_PREFIX = "svg:";

/** 이모지 한 개(키 캡·국기·ZWJ 조합 포함)인가. 글자 하나(`a`)나 여러 글자는 아니다. */
function isSingleEmoji(text: string): boolean {
  if (text === "" || text.length > 32) return false;
  if (!/\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u.test(text)) return false;
  // 이모지 한 개를 이루는 코드 조합만 허용한다: 그림 문자·이모지 수식자·변형 선택자·ZWJ·태그·키 캡·국기.
  const unit = "(?:\\p{Extended_Pictographic}|\\p{Regional_Indicator}{2}|[#*0-9]\\ufe0f?\\u20e3)(?:\\ufe0f|\\p{Emoji_Modifier})?";
  const emoji = new RegExp(`^${unit}(?:\\u200d${unit})*[\\u{e0020}-\\u{e007f}]*$`, "u");
  return emoji.test(text);
}

/**
 * 저장된 `icon` 값을 정리한다: 내장 아이콘 `svg:<이름>`(이름이 표에 있어야 한다) 또는 이모지 한 개. 그 밖이면 null(= 종류의 기본 아이콘).
 * HTML 속성에 그대로 실리므로 이 두 모양만 통과시킨다.
 */
export function normalizeCalloutIcon(value: unknown): string | null {
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (text.startsWith(SVG_PREFIX)) {
    const name = text.slice(SVG_PREFIX.length);
    return Object.prototype.hasOwnProperty.call(CALLOUT_SVG_ICONS, name) ? text : null;
  }
  return isSingleEmoji(text) ? text : null;
}

/** 콜아웃이 그릴 아이콘: 내장 벡터(`svg`)나 글자(`text`, 이모지·정해진 아이콘). `icon`이 없으면 종류의 아이콘. */
export type ResolvedCalloutIcon = { kind: "svg"; name: CalloutSvgIcon; paths: readonly string[] } | { kind: "text"; text: string };

export function resolveCalloutIcon(icon: unknown, type: CalloutType, icons?: CalloutIcons): ResolvedCalloutIcon {
  const own = normalizeCalloutIcon(icon);
  if (own !== null) {
    if (own.startsWith(SVG_PREFIX)) {
      const name = own.slice(SVG_PREFIX.length) as CalloutSvgIcon;
      return { kind: "svg", name, paths: CALLOUT_SVG_ICONS[name] };
    }
    return { kind: "text", text: own };
  }
  return { kind: "text", text: calloutMeta(type, icons).icon };
}

/** `> <!-- callout: color=cyan icon=🚀 -->` 한 줄에 쓰는 메타 이름. */
export const CALLOUT_META_KEYWORD = "callout";

/** 색·아이콘이 모두 없으면 null. 있으면 Markdown 주석 한 줄(`<!-- callout: color=cyan icon=🚀 -->`). */
export function calloutMetaComment(color: unknown, icon: unknown): string | null {
  const parts: string[] = [];
  const c = normalizeCalloutColor(color);
  const i = normalizeCalloutIcon(icon);
  if (c !== null) parts.push(`color=${c}`);
  if (i !== null) parts.push(`icon=${i}`);
  return parts.length === 0 ? null : `<!-- ${CALLOUT_META_KEYWORD}: ${parts.join(" ")} -->`;
}

/** 위 주석 한 줄을 읽는다. 콜아웃 메타 주석이 아니면 null, 모르는 키·이상한 값은 무시한다. */
export function parseCalloutMetaComment(line: string): { color: CalloutColor | null; icon: string | null } | null {
  const match = /^<!--\s*callout:\s*([^]*?)\s*-->$/.exec(line.trim());
  if (!match) return null;
  let color: CalloutColor | null = null;
  let icon: string | null = null;
  for (const part of match[1]!.split(/\s+/)) {
    const eq = part.indexOf("=");
    if (eq < 0) continue;
    const key = part.slice(0, eq);
    const value = part.slice(eq + 1);
    if (key === "color") color = normalizeCalloutColor(value);
    else if (key === "icon") icon = normalizeCalloutIcon(value);
  }
  return { color, icon };
}
