// @vitest-environment happy-dom
import { describe, expect, it } from "vitest";

import { parseCssColor, safeFontFamily, svgThemeFromStyle, svgThemeKey, themeSvgText, type SvgDisplayTheme } from "./svgTheme";

const DARK: SvgDisplayTheme = { recolor: { fg: "#f5f5f5", bg: "#171717" } };

/** 고친 SVG를 다시 읽어 요소의 속성을 본다. */
function parse(svg: string): Document {
  return new DOMParser().parseFromString(svg, "image/svg+xml");
}
const attr = (doc: Document, selector: string, name: string) => doc.querySelector(selector)?.getAttribute(name) ?? null;

/** `#rrggbb`의 상대 밝기(대비 비교용). */
function luminance(hex: string): number {
  const c = parseCssColor(hex)!;
  const lin = (v: number) => {
    const s = v / 255;
    return s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * lin(c.r) + 0.7152 * lin(c.g) + 0.0722 * lin(c.b);
}
const contrast = (a: string, b: string) => {
  const [hi, lo] = [luminance(a), luminance(b)].sort((x, y) => y - x) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
};

describe("parseCssColor", () => {
  it("16진수·rgb()·hsl()·이름을 읽는다", () => {
    expect(parseCssColor("#fff")).toEqual({ r: 255, g: 255, b: 255, a: 1 });
    expect(parseCssColor("#11223380")).toMatchObject({ r: 0x11, g: 0x22, b: 0x33 });
    expect(parseCssColor("#11223380")!.a).toBeCloseTo(128 / 255);
    expect(parseCssColor("rgb(10, 20, 30)")).toEqual({ r: 10, g: 20, b: 30, a: 1 });
    expect(parseCssColor("rgb(100% 0% 0% / 50%)")).toEqual({ r: 255, g: 0, b: 0, a: 0.5 });
    const red = parseCssColor("hsl(0, 100%, 50%)")!;
    expect([red.r, red.g, red.b].map(Math.round)).toEqual([255, 0, 0]);
    expect(parseCssColor("RebeccaPurple")).toEqual({ r: 0x66, g: 0x33, b: 0x99, a: 1 });
  });

  it("색이 아닌 값은 null", () => {
    for (const value of ["none", "currentColor", "url(#g)", "#ggg", "#12345", "rgb(1,2)", "transparent", ""]) {
      expect(parseCssColor(value)).toBeNull();
    }
  });
});

describe("themeSvgText — 색", () => {
  it("검정 선은 테마 글자색, 흰 바탕은 테마 바탕색이 된다", () => {
    const out = parse(themeSvgText('<svg xmlns="http://www.w3.org/2000/svg"><rect fill="#ffffff"/><path stroke="black"/></svg>', DARK));
    expect(attr(out, "rect", "fill")).toBe("#171717");
    expect(attr(out, "path", "stroke")).toBe("#f5f5f5");
  });

  it("칠하지 않은 도형·글자(기본 검정)도 읽히게 맨 위에 글자색을 둔다", () => {
    const out = parse(themeSvgText('<svg xmlns="http://www.w3.org/2000/svg"><text>가</text></svg>', DARK));
    expect(attr(out, "svg", "fill")).toBe("#f5f5f5");
    expect(attr(out, "svg", "color")).toBe("#f5f5f5");
  });

  it("맨 위에 이미 칠이 있으면 그 값을 바꾸기만 한다", () => {
    const out = parse(themeSvgText('<svg xmlns="http://www.w3.org/2000/svg" fill="none"><path/></svg>', DARK));
    expect(attr(out, "svg", "fill")).toBe("none");
  });

  it("유채색은 색조를 지키고, 잉크였던 색은 어두운 바탕에서도 대비가 남는다", () => {
    const blue = "#1e3a8a";
    const out = parse(themeSvgText(`<svg xmlns="http://www.w3.org/2000/svg"><path stroke="${blue}"/></svg>`, DARK));
    const mapped = attr(out, "path", "stroke")!;
    const rgb = parseCssColor(mapped)!;
    expect(rgb.b).toBeGreaterThan(rgb.r); // 여전히 파랑
    expect(contrast(mapped, "#171717")).toBeGreaterThan(3);
  });

  it("옅은 바탕색(종이)은 어두워진다", () => {
    const out = parse(themeSvgText('<svg xmlns="http://www.w3.org/2000/svg"><rect fill="#dbeafe"/></svg>', DARK));
    expect(luminance(attr(out, "rect", "fill")!)).toBeLessThan(0.05);
  });

  it("style 속성·<style> 글·그라데이션의 색도 바꾸고 url(...)·none은 그대로 둔다", () => {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg"><style>.a{fill:#000;stroke:none} .b:hover{stroke:white}</style>' +
      '<linearGradient id="g"><stop stop-color="white"/></linearGradient>' +
      '<rect style="fill: url(#abc) black; opacity: .5"/></svg>';
    const out = themeSvgText(svg, DARK);
    expect(out).toContain(".a{fill:#f5f5f5;stroke:none}");
    expect(out).toContain("stroke:#171717");
    const doc = parse(out);
    expect(attr(doc, "stop", "stop-color")).toBe("#171717");
    expect(attr(doc, "rect", "style")).toBe("fill: url(#abc) #f5f5f5; opacity: .5");
  });

  it("투명도는 지킨다", () => {
    const out = parse(themeSvgText('<svg xmlns="http://www.w3.org/2000/svg"><path fill="rgba(0,0,0,0.25)"/></svg>', DARK));
    expect(attr(out, "path", "fill")).toBe("rgba(245, 245, 245, 0.25)");
  });

  it("마스크·필터 안은 건드리지 않고, 마스크의 기본 색은 검정으로 돌려 둔다", () => {
    const svg =
      '<svg xmlns="http://www.w3.org/2000/svg"><mask id="m"><rect fill="white"/><rect/></mask>' +
      '<filter id="f"><feFlood flood-color="black"/></filter><rect fill="black"/></svg>';
    const doc = parse(themeSvgText(svg, DARK));
    expect(attr(doc, "mask rect", "fill")).toBe("white");
    expect(attr(doc, "mask", "fill")).toBe("#000000");
    expect(attr(doc, "feFlood", "flood-color")).toBe("black");
    expect(attr(doc, "svg > rect", "fill")).toBe("#f5f5f5");
  });

  it("스스로 다크 모드를 다루는 SVG는 색을 그대로 둔다", () => {
    const svg = '<svg xmlns="http://www.w3.org/2000/svg"><style>@media (prefers-color-scheme: dark){path{stroke:white}}</style><path stroke="black"/></svg>';
    expect(themeSvgText(svg, DARK)).toBe(svg);
  });

  it("읽지 못하는 글은 그대로 돌려준다", () => {
    expect(themeSvgText("<svg><path></svg>", DARK)).toBe("<svg><path></svg>");
    expect(themeSvgText("<html/>", DARK)).toBe("<html/>");
  });
});

describe("themeSvgText — 밝은 바탕에서 어두운 바탕용 SVG", () => {
  const LIGHT: SvgDisplayTheme = { recolor: { fg: "#2b2118", bg: "#f5ecda", to: "light" } };
  const NS = 'xmlns="http://www.w3.org/2000/svg" viewBox="0 0 400 200"';
  /** 투명 바탕에 흰 글자, 옅은 칸 안에 어두운 숫자 — 어두운 바탕에 맞춰 그린 그림. */
  const DARK_DRAWN =
    `<svg ${NS}><rect x="10" y="40" width="60" height="60" fill="#dbeafe" stroke="#60a5fa"/>` +
    '<text x="40" y="80" fill="#1e1b4b">0</text><text x="40" y="20" fill="#ffffff">bit 7 설명 글자</text><text x="200" y="150" fill="white">1 Byte = 8 Bits</text></svg>';

  it("글자가 흰색이고 바탕이 투명한 SVG는 밝은 바탕에서 읽히게 밝기를 뒤집는다", () => {
    const doc = parse(themeSvgText(DARK_DRAWN, LIGHT));
    const texts = doc.querySelectorAll("text");
    // 흰 글자 → 테마의 글자색
    expect(texts[1]!.getAttribute("fill")).toBe("#2b2118");
    expect(contrast(texts[2]!.getAttribute("fill")!, "#f5ecda")).toBeGreaterThan(7);
    // 옅은 칸과 그 안의 어두운 숫자는 짝으로 그려졌으니 칠은 그대로 두고, 테두리만 테마에 맞춘다
    const rect = doc.querySelector("rect")!;
    expect(rect.getAttribute("style")).toBe("fill:#dbeafe");
    expect(texts[0]!.getAttribute("style")).toBe("fill:#1e1b4b");
    expect(rect.getAttribute("stroke")).not.toBe("#60a5fa");
  });

  it("칠(fill)이 <style>의 클래스에 있는 칸도 원래 칠을 지킨다", () => {
    const svg =
      `<svg ${NS}><style>.box{fill:#dbeafe} .n{fill:#1e1b4b}</style><rect class="box" x="10" y="40" width="60" height="60" stroke="#60a5fa"/>` +
      '<text class="n" x="40" y="80">0</text><text x="40" y="20" fill="#fff">bit 7 설명 글자</text></svg>';
    const doc = parse(themeSvgText(svg, LIGHT));
    expect(doc.querySelector("rect")!.getAttribute("style")).toBe("fill:#dbeafe");
    expect(doc.querySelector("text.n")!.getAttribute("style")).toBe("fill:#1e1b4b");
    expect(doc.querySelectorAll("text")[1]!.getAttribute("fill")).toBe("#2b2118");
  });

  it("칸 안의 글자가 칸과 짝이 아니면(밝기 차이가 작으면) 그 칸은 뒤집는다", () => {
    const svg = `<svg ${NS}><rect x="10" y="40" width="60" height="60" fill="#dbeafe"/><text x="40" y="80" fill="#c7d2fe">0</text><text x="40" y="20" fill="#fff">bit 7 설명 글자</text></svg>`;
    const doc = parse(themeSvgText(svg, LIGHT));
    expect(doc.querySelector("rect")!.getAttribute("style")).toBeNull();
    expect(luminance(attr(doc, "rect", "fill")!)).toBeLessThan(0.15);
  });

  it("글자를 품지 않은 도형·변형 안의 도형은 지키지 않는다", () => {
    const lone = `<svg ${NS}><rect x="10" y="40" width="60" height="60" fill="#dbeafe"/><text x="200" y="20" fill="#fff">bit 7 설명 글자</text></svg>`;
    expect(attr(parse(themeSvgText(lone, LIGHT)), "rect", "style")).toBeNull();
    const moved = `<svg ${NS}><g transform="translate(5 5)"><rect x="10" y="40" width="60" height="60" fill="#dbeafe"/><text x="40" y="80" fill="#1e1b4b">0</text></g><text x="200" y="20" fill="#fff">bit 7 설명 글자</text></svg>`;
    expect(attr(parse(themeSvgText(moved, LIGHT)), "rect", "style")).toBeNull();
  });

  it("어두운 바탕 테마에서는 어두운 바탕용 SVG(흰 글자)를 건드리지 않는다 — 흰 글자가 바탕색이 되어 사라지지 않게", () => {
    const svg = `<svg ${NS} fill="currentColor" style="color:rgb(255, 255, 255)"><text x="40" y="20">bit 7 설명 글자</text><rect x="10" y="40" width="60" height="60" fill="#dbeafe" stroke="#60a5fa"/><text x="40" y="80" fill="#1e1b4b">0</text></svg>`;
    expect(themeSvgText(svg, DARK)).toBe(svg);
  });

  it("어두운 바탕 테마에서도 흰 바탕용 SVG의 칸(옅은 칠 + 어두운 글자)은 칠을 지킨다", () => {
    const svg = `<svg ${NS}><rect x="10" y="40" width="60" height="60" fill="#dbeafe" stroke="#1e3a8a"/><text x="40" y="80" fill="#1e1b4b">0</text><text x="200" y="20" fill="#111827">제목 글자</text></svg>`;
    const doc = parse(themeSvgText(svg, DARK));
    expect(doc.querySelector("rect")!.getAttribute("style")).toBe("fill:#dbeafe");
    expect(doc.querySelector("text")!.getAttribute("style")).toBe("fill:#1e1b4b");
    expect(luminance(attr(doc, "rect", "stroke")!)).toBeGreaterThan(0.1); // 테두리는 어두운 바탕에서 보이게 맞춘다
    expect(doc.querySelectorAll("text")[1]!.getAttribute("fill")).not.toBe("#111827"); // 칸 밖 글자는 뒤집는다
  });

  it("글자가 어두운(흰 바탕용) SVG는 건드리지 않는다", () => {
    const svg = `<svg ${NS}><rect fill="#ffffff"/><text fill="#111827">제목</text><path stroke="black"/></svg>`;
    expect(themeSvgText(svg, LIGHT)).toBe(svg);
  });

  it("스스로 칠한 바탕(화면을 덮는 불투명 사각형)이 있으면 어두운 카드 그대로 둔다", () => {
    const svg = `<svg ${NS}><rect width="100%" height="100%" fill="#0f172a"/><text fill="#ffffff">흰 글자</text></svg>`;
    expect(themeSvgText(svg, LIGHT)).toBe(svg);
    const sized = `<svg ${NS}><rect x="0" y="0" width="400" height="200" fill="#111"/><text fill="#fff">흰 글자</text></svg>`;
    expect(themeSvgText(sized, LIGHT)).toBe(sized);
    const rootBg = `<svg ${NS} style="background: #101020"><text fill="#fff">흰 글자</text></svg>`;
    expect(themeSvgText(rootBg, LIGHT)).toBe(rootBg);
  });

  it("반투명하거나 작은 사각형은 바탕으로 보지 않는다", () => {
    const faint = `<svg ${NS}><rect width="100%" height="100%" fill="#000" fill-opacity="0.1"/><text fill="#fff">흰 글자</text></svg>`;
    expect(themeSvgText(faint, LIGHT)).not.toBe(faint);
    const small = `<svg ${NS}><rect x="10" y="10" width="50" height="50" fill="#000"/><text fill="#fff">흰 글자</text></svg>`;
    expect(themeSvgText(small, LIGHT)).not.toBe(small);
  });

  it("<style>의 클래스로 칠한 흰 글자도 알아본다", () => {
    const svg = `<svg ${NS}><style>.t{fill:#fff} text.dim{fill:#cbd5e1}</style><text class="t">가나다라</text><text class="dim">마바사</text></svg>`;
    const doc = parse(themeSvgText(svg, LIGHT));
    expect(doc.querySelector("style")!.textContent).toContain("fill:#2b2118");
  });

  it("글자가 없으면 도형의 선·칠이 대부분 흰색일 때 알아본다", () => {
    const icon = `<svg ${NS}><path fill="none" stroke="#ffffff"/><circle fill="none" stroke="#e5e7eb"/></svg>`;
    expect(attr(parse(themeSvgText(icon, LIGHT)), "path", "stroke")).toBe("#2b2118");
    const dark = `<svg ${NS}><path fill="none" stroke="#111111"/></svg>`;
    expect(themeSvgText(dark, LIGHT)).toBe(dark);
  });

  it("글자도 도형도 없거나 일부만 밝으면 건드리지 않는다", () => {
    const empty = `<svg ${NS}><g/></svg>`;
    expect(themeSvgText(empty, LIGHT)).toBe(empty);
    const mixed = `<svg ${NS}><text fill="#fff">가</text><text fill="#111">나나나나나</text></svg>`;
    expect(themeSvgText(mixed, LIGHT)).toBe(mixed);
  });

  it("스스로 다크 모드를 다루는 SVG는 그대로 둔다", () => {
    const svg = `<svg ${NS}><style>@media (prefers-color-scheme: dark){text{fill:#fff}}</style><text fill="#fff">글</text></svg>`;
    expect(themeSvgText(svg, LIGHT)).toBe(svg);
  });

  it("흰 바탕용 SVG를 어두운 바탕에서 뒤집는 기존 동작은 그대로다", () => {
    const out = parse(themeSvgText(`<svg ${NS}><text fill="#000000">가</text></svg>`, DARK));
    expect(attr(out, "text", "fill")).toBe("#f5f5f5");
  });
});

describe("themeSvgText — 글꼴", () => {
  const svg =
    '<svg xmlns="http://www.w3.org/2000/svg"><text font-family="Courier New, monospace">a</text>' +
    '<text style="font-family: Arial">b</text><style>@font-face{font-family:Mine}text.c{font-family:"Times"}</style></svg>';

  it("고정폭은 monoFont로, 나머지는 font로 바꾸고 맨 위에 font를 둔다", () => {
    const out = themeSvgText(svg, { font: '"Pretendard", sans-serif', monoFont: "D2Coding, monospace" });
    const doc = parse(out);
    const texts = doc.querySelectorAll("text");
    expect(texts[0]!.getAttribute("font-family")).toBe("D2Coding, monospace");
    expect(texts[1]!.getAttribute("style")).toBe('font-family: "Pretendard", sans-serif');
    expect(attr(doc, "svg", "font-family")).toBe('"Pretendard", sans-serif');
    // @font-face가 있는 <style>의 글꼴 이름은 건드리지 않는다
    expect(doc.querySelector("style")!.textContent).toContain("font-family:Mine");
  });

  it("monoFont만 주면 고정폭 글자만 바꾼다", () => {
    const doc = parse(themeSvgText(svg, { monoFont: "D2Coding" }));
    const texts = doc.querySelectorAll("text");
    expect(texts[0]!.getAttribute("font-family")).toBe("D2Coding");
    expect(texts[1]!.getAttribute("style")).toBe("font-family: Arial");
    expect(attr(doc, "svg", "font-family")).toBeNull();
  });

  it("글꼴 값에는 이름 글자만 받는다", () => {
    expect(safeFontFamily('"Noto Sans KR", 맑은 고딕, sans-serif')).toBe('"Noto Sans KR", 맑은 고딕, sans-serif');
    expect(safeFontFamily("a</style><script>")).toBeUndefined();
    expect(safeFontFamily("a; fill: red")).toBeUndefined();
    expect(safeFontFamily("  ")).toBeUndefined();
  });
});

describe("svgThemeFromStyle", () => {
  const vars = (values: Record<string, string>) => (name: string) => values[name] ?? "";

  it("바탕이 어두우면 흰 바탕용 SVG를 뒤집는 테마, 밝으면 어두운 바탕용 SVG만 알아내 뒤집는 테마를 만든다", () => {
    expect(svgThemeFromStyle(vars({ "--md-svg-fg": " #f5f5f5", "--md-svg-bg": "rgb(23, 23, 23)" }))).toEqual({
      recolor: { fg: "#f5f5f5", bg: "#171717" },
    });
    expect(svgThemeFromStyle(vars({ "--md-svg-fg": "#262626", "--md-svg-bg": "#fff" }))).toEqual({
      recolor: { fg: "#262626", bg: "#ffffff", to: "light" },
    });
  });

  it("글자가 바탕보다 어둡지 않으면(같은 밝기) 색은 바꾸지 않는다", () => {
    expect(svgThemeFromStyle(vars({ "--md-svg-fg": "#fff", "--md-svg-bg": "#fff" }))).toBeNull();
  });

  it("--md-svg-recolor: off면 색은 그대로, 글꼴만", () => {
    expect(
      svgThemeFromStyle(vars({ "--md-svg-fg": "#f5f5f5", "--md-svg-bg": "#171717", "--md-svg-recolor": " off", "--md-svg-font-mono": "D2Coding" })),
    ).toEqual({ monoFont: "D2Coding" });
  });

  it("읽지 못하는 색·위험한 글꼴은 버린다", () => {
    expect(svgThemeFromStyle(vars({ "--md-svg-fg": "oklch(0.9 0 0)", "--md-svg-bg": "#171717", "--md-svg-font": "x}" }))).toBeNull();
  });

  it("같은 테마는 같은 열쇠, 밝은 바탕용과 어두운 바탕용은 다른 열쇠", () => {
    expect(svgThemeKey({ font: "A", recolor: { fg: "#fff", bg: "#000" } })).toBe(svgThemeKey({ recolor: { fg: "#fff", bg: "#000" }, font: "A" }));
    expect(svgThemeKey({ recolor: { fg: "#fff", bg: "#000" } })).not.toBe(svgThemeKey({ recolor: { fg: "#fff", bg: "#000", to: "light" } }));
    expect(svgThemeKey({ font: "A" })).not.toBe(svgThemeKey({ monoFont: "A" }));
  });
});
