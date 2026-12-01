import { describe, expect, it } from "vitest";

import type { PmNode } from "@gogum4/editor-schema/pmDoc";
import { docToMarkdown } from "./markdown.ts";
import { markdownToDoc, type ImportContext } from "./markdownImport.ts";

const ctx: ImportContext = { resolvePage: () => null, resolveImage: () => null };
const blocks = (md: string) => markdownToDoc(md, ctx, "").doc.content ?? [];
const md = (doc: PmNode) => docToMarkdown(doc, { pageTitle: () => null });

const para = (text: string, align: string | null = null): PmNode => ({
  type: "paragraph",
  ...(align ? { attrs: { textAlign: align } } : {}),
  content: [{ type: "text", text }],
});
const cell = (text: string, align: string | null = null, type: "tableCell" | "tableHeader" = "tableCell"): PmNode => ({ type, content: [para(text, align)] });
const row = (...cells: PmNode[]): PmNode => ({ type: "tableRow", content: cells });
const table = (rows: PmNode[], caption?: string): PmNode => ({ type: "table", ...(caption !== undefined ? { attrs: { caption } } : {}), content: rows });
const doc = (...content: PmNode[]): PmNode => ({ type: "doc", content });

describe("표 열 정렬 (Markdown)", () => {
  it("열의 정렬을 GFM 구분선으로 내보낸다", () => {
    const t = table([
      row(cell("이름", null, "tableHeader"), cell("수량", "right", "tableHeader"), cell("비고", "center", "tableHeader")),
      row(cell("사과"), cell("3", "right"), cell("신선", "center")),
    ]);
    const r = md(doc(t));
    expect(r.markdown).toBe("| 이름 | 수량 | 비고 |\n| --- | ---: | :---: |\n| 사과 | 3 | 신선 |\n");
    expect(r.notices).toEqual([]);
  });

  it("정렬이 가장 많은 쪽이 열의 정렬이다", () => {
    const t = table([row(cell("a", null, "tableHeader")), row(cell("b", "right")), row(cell("c", "right")), row(cell("d"))]);
    expect(md(doc(t)).markdown).toContain("| ---: |");
  });

  it("가져올 때 열 정렬을 그 열 칸 문단의 textAlign으로 옮긴다", () => {
    const [t] = blocks("| 이름 | 수량 | 비고 |\n| :--- | ---: | :---: |\n| 사과 | 3 | 신선 |");
    expect(t).toEqual(
      table([
        row(cell("이름", null, "tableHeader"), cell("수량", "right", "tableHeader"), cell("비고", "center", "tableHeader")),
        row(cell("사과"), cell("3", "right"), cell("신선", "center")),
      ]),
    );
  });

  it("내보냈다 다시 가져오면 정렬이 그대로다", () => {
    const original = table([row(cell("a", null, "tableHeader"), cell("b", "right", "tableHeader")), row(cell("1"), cell("2", "right"))]);
    const [back] = blocks(md(doc(original)).markdown);
    expect(back).toEqual(original);
  });
});

describe("표 설명 (Markdown)", () => {
  it("표 아래에 `Table: 설명` 한 줄로 내보낸다", () => {
    const t = table([row(cell("a", null, "tableHeader")), row(cell("1"))], "분기별 매출");
    expect(md(doc(t)).markdown).toBe("| a |\n| --- |\n| 1 |\n\nTable: 분기별 매출\n");
  });

  it("비어 있는 설명은 내보내지 않는다", () => {
    const t = table([row(cell("a", null, "tableHeader")), row(cell("1"))], "");
    expect(md(doc(t)).markdown).not.toContain("Table:");
  });

  it("가져올 때 표 바로 아래의 `Table: 설명`은 그 표의 설명이 된다(별도 문단이 되지 않는다)", () => {
    const got = blocks("| a |\n| --- |\n| 1 |\n\nTable: 분기별 매출\n\n다음 글");
    expect(got.map((b) => b.type)).toEqual(["table", "paragraph"]);
    expect(got[0]!.attrs?.caption).toBe("분기별 매출");
  });

  it("표 바로 아래가 아니거나 머리말 모양이 다르면 그냥 문단이다", () => {
    expect(blocks("앞 글\n\nTable: 설명").map((b) => b.type)).toEqual(["paragraph", "paragraph"]);
    expect(blocks("| a |\n| --- |\n| 1 |\n\nTable:설명").map((b) => b.type)).toEqual(["table", "paragraph"]);
    expect(blocks("| a |\n| --- |\n| 1 |\n\n다른 글\n\nTable: 설명").map((b) => b.type)).toEqual(["table", "paragraph", "paragraph"]);
  });

  it("표 설명 뒤의 블록 id는 표에 붙는다", () => {
    const got = blocks("| a |\n| --- |\n| 1 |\n\nTable: 설명\n\n^tabl000001");
    expect(got).toHaveLength(1);
    expect(got[0]!.attrs?.caption).toBe("설명");
    expect(got[0]!.attrs?.id).toBeDefined();
  });

  it("내보냈다 다시 가져오면 설명이 그대로다", () => {
    const original = table([row(cell("a", null, "tableHeader")), row(cell("1"))], "그림 1. 예시 표");
    const [back] = blocks(md(doc(original)).markdown);
    expect(back!.attrs?.caption).toBe("그림 1. 예시 표");
  });
});
