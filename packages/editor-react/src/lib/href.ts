/** 링크 주소 입력의 검사와 정규화(순수 로직). */

export type HrefResult = { ok: true; href: string } | { ok: false };

/** 링크로 쓸 수 있는 프로토콜. `javascript:`·`data:` 같은 것은 받지 않는다. */
const ALLOWED_SCHEMES = new Set(["http:", "https:", "mailto:", "tel:"]);

/**
 * 입력한 글을 링크 주소로 바꾼다. 프로토콜이 없는 `example.com`은 `https://`를 붙이고, `/경로`·`#앵커`·`./상대`는 그대로 둔다.
 * 허용하지 않는 프로토콜이거나 주소 모양이 아니면 `ok: false`.
 */
export function normalizeHref(input: string): HrefResult {
  const value = input.trim();
  if (value === "" || /\s/.test(value)) return { ok: false };
  if (value.startsWith("/") || value.startsWith("#") || value.startsWith("./") || value.startsWith("../")) return { ok: true, href: value };
  const scheme = /^([a-z][a-z0-9+.-]*:)/i.exec(value);
  if (scheme) {
    if (!ALLOWED_SCHEMES.has(scheme[1]!.toLowerCase())) return { ok: false };
    // `mailto:`·`tel:` 뒤가 비면 쓸 수 없다. http(s)는 실제로 해석되는 주소여야 한다.
    if (scheme[1] === "mailto:" || scheme[1] === "tel:") return value.length > scheme[1]!.length ? { ok: true, href: value } : { ok: false };
    return isUrl(value) ? { ok: true, href: value } : { ok: false };
  }
  // `user@host`는 메일, 나머지는 도메인으로 보고 https를 붙인다.
  const withScheme = `https://${value}`;
  return isUrl(withScheme) && value.includes(".") ? { ok: true, href: withScheme } : { ok: false };
}

function isUrl(text: string): boolean {
  try {
    const url = new URL(text);
    return url.hostname !== "";
  } catch {
    return false;
  }
}
