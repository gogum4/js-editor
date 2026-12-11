import { describe, expect, it } from "vitest";

import { normalizeHref } from "./href";

describe("normalizeHref", () => {
  it("프로토콜이 있으면 그대로 둔다", () => {
    expect(normalizeHref("https://example.com/a?b=1")).toEqual({ ok: true, href: "https://example.com/a?b=1" });
    expect(normalizeHref("mailto:a@b.co")).toEqual({ ok: true, href: "mailto:a@b.co" });
    expect(normalizeHref("tel:+8210")).toEqual({ ok: true, href: "tel:+8210" });
  });

  it("프로토콜이 없는 도메인은 https를 붙인다", () => {
    expect(normalizeHref("example.com")).toEqual({ ok: true, href: "https://example.com" });
    expect(normalizeHref("  example.com/x ")).toEqual({ ok: true, href: "https://example.com/x" });
  });

  it("경로·앵커·상대 주소는 그대로 둔다", () => {
    for (const value of ["/docs/a", "#section", "./a", "../b"]) expect(normalizeHref(value)).toEqual({ ok: true, href: value });
  });

  it("javascript:·data: 같은 프로토콜은 받지 않는다", () => {
    expect(normalizeHref("javascript:alert(1)").ok).toBe(false);
    expect(normalizeHref("JAVASCRIPT:alert(1)").ok).toBe(false);
    expect(normalizeHref("data:text/html,<b>x</b>").ok).toBe(false);
    expect(normalizeHref("vbscript:x").ok).toBe(false);
  });

  it("빈 글·공백이 든 글·점 없는 낱말은 주소가 아니다", () => {
    for (const value of ["", "   ", "hello world", "hello", "mailto:", "https://"]) expect(normalizeHref(value).ok, value).toBe(false);
  });
});
