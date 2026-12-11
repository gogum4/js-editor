import type { AssetStore } from "@gogum4/editor-core";

/** 형식별 파일 확장자. 모르는 형식은 `img`. */
const EXTENSIONS: Readonly<Record<string, string>> = { "image/png": "png", "image/jpeg": "jpg", "image/gif": "gif", "image/webp": "webp", "image/svg+xml": "svg", "image/avif": "avif", "image/apng": "png" };

/** 저장할 파일 이름: 해시 앞 8자로 정해서 같은 이미지는 늘 같은 이름이다. */
export function imageFileName(hash: string, mime: string): string {
  return `image-${hash.slice(0, 8)}.${EXTENSIONS[mime] ?? "img"}`;
}

/** 저장소의 이미지 바이트를 Blob으로 읽는다. */
export async function imageBlobOf(assets: AssetStore, hash: string, mime: string): Promise<Blob> {
  const bytes = await assets.get(hash);
  return new Blob([bytes as BlobPart], { type: mime || "application/octet-stream" });
}

/** PNG가 아닌 이미지를 PNG로 바꾼다(클립보드는 PNG를 가장 널리 받는다). 그리지 못하면 거절한다. */
async function toPng(blob: Blob): Promise<Blob> {
  const url = URL.createObjectURL(blob);
  try {
    const image = new Image();
    image.decoding = "async";
    image.src = url;
    await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth || 1;
    canvas.height = image.naturalHeight || 1;
    canvas.getContext("2d")!.drawImage(image, 0, 0);
    return await new Promise<Blob>((resolve, reject) => canvas.toBlob((out) => (out ? resolve(out) : reject(new Error("toBlob"))), "image/png"));
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** 이미지를 클립보드에 복사한다. */
export async function copyImage(assets: AssetStore, hash: string, mime: string): Promise<void> {
  const blob = await imageBlobOf(assets, hash, mime);
  const png = blob.type === "image/png" ? blob : await toPng(blob);
  await navigator.clipboard.write([new ClipboardItem({ "image/png": png })]);
}

/** 이미지를 파일로 내려받는다(브라우저의 다운로드). */
export async function saveImage(assets: AssetStore, hash: string, mime: string): Promise<void> {
  const blob = await imageBlobOf(assets, hash, mime);
  const url = URL.createObjectURL(blob);
  try {
    const link = document.createElement("a");
    link.href = url;
    link.download = imageFileName(hash, mime);
    document.body.appendChild(link);
    link.click();
    link.remove();
  } finally {
    // 다운로드가 시작될 시간을 준 뒤 푼다.
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  }
}
