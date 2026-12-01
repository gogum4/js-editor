/**
 * SVG 이미지를 테마에 맞춰 **보일 때만** 고친다. 저장된 바이트는 그대로 둔다 — 이미지는 내용 해시로 가리키므로(동기화·중복 제거) 바꿀 수 없다.
 *
 * `<img>` 안의 SVG는 바깥 문서의 CSS 변수·다크 모드가 닿지 않는 별도 문서다. 그래서 테마 값을 SVG 글에 직접 써 넣은 사본을 만든다.
 * - 색: 바탕이 어두운 테마면 흰 바탕에 검은 선을 전제로 그린 색을 뒤집는다. 무채색은 테마의 글자색↔바탕색 사이로,
 *   유채색은 색조·채도를 지키고 밝기만 뒤집되 "잉크"(선·글자)였던 색은 어두운 바탕에서도 읽히도록 밝기 하한을 둔다(OKLab).
 *   SVG가 스스로 다크 모드(`prefers-color-scheme`)를 다루면 색은 건드리지 않는다.
 *   반대로 바탕이 **밝은** 테마에서는 어두운 바탕에 맞춰 그린 SVG(글자가 거의 흰색이고 스스로 칠한 바탕이 없는 것)만 알아내
 *   같은 방식으로(밝기만 뒤집고 색조·채도는 지킨다) 밝은 바탕에 맞춘다. 알아내지 못한 SVG는 건드리지 않는다.
 * - 글꼴: 고정폭 글꼴은 `monoFont`로, 나머지는 `font`로 바꾼다(없으면 원본). `<img>` 안의 SVG는 외부 글꼴을 읽지 못하므로
 *   이 컴퓨터에 설치된 글꼴만 쓸 수 있다.
 *
 * 테마 값은 소비자가 CSS 변수로 정한다(`svgThemeFromStyle`): `--md-svg-fg`·`--md-svg-bg`(색), `--md-svg-font`·`--md-svg-font-mono`(글꼴),
 * `--md-svg-recolor: off`(색 바꾸기 끔). 기본값은 `@gogum4/editor-react`의 `editor.css`가 `.md-editor`에 둔다.
 */

/** 보일 때 SVG에 써 넣을 테마. 비어 있으면(색도 글꼴도 없으면) 원본 그대로 보인다. */
export interface SvgDisplayTheme {
  /**
   * 색을 바꿀 때 쓰는 테마의 글자색·바탕색(`#rrggbb`). 없으면 색은 그대로.
   * `to`가 없거나 `"dark"`면 어두운 바탕이라서 **흰 바탕용으로 그린 SVG**의 색을 뒤집는다.
   * `"light"`면 밝은 바탕이라서 **어두운 바탕용으로 그린 SVG**(흰 글자·투명 바탕)만 알아내 뒤집는다 — 그렇지 않은 SVG는 그대로다.
   */
  recolor?: { fg: string; bg: string; to?: "dark" | "light" };
  /** 고정폭이 아닌 글자의 글꼴(CSS `font-family` 값). */
  font?: string;
  /** 고정폭 글자의 글꼴. */
  monoFont?: string;
}

interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

interface Lab {
  L: number;
  a: number;
  b: number;
}

// ─── 색 읽기 ───────────────────────────────────────────────

