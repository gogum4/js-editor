/** 다이어그램·그래프 SVG 글자를 복사·저장·PNG로 바꾸는 도구(브라우저 전용). */

export type SvgBackground = "dark" | "light" | "transparent";

const FOREGROUND: Record<SvgBackground, string> = { dark: "#f5f5f5", light: "#262626", transparent: "#262626" };
const PAPER: Record<SvgBackground, string | null> = { dark: "#1c1c1c", light: "#ffffff", transparent: null };

/** 그림을 독립 파일로 내보낼 수 있게 네임스페이스·글자 색(`currentColor`가 따를 값)을 정한다. 배경을 주면 바탕 사각형도 깐다. */
export function standaloneSvg(svg: string, background: SvgBackground = "light"): string {
  const doc = new DOMParser().parseFromString(svg, "image/svg+xml");
  const root = doc.documentElement;
  if (root.nodeName.toLowerCase() !== "svg" || doc.querySelector("parsererror")) return svg;
  root.setAttribute("xmlns", "http://www.w3.org/2000/svg");
  root.setAttribute("color", FOREGROUND[background]);
  // 다이어그램(mermaid)의 svg는 width="100%"라서 그대로는 PNG로 그릴 때 크기를 알 수 없다. 그림 크기를 속성으로 박아 둔다.
  const size = sizeOf(svg);
  if (size) {
    root.setAttribute("width", String(size.width));
    root.setAttribute("height", String(size.height));
    root.removeAttribute("style");
  }
  return new XMLSerializer().serializeToString(root);
}

/** SVG의 그림 크기(viewBox 또는 width/height). 알 수 없으면 null. */
function sizeOf(svg: string): { width: number; height: number } | null {
  const root = new DOMParser().parseFromString(svg, "image/svg+xml").documentElement;
  const box = root.getAttribute("viewBox")?.split(/[\s,]+/).map(Number);
  if (box && box.length === 4 && box[2]! > 0 && box[3]! > 0) return { width: box[2]!, height: box[3]! };
  const width = parseFloat(root.getAttribute("width") ?? "");
  const height = parseFloat(root.getAttribute("height") ?? "");
  return width > 0 && height > 0 ? { width, height } : null;
}

/** SVG 글자를 클립보드에 복사한다. */
export async function copySvgText(svg: string): Promise<void> {
  await navigator.clipboard.writeText(standaloneSvg(svg));
}

function download(blob: Blob, name: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

/** SVG 파일로 저장한다. */
export function saveSvgFile(svg: string, name: string, background: SvgBackground = "light"): void {
  download(new Blob([standaloneSvg(svg, background)], { type: "image/svg+xml" }), `${name}.svg`);
}

/** PNG 파일로 저장한다(2배 해상도, 배경이 투명이 아니면 그 색을 깐다). 그리지 못하면 거절한다. */
export async function savePngFile(svg: string, name: string, background: SvgBackground = "light"): Promise<void> {
  const text = standaloneSvg(svg, background);
  const size = sizeOf(text) ?? { width: 800, height: 600 };
  // blob: 주소로 그리면 foreignObject(mermaid의 HTML 라벨)가 든 그림에서 캔버스가 오염돼 내보낼 수 없다. data: 주소는 그렇지 않다.
  const url = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(text)}`;
  const image = new Image();
  image.decoding = "async";
  image.src = url;
  await image.decode();
  const scale = 2;
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(size.width * scale);
  canvas.height = Math.ceil(size.height * scale);
  const context = canvas.getContext("2d")!;
  const paper = PAPER[background];
  if (paper) {
    context.fillStyle = paper;
    context.fillRect(0, 0, canvas.width, canvas.height);
  }
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob((out) => (out ? resolve(out) : reject(new Error("toBlob"))), "image/png"));
  download(blob, `${name}.png`);
}
