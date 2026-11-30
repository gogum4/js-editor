// @vitest-environment happy-dom
import { Editor } from "@tiptap/core";
import { Slice } from "@tiptap/pm/model";
import { describe, expect, it, vi } from "vitest";

import { SVG_IMAGE_TYPE, SUPPORTED_IMAGE_TYPES } from "@gogum4/editor-schema/assets";
import { createCoreExtensions } from "../coreExtensions";
import { memoryPorts } from "../ports/memory";
import { decodeDataUrl, imageFilesFromHtml } from "./htmlImages";

const SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10"><text x="1" y="5">가</text></svg>';
// 채팅 화면에서 그림을 "이미지 복사"하면 클립보드에 이 모양의 HTML만 들어간다(글자·파일 없음).
const copiedImage = (src: string) => `<html>\r\n<body>\r\n<!--StartFragment--><img src="${src}"/><!--EndFragment-->\r\n</body>\r\n</html>`;
const svgDataUrl = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(SVG)}`;
const text = async (file: File) => new TextDecoder().decode(new Uint8Array(await file.arrayBuffer()));

describe("decodeDataUrl", () => {
  it("퍼센트 인코딩과 base64를 모두 읽는다", () => {
    expect(new TextDecoder().decode(decodeDataUrl(svgDataUrl)!.bytes)).toBe(SVG);
    expect(decodeDataUrl("data:image/PNG;base64,AQID")).toEqual({ mime: "image/png", bytes: new Uint8Array([1, 2, 3]) });
    expect(decodeDataUrl(" data:image/png;base64,AQ ID ")!.bytes).toEqual(new Uint8Array([1, 2, 3]));
  });

  it("이미지가 아니거나 깨진 주소는 null", () => {
    expect(decodeDataUrl("data:text/html,<b>x</b>")).toBeNull();
    expect(decodeDataUrl("https://example.com/a.png")).toBeNull();
    expect(decodeDataUrl("data:image/svg+xml,%E0%A4%A")).toBeNull();
    expect(decodeDataUrl("data:image/png;base64,***")).toBeNull();
  });
});

describe("imageFilesFromHtml", () => {
  it("data: 주소의 그림만 든 HTML은 파일로 바꾼다(형식·이름은 주소와 alt에서)", async () => {
    const files = imageFilesFromHtml(copiedImage(svgDataUrl));
    expect(files.map((f) => [f.name, f.type])).toEqual([["image.svg", SVG_IMAGE_TYPE]]);
    expect(await text(files[0]!)).toBe(SVG);
    const two = imageFilesFromHtml(`<div><img alt="그림" src="data:image/png;base64,AQID"><br><img src="${svgDataUrl}"></div>`);
    expect(two.map((f) => f.name)).toEqual(["그림.png", "image.svg"]);
  });

  it("글 속에 그린 <svg>도 파일로 바꾼다", async () => {
    const files = imageFilesFromHtml(`<meta charset="utf-8"><div>${SVG}</div>`);
    expect(files).toHaveLength(1);
    expect(await text(files[0]!)).toContain('xmlns="http://www.w3.org/2000/svg"');
    expect(await text(files[0]!)).toContain("가");
  });

  it("그림 밖에 글자가 있거나 바깥 주소의 그림이면 빈 배열(원래 붙여넣기를 따른다)", () => {
    expect(imageFilesFromHtml(`<p>설명</p><img src="${svgDataUrl}">`)).toEqual([]);
    expect(imageFilesFromHtml('<img src="https://example.com/a.png">')).toEqual([]);
    expect(imageFilesFromHtml(`<table><tr><td><img src="${svgDataUrl}"></td></tr></table>`)).toEqual([]);
    expect(imageFilesFromHtml("<p>그냥 글</p>")).toEqual([]);
    expect(imageFilesFromHtml("")).toEqual([]);
  });
});

describe("붙여넣기", () => {
  function setup(acceptedTypes?: readonly string[]) {
    const put = vi.fn().mockResolvedValue({ hash: "a".repeat(64), mime: SVG_IMAGE_TYPE });
    const notifier = { notice: vi.fn(), error: vi.fn() };
    const element = document.createElement("div");
    document.body.appendChild(element);
    const ports = memoryPorts({ assets: { put, get: vi.fn(), acceptedTypes }, notifier });
    const editor = new Editor({ element, extensions: createCoreExtensions(null, { ports }), content: { type: "doc", content: [{ type: "paragraph" }] } });
    const paste = (data: Record<string, string>) => {
      const event = {
        clipboardData: { files: [] as File[], getData: (type: string) => data[type] ?? "" },
        preventDefault: vi.fn(),
      } as unknown as ClipboardEvent;
      return Boolean(editor.view.someProp("handlePaste", (handle) => handle(editor.view, event, Slice.empty)));
    };
    return { editor, put, notifier, paste };
  }

  it("그림만 든 HTML을 붙여넣으면 저장소에 넣고 이미지 블록을 끼운다", async () => {
    const { editor, put, paste } = setup([...SUPPORTED_IMAGE_TYPES, SVG_IMAGE_TYPE]);
    expect(paste({ "text/html": copiedImage(svgDataUrl) })).toBe(true);
    await vi.waitFor(() => expect(put).toHaveBeenCalledTimes(1));
    expect(new TextDecoder().decode(put.mock.calls[0]![0])).toBe(SVG);
    await vi.waitFor(() => expect(editor.getJSON().content?.some((n) => n.type === "image")).toBe(true));
    editor.destroy();
  });

  it("저장소가 받지 않는 형식이면 넣지 않고 안내한다", async () => {
    const { editor, put, notifier, paste } = setup();
    expect(paste({ "text/html": copiedImage(svgDataUrl) })).toBe(true);
    await vi.waitFor(() => expect(notifier.notice).toHaveBeenCalledTimes(1));
    expect(put).not.toHaveBeenCalled();
    editor.destroy();
  });

  it("글자가 함께 있으면 그림으로 가로채지 않는다", () => {
    const { editor, put, paste } = setup([SVG_IMAGE_TYPE]);
    expect(paste({ "text/html": copiedImage(svgDataUrl), "text/plain": "설명" }) && put.mock.calls.length > 0).toBe(false);
    editor.destroy();
  });
});