/** CSS 이름 색(소문자 → 16진수). */
const NAMED_COLORS: Record<string, string> = Object.fromEntries(
  (
    "aliceblue:f0f8ff antiquewhite:faebd7 aqua:00ffff aquamarine:7fffd4 azure:f0ffff beige:f5f5dc bisque:ffe4c4 black:000000 " +
    "blanchedalmond:ffebcd blue:0000ff blueviolet:8a2be2 brown:a52a2a burlywood:deb887 cadetblue:5f9ea0 chartreuse:7fff00 " +
    "chocolate:d2691e coral:ff7f50 cornflowerblue:6495ed cornsilk:fff8dc crimson:dc143c cyan:00ffff darkblue:00008b " +
    "darkcyan:008b8b darkgoldenrod:b8860b darkgray:a9a9a9 darkgreen:006400 darkgrey:a9a9a9 darkkhaki:bdb76b darkmagenta:8b008b " +
    "darkolivegreen:556b2f darkorange:ff8c00 darkorchid:9932cc darkred:8b0000 darksalmon:e9967a darkseagreen:8fbc8f " +
    "darkslateblue:483d8b darkslategray:2f4f4f darkslategrey:2f4f4f darkturquoise:00ced1 darkviolet:9400d3 deeppink:ff1493 " +
    "deepskyblue:00bfff dimgray:696969 dimgrey:696969 dodgerblue:1e90ff firebrick:b22222 floralwhite:fffaf0 forestgreen:228b22 " +
    "fuchsia:ff00ff gainsboro:dcdcdc ghostwhite:f8f8ff gold:ffd700 goldenrod:daa520 gray:808080 green:008000 greenyellow:adff2f " +
    "grey:808080 honeydew:f0fff0 hotpink:ff69b4 indianred:cd5c5c indigo:4b0082 ivory:fffff0 khaki:f0e68c lavender:e6e6fa " +
    "lavenderblush:fff0f5 lawngreen:7cfc00 lemonchiffon:fffacd lightblue:add8e6 lightcoral:f08080 lightcyan:e0ffff " +
    "lightgoldenrodyellow:fafad2 lightgray:d3d3d3 lightgreen:90ee90 lightgrey:d3d3d3 lightpink:ffb6c1 lightsalmon:ffa07a " +
    "lightseagreen:20b2aa lightskyblue:87cefa lightslategray:778899 lightslategrey:778899 lightsteelblue:b0c4de lightyellow:ffffe0 " +
    "lime:00ff00 limegreen:32cd32 linen:faf0e6 magenta:ff00ff maroon:800000 mediumaquamarine:66cdaa mediumblue:0000cd " +
    "mediumorchid:ba55d3 mediumpurple:9370db mediumseagreen:3cb371 mediumslateblue:7b68ee mediumspringgreen:00fa9a " +
    "mediumturquoise:48d1cc mediumvioletred:c71585 midnightblue:191970 mintcream:f5fffa mistyrose:ffe4e1 moccasin:ffe4b5 " +
    "navajowhite:ffdead navy:000080 oldlace:fdf5e6 olive:808000 olivedrab:6b8e23 orange:ffa500 orangered:ff4500 orchid:da70d6 " +
    "palegoldenrod:eee8aa palegreen:98fb98 paleturquoise:afeeee palevioletred:db7093 papayawhip:ffefd5 peachpuff:ffdab9 " +
    "peru:cd853f pink:ffc0cb plum:dda0dd powderblue:b0e0e6 purple:800080 rebeccapurple:663399 red:ff0000 rosybrown:bc8f8f " +
    "royalblue:4169e1 saddlebrown:8b4513 salmon:fa8072 sandybrown:f4a460 seagreen:2e8b57 seashell:fff5ee sienna:a0522d " +
    "silver:c0c0c0 skyblue:87ceeb slateblue:6a5acd slategray:708090 slategrey:708090 snow:fffafa springgreen:00ff7f " +
    "steelblue:4682b4 tan:d2b48c teal:008080 thistle:d8bfd8 tomato:ff6347 turquoise:40e0d0 violet:ee82ee wheat:f5deb3 " +
    "white:ffffff whitesmoke:f5f5f5 yellow:ffff00 yellowgreen:9acd32"
  )
    .split(" ")
    .map((pair) => pair.split(":") as [string, string]),
);

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

function parseHex(hex: string): Rgba | null {
  const h = hex.slice(1);
  if (!/^[0-9a-f]+$/i.test(h)) return null;
  const full =
    h.length === 3 || h.length === 4
      ? [...h].map((c) => c + c).join("")
      : h.length === 6 || h.length === 8
        ? h
        : null;
  if (!full) return null;
  const n = (i: number) => parseInt(full.slice(i, i + 2), 16);
  return { r: n(0), g: n(2), b: n(4), a: full.length === 8 ? n(6) / 255 : 1 };
}

/** `50%`·`0.5`·`128` 같은 수. `scale`은 백분율 100%에 해당하는 값. */
function parseNumber(part: string, scale: number): number | null {
  const percent = part.endsWith("%");
  const n = Number(percent ? part.slice(0, -1) : part);
  if (!Number.isFinite(n)) return null;
  return percent ? (n / 100) * scale : n;
}

function hslToRgb(h: number, s: number, l: number): [number, number, number] {
  const k = (n: number) => (n + h / 30) % 12;
  const a = s * Math.min(l, 1 - l);
  const f = (n: number) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return [f(0) * 255, f(8) * 255, f(4) * 255];
}

/** CSS 색 하나를 읽는다(16진수·`rgb()`·`hsl()`·이름). 모르는 형식이면 null. */
export function parseCssColor(input: string): Rgba | null {
  const value = input.trim().toLowerCase();
  if (value.startsWith("#")) return parseHex(value);
  const named = NAMED_COLORS[value];
  if (named) return parseHex(`#${named}`);
  const fn = /^(rgba?|hsla?)\(([^)]*)\)$/.exec(value);
  if (!fn) return null;
  const parts = fn[2]!.split(/[\s,/]+/).filter(Boolean);
  if (parts.length < 3 || parts.length > 4) return null;
  const alpha = parts.length === 4 ? parseNumber(parts[3]!, 1) : 1;
  if (alpha === null) return null;
  if (fn[1]!.startsWith("rgb")) {
    const [r, g, b] = parts.slice(0, 3).map((p) => parseNumber(p, 255));
    if (r == null || g == null || b == null) return null;
    return { r: clamp(r, 0, 255), g: clamp(g, 0, 255), b: clamp(b, 0, 255), a: clamp(alpha, 0, 1) };
  }
  const h = parseNumber(parts[0]!.replace(/deg$/, ""), 360);
  const s = parseNumber(parts[1]!, 1);
  const l = parseNumber(parts[2]!, 1);
  if (h == null || s == null || l == null) return null;
  // `hsl(0 100% 50%)`의 100%는 1이다. 백분율 없이 쓴 값(옛 표기에는 없지만)은 0~100으로 본다.
  const unit = (part: string, n: number) => (part.endsWith("%") ? n : n / 100);
  const [r, g, b] = hslToRgb(((h % 360) + 360) % 360, clamp(unit(parts[1]!, s), 0, 1), clamp(unit(parts[2]!, l), 0, 1));
  return { r, g, b, a: clamp(alpha, 0, 1) };
}

