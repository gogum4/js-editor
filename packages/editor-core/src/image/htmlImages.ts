import { assetExtension, SVG_IMAGE_TYPE } from "@gogum4/editor-schema/assets";

const SVG_NS = "http://www.w3.org/2000/svg";
/** 그림을 감싸기만 하는 요소(글자가 없으면 그림만 복사한 것으로 본다). */
const WRAPPERS = new Set(["html", "head", "body", "meta", "style", "title", "div", "span", "p", "figure", "picture", "a", "br", "button"]);

/** `data:` 주소의 바이트와 형식. 이미지가 아니거나 읽을 수 없으면 null. */
export function decodeDataUrl(url: string): { mime: string; bytes: Uint8Array } | null {
  const match = /^data:(image\/[a-z0-9.+-]+)((?:;[^,;]*)*?)(;base64)?,([\s\S]*)$/i.exec(url.trim());
  if (!match) return null;
  const mime = match[1]!.toLowerCase();
  const payload = match[4]!;
  try {
    if (match[3]) {
      const binary = atob(payload.replace(/\s+/g, ""));
      return { mime, bytes: Uint8Array.from(binary, (c) => c.charCodeAt(0)) };
    }
    return { mime, bytes: new TextEncoder().encode(decodeURIComponent(payload)) };
  } catch {
    return null;
  }
}

/**
 * 붙여넣은 HTML이 **그림만** 담고 있으면(채팅 화면·웹 페이지에서 "이미지 복사") 그 그림들을 파일로 돌려준다.
 * `data:` 주소의 `<img>`와 글 속에 그린 `<svg>`만 받는다(바깥 주소의 그림은 받지 않는다 — 내려받지 않는다).
 * 그림 밖에 글자가 있으면 빈 배열(글을 붙여넣는 경우라서 원래 붙여넣기를 따른다).
 * 형식 검사는 하지 않는다 — 넣는 쪽(`insertImageFiles`)이 저장소가 받는 형식만 넣고 나머지는 안내한다.
 */
export function imageFilesFromHtml(html: string): File[] {
  if (!/<(?:img|svg)[\s>/]/i.test(html)) return [];
  const doc = new DOMParser().parseFromString(html, "text/html");
  const files: File[] = [];
  let onlyImages = true;
  const visit = (node: Node): void => {
    if (!onlyImages) return;
    if (node.nodeType === Node.TEXT_NODE) {
      if ((node.textContent ?? "").trim() !== "") onlyImages = false;
      return;
    }
    if (node.nodeType !== Node.ELEMENT_NODE) return;
    const element = node as Element;
    const name = element.localName.toLowerCase();
    if (name === "img") {
      const decoded = decodeDataUrl(element.getAttribute("src") ?? "");
      if (!decoded) {
        onlyImages = false;
        return;
      }
      const base = (element.getAttribute("alt") ?? "").trim() || "image";
      files.push(new File([decoded.bytes as BlobPart], `${base}.${assetExtension(decoded.mime)}`, { type: decoded.mime }));
      return;
    }
    if (name === "svg") {
      const svg = element.cloneNode(true) as Element;
      // HTML 파서가 만든 SVG도 직렬화하면 xmlns가 붙지만, 붙지 않는 환경을 위해 확인한다.
      if (!svg.getAttribute("xmlns")) svg.setAttribute("xmlns", SVG_NS);
      const text = new XMLSerializer().serializeToString(svg);
      files.push(new File([text], "image.svg", { type: SVG_IMAGE_TYPE }));
      return;
    }
    if (!WRAPPERS.has(name)) {
      onlyImages = false;
      return;
    }
    if (name === "style" || name === "title") return;
    for (const child of Array.from(element.childNodes)) visit(child);
  };
  visit(doc.documentElement);
  return onlyImages ? files : [];
}