// ─── OKLab ────────────────────────────────────────────────

const toLinear = (c: number) => {
  const v = c / 255;
  return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4;
};
const fromLinear = (v: number) => 255 * (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);

function toLab({ r, g, b }: Rgba): Lab {
  const lr = toLinear(r);
  const lg = toLinear(g);
  const lb = toLinear(b);
  const l = Math.cbrt(0.4122214708 * lr + 0.5363325363 * lg + 0.0514459929 * lb);
  const m = Math.cbrt(0.2119034982 * lr + 0.6806995451 * lg + 0.1073969566 * lb);
  const s = Math.cbrt(0.0883024619 * lr + 0.2817188376 * lg + 0.6299787005 * lb);
  return {
    L: 0.2104542553 * l + 0.793617785 * m - 0.0040720468 * s,
    a: 1.9779984951 * l - 2.428592205 * m + 0.4505937099 * s,
    b: 0.0259040371 * l + 0.7827717662 * m - 0.808675766 * s,
  };
}

/** OKLab → 선형 sRGB(범위 밖일 수 있다). */
function labToLinear({ L, a, b }: Lab): [number, number, number] {
  const l = (L + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const m = (L - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const s = (L - 0.0894841775 * a - 1.291485548 * b) ** 3;
  return [
    4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s,
    -1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s,
    -0.0041960863 * l - 0.7034186147 * m + 1.707614701 * s,
  ];
}

const inGamut = (rgb: [number, number, number]) => rgb.every((v) => v >= -1e-4 && v <= 1 + 1e-4);

/** OKLab → sRGB. 범위 밖이면 밝기·색조를 지키고 채도를 줄여 맞춘다. */
function fromLab(lab: Lab, alpha: number): Rgba {
  let linear = labToLinear(lab);
  if (!inGamut(linear)) {
    let lo = 0;
    let hi = 1;
    for (let i = 0; i < 16; i++) {
      const mid = (lo + hi) / 2;
      if (inGamut(labToLinear({ L: lab.L, a: lab.a * mid, b: lab.b * mid }))) lo = mid;
      else hi = mid;
    }
    linear = labToLinear({ L: lab.L, a: lab.a * lo, b: lab.b * lo });
  }
  const [r, g, b] = linear.map((v) => clamp(fromLinear(clamp(v, 0, 1)), 0, 255)) as [number, number, number];
  return { r, g, b, a: alpha };
}

function formatColor({ r, g, b, a }: Rgba): string {
  const hex = (n: number) => Math.round(n).toString(16).padStart(2, "0");
  if (a >= 1) return `#${hex(r)}${hex(g)}${hex(b)}`;
  return `rgba(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)}, ${Math.round(a * 1000) / 1000})`;
}

// ─── 색 바꾸기 ─────────────────────────────────────────────

/** 이보다 채도가 낮으면 무채색(검정·회색·흰색)으로 보고 테마의 글자색↔바탕색 사이에 놓는다. */
const NEUTRAL_CHROMA = 0.03;
/** 잉크(선·글자)였던 색이 어두운 바탕에서 가져야 할 최소 밝기 차이(OKLab L). */
const INK_CONTRAST = 0.4;
/** 원래 밝기가 이 아래면 잉크로 보고 밝기 하한을 다 적용하고, `PAPER_FROM` 위면 바탕(종이)으로 보고 적용하지 않는다. 사이는 선형으로 잇는다. */
const INK_UNTIL = 0.65;
const PAPER_FROM = 0.8;

/** 흰 바탕에 맞춰 고른 색 하나를 테마(어두운 바탕)에 맞춘다. */
export function recolorForTheme(color: Rgba, fg: Lab, bg: Lab): Rgba {
  const lab = toLab(color);
  // 흰 종이(L=1)에서 얼마나 떨어진 "잉크"인가. 0이면 바탕, 1이면 검정.
  const ink = clamp(1 - lab.L, 0, 1);
  const chroma = Math.hypot(lab.a, lab.b);
  if (chroma < NEUTRAL_CHROMA) {
    return fromLab({ L: bg.L + (fg.L - bg.L) * ink, a: bg.a + (fg.a - bg.a) * ink, b: bg.b + (fg.b - bg.b) * ink }, color.a);
  }
  let L = bg.L + (fg.L - bg.L) * ink;
  const inkWeight = clamp((PAPER_FROM - lab.L) / (PAPER_FROM - INK_UNTIL), 0, 1);
  const floor = Math.min(bg.L + INK_CONTRAST, fg.L);
  if (L < floor) L += (floor - L) * inkWeight;
  return fromLab({ L, a: lab.a, b: lab.b }, color.a);
}

/**
 * 어두운 바탕에 맞춰 고른 색 하나를 테마(밝은 바탕)에 맞춘다 — `recolorForTheme`의 거울상.
 * 검은 종이(L=0)에서 얼마나 떨어진 "잉크"인가를 보고, 흰색(잉크)은 테마의 글자색으로, 검정(종이)은 테마의 바탕색으로 옮긴다.
 * 유채색은 색조·채도를 지키고 밝기만 뒤집되, 잉크였던(밝은) 색이 밝은 바탕에서도 읽히도록 밝기 상한을 둔다.
 */
export function recolorForLightTheme(color: Rgba, fg: Lab, bg: Lab): Rgba {
  const lab = toLab(color);
  const ink = clamp(lab.L, 0, 1);
  const chroma = Math.hypot(lab.a, lab.b);
  if (chroma < NEUTRAL_CHROMA) {
    return fromLab({ L: bg.L + (fg.L - bg.L) * ink, a: bg.a + (fg.a - bg.a) * ink, b: bg.b + (fg.b - bg.b) * ink }, color.a);
  }
  let L = bg.L + (fg.L - bg.L) * ink;
  // 어두운 종이였던 색(L ≤ 1 - PAPER_FROM)은 바탕, 1 - INK_UNTIL 이상은 잉크로 본다.
  const inkWeight = clamp((lab.L - (1 - PAPER_FROM)) / (PAPER_FROM - INK_UNTIL), 0, 1);
  const ceiling = Math.max(bg.L - INK_CONTRAST, fg.L);
  if (L > ceiling) L -= (L - ceiling) * inkWeight;
  return fromLab({ L, a: lab.a, b: lab.b }, color.a);
}

// ─── 어두운 바탕용으로 그린 SVG 알아보기 ───────────────────────

/** 글자·선의 밝기(OKLab L)가 이 이상이면 "밝은" 색이다 — 어두운 바탕에 맞춰 그린 SVG의 흰 글자·옅은 회색 글자를 잡는다. */
const LIGHT_INK_L = 0.72;
/** 글자(글자가 없으면 도형의 선·칠) 가운데 밝은 색의 몫이 이 이상이면 어두운 바탕용으로 본다. */
const DARK_DRAWN_SHARE = 0.6;

interface StyleRule {
  selector: string;
  decls: Map<string, string>;
}

/** `<style>`의 평평한 규칙(`선택자 { 속성: 값 }`)을 읽는다. `@` 규칙·중첩은 건너뛴다(`@media` 안의 규칙은 조건 없이 읽는다). */
function readStyleRules(root: Element): StyleRule[] {
  const rules: StyleRule[] = [];
  for (const style of Array.from(root.getElementsByTagName("style"))) {
    const text = (style.textContent ?? "").replace(/\/\*[\s\S]*?\*\//g, "");
    for (const match of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const selector = match[1]!.trim();
      if (selector === "" || selector.startsWith("@")) continue;
      const decls = new Map<string, string>();
      for (const decl of match[2]!.split(";")) {
        const colon = decl.indexOf(":");
        if (colon > 0) decls.set(decl.slice(0, colon).trim().toLowerCase(), decl.slice(colon + 1).replace(/\s*!important\s*$/i, "").trim());
      }
      rules.push({ selector, decls });
    }
  }
  return rules;
}

/** 요소 하나에 직접 정해진 속성 값: 스타일 속성 > `<style>` 규칙(나중 것이 이긴다) > 표현 속성 순. 없으면 undefined. */
function declaredValue(el: Element, prop: string, rules: readonly StyleRule[]): string | undefined {
  const inline = el.getAttribute("style");
  if (inline) {
    const found = new RegExp(`(?:^|;)\\s*${prop}\\s*:\\s*([^;]+)`, "i").exec(inline);
    if (found) return found[1]!.replace(/\s*!important\s*$/i, "").trim();
  }
  let fromRules: string | undefined;
  for (const rule of rules) {
    const value = rule.decls.get(prop);
    if (value === undefined) continue;
    try {
      if (el.matches(rule.selector)) fromRules = value;
    } catch {
      // 이 환경이 모르는 선택자는 건너뛴다.
    }
  }
  return fromRules ?? el.getAttribute(prop) ?? undefined;
}

const BLACK: Rgba = { r: 0, g: 0, b: 0, a: 1 };

/** `color` 속성(`currentColor`의 값). 상속을 따라 올라가고 없으면 검정. */
function currentColorOf(el: Element, rules: readonly StyleRule[]): Rgba {
  for (let node: Element | null = el; node; node = node.parentElement) {
    const value = declaredValue(node, "color", rules);
    if (value !== undefined && value.toLowerCase() !== "inherit") return parseCssColor(value) ?? BLACK;
  }
  return BLACK;
}

/**
 * 요소가 칠하는 색(`fill`·`stroke`, 상속 포함). 칠하지 않으면(`none`·그라데이션 등) null.
 * `withDefault`면 아무 데도 정해지지 않은 `fill`을 검정(SVG의 기본값)으로 본다.
 */
function paintOf(el: Element, prop: "fill" | "stroke", rules: readonly StyleRule[], withDefault: boolean): Rgba | null {
  for (let node: Element | null = el; node; node = node.parentElement) {
    const value = declaredValue(node, prop, rules);
    if (value === undefined || value.toLowerCase() === "inherit") continue;
    return /^currentcolor$/i.test(value) ? currentColorOf(node, rules) : parseCssColor(value);
  }
  return prop === "fill" && withDefault ? BLACK : null;
}

const numberOf = (value: string | null | undefined): number => (value ? parseFloat(value) : NaN);

/** SVG가 스스로 칠한 바탕이 있는가: 루트의 `background` 또는 화면을 거의 덮는 불투명한 사각형. */
function hasOpaqueBackdrop(root: Element, rules: readonly StyleRule[]): boolean {
  const rootBackground = declaredValue(root, "background-color", rules) ?? declaredValue(root, "background", rules);
  const rootColor = rootBackground ? parseCssColor(rootBackground) : null;
  if (rootColor && rootColor.a >= 0.9) return true;

  const box = root.getAttribute("viewBox")?.trim().split(/[\s,]+/).map(Number);
  const [vx, vy, vw, vh] = box && box.length === 4 && box.every(Number.isFinite) ? (box as [number, number, number, number]) : [0, 0, numberOf(root.getAttribute("width")), numberOf(root.getAttribute("height"))];
  const covers = (value: string | null, total: number) => {
    if (value === null) return false;
    if (value.trim() === "100%") return true;
    const n = numberOf(value);
    return Number.isFinite(n) && Number.isFinite(total) && n >= total * 0.9;
  };
  const near = (value: string | null, origin: number, total: number) => {
    const n = value === null ? 0 : numberOf(value);
    return Number.isFinite(n) && (!Number.isFinite(total) || Math.abs(n - origin) <= total * 0.05);
  };
  for (const rect of Array.from(root.getElementsByTagName("rect"))) {
    if (rect.closest("defs, mask, clipPath, pattern, filter")) continue;
    if (!covers(rect.getAttribute("width"), vw) || !covers(rect.getAttribute("height"), vh)) continue;
    if (!near(rect.getAttribute("x"), vx, vw) || !near(rect.getAttribute("y"), vy, vh)) continue;
    const fill = paintOf(rect, "fill", rules, true);
    const opacity = Math.min(numberOf(declaredValue(rect, "opacity", rules) ?? "1"), numberOf(declaredValue(rect, "fill-opacity", rules) ?? "1"));
    if (fill && fill.a >= 0.9 && opacity >= 0.9) return true;
  }
  return false;
}

/**
 * 글자(없으면 도형의 선·칠) 가운데 밝은 색의 몫(0~1). 글자도 도형도 없으면 null.
 * 글자는 글자 수로 센다 — 밝은 칸 안의 어두운 숫자 몇 개가 있어도 설명 글이 흰색이면 어두운 바탕용으로 읽힌다.
 */
function lightShare(root: Element, rules: readonly StyleRule[], textOnly = false): number | null {
  let lightChars = 0;
  let totalChars = 0;
  for (const el of Array.from(root.querySelectorAll("text, tspan"))) {
    const own = Array.from(el.childNodes)
      .filter((node) => node.nodeType === 3)
      .map((node) => node.textContent ?? "")
      .join("")
      .replace(/\s+/g, "").length;
    if (own === 0) continue;
    const color = paintOf(el, "fill", rules, true);
    if (!color) continue;
    totalChars += own;
    if (toLab(color).L >= LIGHT_INK_L) lightChars += own;
  }
  if (totalChars > 0) return lightChars / totalChars;
  if (textOnly) return null;

  let light = 0;
  let total = 0;
  for (const el of Array.from(root.querySelectorAll("path, rect, circle, ellipse, line, polyline, polygon"))) {
    if (el.closest("defs, mask, clipPath, pattern, filter")) continue;
    for (const prop of ["fill", "stroke"] as const) {
      const color = paintOf(el, prop, rules, false);
      if (!color) continue;
      total += 1;
      if (toLab(color).L >= LIGHT_INK_L) light += 1;
    }
  }
  return total > 0 ? light / total : null;
}

/**
 * 어두운 바탕에 맞춰 그린 SVG인가: 스스로 칠한 바탕이 없고(투명), 글자(없으면 선·칠)가 대부분 흰색에 가깝다.
 * 이런 SVG는 밝은 바탕 위에서 글자가 보이지 않는다. 바탕을 스스로 칠했거나 글자가 어두우면 어느 테마에서나 읽히므로 false다.
 * `textOnly`면 글자로만 판단한다(글자가 없으면 false) — 옅은 칠만 있는 도형 그림을 어두운 바탕용으로 잘못 읽지 않게.
 */
export function looksDrawnForDark(root: Element, textOnly = false): boolean {
  const rules = readStyleRules(root);
  if (hasOpaqueBackdrop(root, rules)) return false;
  const share = lightShare(root, rules, textOnly);
  return share !== null && share >= DARK_DRAWN_SHARE;
}

// ─── 칸(스스로 칠한 바탕 + 그 안의 글자)은 그대로 ───────────────────
/** 칸의 칠과 그 안 글자의 밝기 차이(OKLab L)가 이 이상이면 둘이 짝으로 그려진 것이다. */
const CARD_CONTRAST = 0.4;

/**
 * 스스로 칠한 불투명한 사각형("칸") 안에 놓인 글자와 짝을 이루는 칸의 칠.
 * 옅은 칸에 어두운 글자(또는 반대)로 그린 칸은 어느 바탕 위에서도 칸 안에서 읽히므로, 테마에 맞춘다며 뒤집으면 오히려 어색해진다.
 * 그래서 이 칸의 **칠과 안의 글자 색은 그대로** 두고 테두리·칸 밖의 글자와 선만 테마에 맞춘다.
 * 칸 안의 글자가 하나라도 칸과 밝기 차이가 작으면(예: 칸 밖에서 물려받은 글자색) 그 칸은 짝이 아니므로 뒤집는다.
 * 화면을 덮는 사각형(바탕)·변형(`transform`) 안의 도형·그라데이션·반투명한 칠은 다루지 않는다.
 * 반환: 요소 → 지킬 칠(칸과 그 안의 글자).
 */
function findKeptFills(root: Element, rules: readonly StyleRule[]): Map<Element, Rgba> {
  const kept = new Map<Element, Rgba>();
  const hidden = "defs, mask, clipPath, pattern, filter";
  const box = root.getAttribute("viewBox")?.trim().split(/[\s,]+/).map(Number);
  const [vw, vh] =
    box && box.length === 4 && box.every(Number.isFinite) ? [box[2]!, box[3]!] : [numberOf(root.getAttribute("width")), numberOf(root.getAttribute("height"))];

  interface Card { el: Element; fill: Rgba; x: number; y: number; w: number; h: number; texts: Element[] }
  const cards: Card[] = [];
  for (const rect of Array.from(root.getElementsByTagName("rect"))) {
    if (rect.closest(hidden) || rect.closest("[transform]")) continue;
    const x = numberOf(rect.getAttribute("x") ?? "0");
    const y = numberOf(rect.getAttribute("y") ?? "0");
    const w = numberOf(rect.getAttribute("width"));
    const h = numberOf(rect.getAttribute("height"));
    if (![x, y, w, h].every(Number.isFinite) || w <= 0 || h <= 0) continue;
    if (Number.isFinite(vw) && Number.isFinite(vh) && w >= vw * 0.9 && h >= vh * 0.9) continue; // 바탕
    const fill = paintOf(rect, "fill", rules, true);
    const opacity = Math.min(numberOf(declaredValue(rect, "opacity", rules) ?? "1"), numberOf(declaredValue(rect, "fill-opacity", rules) ?? "1"));
    if (!fill || fill.a < 0.9 || !(opacity >= 0.9)) continue;
    cards.push({ el: rect, fill, x, y, w, h, texts: [] });
  }
  if (cards.length === 0) return kept;

  // 글자는 자기 자리(x, y)를 품은 가장 작은 칸에 속한다.
  for (const text of Array.from(root.getElementsByTagName("text"))) {
    if ((text.textContent ?? "").trim() === "" || text.closest(hidden) || text.closest("[transform]")) continue;
    const tx = numberOf(text.getAttribute("x"));
    const ty = numberOf(text.getAttribute("y"));
    if (!Number.isFinite(tx) || !Number.isFinite(ty)) continue;
    let owner: Card | null = null;
    for (const card of cards) {
      if (tx < card.x || tx > card.x + card.w || ty < card.y || ty > card.y + card.h) continue;
      if (!owner || card.w * card.h < owner.w * owner.h) owner = card;
    }
    owner?.texts.push(text);
  }

  for (const card of cards) {
    if (card.texts.length === 0) continue;
    const cardL = toLab(card.fill).L;
    const inks = card.texts.map((text) => paintOf(text, "fill", rules, true));
    if (!inks.every((ink) => ink && Math.abs(toLab(ink).L - cardL) >= CARD_CONTRAST)) continue;
    kept.set(card.el, card.fill);
    card.texts.forEach((text, i) => kept.set(text, inks[i]!));
  }
  return kept;
}

/** 색이 들어갈 수 있는 SVG·CSS 속성. */
const COLOR_PROPS = new Set(["fill", "stroke", "stop-color", "flood-color", "lighting-color", "color", "background", "background-color"]);

/** 값 안의 색 글자만 바꾼다(`url(#id) red`의 `url(...)`·`none`·`currentColor`는 그대로). */
function mapColorValue(value: string, map: (color: Rgba) => Rgba): string {
  return value.replace(/url\([^)]*\)|#[0-9a-fA-F]{3,8}\b|(?:rgba?|hsla?)\([^)]*\)|\b[a-zA-Z]+\b/g, (token) => {
    if (/^url\(/i.test(token)) return token;
    const color = parseCssColor(token);
    return color ? formatColor(map(color)) : token;
  });
}

// ─── 글꼴 ─────────────────────────────────────────────────

const MONO_FONT = /monospace|courier|consolas|menlo|monaco|mono\b|mono-|\bcode\b/i;

/** SVG 글에 써 넣어도 되는 글꼴 값만 받는다(따옴표·쉼표·이름 글자). `<style>` 밖으로 나가는 글자를 막는다. */
export function safeFontFamily(value: string): string | undefined {
  const trimmed = value.trim();
  if (trimmed === "" || trimmed.length > 500) return undefined;
  return /^[\p{L}\p{N} ,'"._-]+$/u.test(trimmed) ? trimmed : undefined;
}

function mapFont(value: string, theme: SvgDisplayTheme): string {
  const important = /\s*!important\s*$/i.exec(value)?.[0] ?? "";
  const family = value.slice(0, value.length - important.length);
  if (theme.monoFont && MONO_FONT.test(family)) return theme.monoFont + important;
  if (theme.font && !MONO_FONT.test(family)) return theme.font + important;
  return value;
}

// ─── SVG 고치기 ────────────────────────────────────────────

/** `prop: value` 선언(스타일 속성·`<style>` 글)에서 색·글꼴만 바꾼다. */
function rewriteDeclarations(css: string, mapColor: ((color: Rgba) => Rgba) | null, theme: SvgDisplayTheme, fonts: boolean): string {
  return css.replace(/([\w-]+)(\s*:\s*)([^;{}]+)/g, (whole, prop: string, sep: string, value: string) => {
    const name = prop.toLowerCase();
    if (mapColor && COLOR_PROPS.has(name)) return prop + sep + mapColorValue(value, mapColor);
    if (fonts && name === "font-family") return prop + sep + mapFont(value, theme);
    return whole;
  });
}

const hasDeclaration = (style: string | null, prop: string) => !!style && new RegExp(`(^|[;\\s])${prop}\\s*:`, "i").test(style);

/** 테마가 아무것도 바꾸지 않는가. */
export const isEmptySvgTheme = (theme: SvgDisplayTheme | null | undefined): boolean =>
  !theme || (!theme.recolor && !theme.font && !theme.monoFont);

/**
 * SVG 글을 테마에 맞춘 사본으로 바꾼다. 읽지 못하는 SVG거나 바꿀 것이 없으면 받은 글을 그대로 돌려준다.
 * 저장소가 이미 정화·검사한 SVG를 받는다고 본다 — 여기서는 색·글꼴 값만 바꾸고 요소·주소는 더하지 않는다.
 */
export function themeSvgText(svg: string, theme: SvgDisplayTheme): string {
  if (isEmptySvgTheme(theme) || typeof DOMParser === "undefined") return svg;
  const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
  const root = doc.documentElement;
  if (!root || root.localName !== "svg" || doc.getElementsByTagName("parsererror").length > 0) return svg;

  // SVG가 스스로 다크 모드를 다루면 색은 그대로 둔다.
  const selfThemed = /prefers-color-scheme/i.test(svg);
  const recolor = theme.recolor && !selfThemed ? theme.recolor : undefined;
  const fg = recolor ? parseCssColor(recolor.fg) : null;
  const bg = recolor ? parseCssColor(recolor.bg) : null;
  // 밝은 바탕 테마(`to: "light"`)에서는 어두운 바탕용으로 그린 SVG만 바꾼다. 나머지는 원본이 이미 맞다.
  // 어두운 바탕 테마에서는 반대로, 어두운 바탕용으로 그린 SVG(흰 글자)는 이미 맞으므로 건드리지 않는다 —
  // 흰 바탕용으로 보고 뒤집으면 흰 글자가 바탕색이 되어 사라진다.
  const toLight = recolor?.to === "light";
  const mapColor = fg && bg && toLight === looksDrawnForDark(root, !toLight) ? (() => {
    const fgLab = toLab(fg);
    const bgLab = toLab(bg);
    return toLight ? (color: Rgba) => recolorForLightTheme(color, fgLab, bgLab) : (color: Rgba) => recolorForTheme(color, fgLab, bgLab);
  })() : null;
  const fonts = !!(theme.font || theme.monoFont);
  if (!mapColor && !fonts) return svg;

  // 마스크(밝기로 가린다)·필터(그림자 색)는 색을 뒤집으면 뜻이 바뀌므로 그 안은 건드리지 않는다.
  const skipColor = (el: Element) => !!el.closest?.("mask, filter");
  // 칸과 그 안의 글자 색은 짝으로 그려진 그대로 둔다(아래에서 칠만 원래 색으로 되돌린다).
  const kept = mapColor ? findKeptFills(root, readStyleRules(root)) : new Map<Element, Rgba>();

  for (const el of Array.from(root.getElementsByTagName("*")).concat(root)) {
    const colorOk = mapColor && !skipColor(el);
    for (const attr of Array.from(el.attributes)) {
      const name = attr.name.toLowerCase();
      if (colorOk && COLOR_PROPS.has(name)) el.setAttribute(attr.name, mapColorValue(attr.value, mapColor));
      else if (fonts && name === "font-family") el.setAttribute(attr.name, mapFont(attr.value, theme));
      else if (name === "style") el.setAttribute(attr.name, rewriteDeclarations(attr.value, colorOk ? mapColor : null, theme, fonts));
    }
    if (el.localName === "style" && el.textContent) {
      // `@font-face` 안의 font-family는 글꼴의 이름을 정하는 것이라 바꾸면 안 된다.
      el.textContent = rewriteDeclarations(el.textContent, mapColor, theme, fonts && !/@font-face/i.test(el.textContent));
    }
  }

  // 스타일 속성은 표현 속성·`<style>` 규칙보다 이긴다 — 클래스로 칠한 칸도 원래 칠로 돌아온다.
  for (const [el, fill] of kept) {
    const style = (el.getAttribute("style") ?? "").replace(/(^|;)\s*fill\s*:[^;]*/gi, "$1").replace(/^[\s;]+|[\s;]+$/g, "");
    el.setAttribute("style", `${style ? `${style};` : ""}fill:${formatColor(fill)}`);
  }

  const rootStyle = root.getAttribute("style");
  if (mapColor && !toLight) {
    // 칠하지 않은 도형·글자의 기본 색은 검정이다. 검정을 맞춘 색을 맨 위에 두면 그 아래가 물려받는다(스타일 규칙이 있으면 그쪽이 이긴다).
    const ink = formatColor(mapColor({ r: 0, g: 0, b: 0, a: 1 }));
    if (!root.hasAttribute("fill") && !hasDeclaration(rootStyle, "fill")) root.setAttribute("fill", ink);
    if (!root.hasAttribute("color") && !hasDeclaration(rootStyle, "color")) root.setAttribute("color", ink);
    // 마스크 안은 물려받은 색으로 밝기를 재므로, 원래의 기본값(검정)을 돌려 둔다.
    for (const mask of Array.from(root.getElementsByTagName("mask"))) {
      if (!mask.hasAttribute("fill")) mask.setAttribute("fill", "#000000");
      if (!mask.hasAttribute("color")) mask.setAttribute("color", "#000000");
    }
  }
  if (theme.font && !root.hasAttribute("font-family") && !hasDeclaration(rootStyle, "font-family")) root.setAttribute("font-family", theme.font);

  return new XMLSerializer().serializeToString(doc);
}

/**
 * CSS 변수에서 테마를 읽는다(`get`은 보통 `getComputedStyle(el).getPropertyValue`).
 * 바탕이 글자보다 어두우면(다크 모드·어두운 스킨) 흰 바탕용 SVG의 색을 뒤집고, 바탕이 글자보다 밝으면 어두운 바탕용 SVG만 알아내 뒤집는다
 * (`recolor.to`). 어느 쪽이든 `--md-svg-recolor: off`면 색은 건드리지 않는다.
 */
export function svgThemeFromStyle(get: (name: string) => string): SvgDisplayTheme | null {
  const theme: SvgDisplayTheme = {};
  if (get("--md-svg-recolor").trim().toLowerCase() !== "off") {
    const fg = parseCssColor(get("--md-svg-fg"));
    const bg = parseCssColor(get("--md-svg-bg"));
    if (fg && bg && fg.a >= 1 && bg.a >= 1) {
      const fgL = toLab(fg).L;
      const bgL = toLab(bg).L;
      if (bgL < 0.5 && fgL > bgL) theme.recolor = { fg: formatColor(fg), bg: formatColor(bg) };
      else if (bgL >= 0.5 && fgL < bgL) theme.recolor = { fg: formatColor(fg), bg: formatColor(bg), to: "light" };
    }
  }
  const font = safeFontFamily(get("--md-svg-font"));
  const monoFont = safeFontFamily(get("--md-svg-font-mono"));
  if (font) theme.font = font;
  if (monoFont) theme.monoFont = monoFont;
  return isEmptySvgTheme(theme) ? null : theme;
}

/** 캐시 열쇠(같은 테마면 같은 글). */
export const svgThemeKey = (theme: SvgDisplayTheme): string =>
  JSON.stringify([theme.recolor?.fg ?? "", theme.recolor?.bg ?? "", theme.recolor?.to ?? "", theme.font ?? "", theme.monoFont ?? ""]);
