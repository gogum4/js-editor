import { Editor, getSchema } from "@tiptap/core";
import { EditorContent } from "@tiptap/react";
import { prosemirrorJSONToYXmlFragment } from "@tiptap/y-tiptap";
import { createRoot } from "react-dom/client";
import * as Y from "yjs";

import { memoryPorts, type AssetStore, type ReferenceResolver } from "@gogum4/editor-core";
import { createReactExtensions, EditorPortsProvider, FixedToolbar, FootnoteEditorHost, MathEditorHost, SelectionToolbar, TableToolbar } from "@gogum4/editor-react";
import { DEMO_DOC } from "./demoDoc";

/**
 * 노트 앱 없이 에디터 패키지만으로 편집기를 띄운다. 이미지는 브라우저에서 그린 작은 PNG, 설정 저장소·링크 열기는 메모리/기록용이다.
 * `?collab=1`이면 실제 Yjs 문서(Collaboration)를 쓴다 — 노트 앱이 쓰는 경로다. 시각·동작 시험이 두 경로를 다 확인한다.
 */

async function samplePng(): Promise<Uint8Array> {
  const canvas = document.createElement("canvas");
  canvas.width = 160;
  canvas.height = 80;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#3b82f6";
  ctx.fillRect(0, 0, 160, 80);
  ctx.fillStyle = "#fff";
  ctx.fillRect(20, 20, 40, 40);
  const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), "image/png"));
  return new Uint8Array(await blob.arrayBuffer());
}

/** `?svg=1`의 예시 SVG: 흰 바탕에 검은 글자·선, 옅은 바탕의 상자, 유채색 선, 고정폭 글자 — 다크 모드에서 테마에 맞춰 바뀌는지 본다. */
const SVG_HASH = "c".repeat(64);
const SAMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 140" width="320" height="140">
<rect width="320" height="140" fill="#ffffff"/>
<rect x="12" y="14" width="130" height="52" rx="6" fill="#dbeafe" stroke="#1e3a8a"/>
<text x="77" y="45" text-anchor="middle" font-size="14" font-family="Arial, sans-serif">상자 A</text>
<rect x="178" y="14" width="130" height="52" rx="6" fill="#fef3c7" stroke="#b45309"/>
<text x="243" y="45" text-anchor="middle" font-size="14">상자 B</text>
<path d="M142 40 H178" stroke="black" stroke-width="2"/>
<path d="M20 90 H300" stroke="#dc2626" stroke-width="2" stroke-dasharray="6 4"/>
<text x="20" y="122" font-size="13" font-family="Consolas, monospace" fill="#374151">const x = 1;</text>
</svg>`;

/**
 * `?png=1`의 투명한 PNG 예시(바탕 깔기 확인용): 검은 선 흐름도·흰 선 흐름도·컬러 로고·자체 배경이 있는 카드.
 * `?backdrop=auto|always`는 `--md-image-backdrop`을, `data-md-theme="dark"`는 어두운 스킨을 흉내 낸다.
 */
const PNG_SAMPLES = { black: "1".repeat(64), white: "2".repeat(64), color: "3".repeat(64), opaque: "4".repeat(64), pastel: "5".repeat(64) } as const;
async function transparentPng(kind: keyof typeof PNG_SAMPLES): Promise<Uint8Array> {
  const canvas = document.createElement("canvas");
  canvas.width = 240;
  canvas.height = 110;
  const ctx = canvas.getContext("2d")!;
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  ctx.lineWidth = 2;
  if (kind === "pastel") {
    // 파스텔 상자 + 상자 밖의 어두운 화살표·글자(평균 밝기는 높지만 어두운 스킨에서 화살표·글자가 사라지는 그림)
    ctx.fillStyle = "#1e293b";
    ctx.strokeStyle = "#1e293b";
    ctx.font = "600 13px monospace";
    ["000", "001", "010"].forEach((label, i) => {
      const x = 30 + i * 80;
      ctx.fillText(label, x + 25, 14);
      ctx.beginPath();
      ctx.moveTo(x + 25, 24);
      ctx.lineTo(x + 25, 44);
      ctx.stroke();
      ctx.fillStyle = "#dbeafe";
      ctx.strokeStyle = "#60a5fa";
      ctx.lineWidth = 3;
      ctx.fillRect(x, 50, 50, 44);
      ctx.strokeRect(x, 50, 50, 44);
      ctx.fillStyle = "#1e40af";
      ctx.font = "20px sans-serif";
      ctx.fillText(String(i), x + 25, 74);
      ctx.fillStyle = "#1e293b";
      ctx.strokeStyle = "#1e293b";
      ctx.lineWidth = 2;
      ctx.font = "600 13px monospace";
    });
  } else if (kind === "color") {
    [["#ef4444", 70, 55], ["#facc15", 105, 55], ["#22c55e", 88, 82], ["#3b82f6", 123, 82]].forEach(([color, x, y]) => {
      ctx.fillStyle = color as string;
      ctx.beginPath();
      ctx.arc(x as number, y as number, 28, 0, Math.PI * 2);
      ctx.fill();
    });
  } else {
    if (kind === "opaque") {
      ctx.fillStyle = "#0f172a";
      ctx.fillRect(0, 0, 240, 110);
    }
    const ink = kind === "black" ? "#111111" : "#f5f5f5";
    ctx.strokeStyle = ink;
    ctx.fillStyle = ink;
    ctx.font = "600 14px sans-serif";
    ctx.strokeRect(20, 30, 70, 44);
    ctx.fillText("시작", 55, 52);
    ctx.beginPath();
    ctx.moveTo(90, 52);
    ctx.lineTo(140, 52);
    ctx.stroke();
    ctx.strokeRect(140, 30, 80, 44);
    ctx.fillText("처리", 180, 52);
  }
  const blob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), "image/png"));
  return new Uint8Array(await blob.arrayBuffer());
}
const pngKindOf = (hash: string) => (Object.keys(PNG_SAMPLES) as (keyof typeof PNG_SAMPLES)[]).find((kind) => PNG_SAMPLES[kind] === hash);

const assets: AssetStore = {
  put: async () => ({ hash: "b".repeat(64), mime: "image/png" }),
  get: async (hash) => {
    const kind = pngKindOf(hash);
    return hash === SVG_HASH ? new TextEncoder().encode(SAMPLE_SVG) : kind ? transparentPng(kind) : samplePng();
  },
};

const opened: string[] = [];

/**
 * `?ref=1`: PlanBench의 "표 스키마 미리 보기"를 흉내 낸 참조 종류(`table-schema`). 문서에는 id만 있고 카드의 제목·열 목록은 이 저장소에서 읽는다 —
 * 코어는 스키마의 모양을 모르고, 미리 보기는 해석기의 `renderPreview`가 DOM으로 그린다(동작 시험 전용).
 */
interface DemoSchema {
  title: string;
  columns: string[];
}
const schemas = new Map<string, DemoSchema>([["monster", { title: "몬스터", columns: ["이름", "체력", "공격력"] }]]);
const schemaListeners = new Map<string, Set<() => void>>();
const notifySchema = (id: string) => [...(schemaListeners.get(id) ?? [])].forEach((listener) => listener());
const schemaResolver: ReferenceResolver = {
  resolve: async (id) => {
    const schema = schemas.get(id);
    return schema ? { title: schema.title, description: `열 ${schema.columns.length}개`, preview: schema.columns } : null;
  },
  open: (id) => {
    opened.push(`schema:${id}`);
  },
  subscribe: (id, listener) => {
    const set = schemaListeners.get(id) ?? new Set();
    set.add(listener);
    schemaListeners.set(id, set);
    return () => set.delete(listener);
  },
  renderPreview: (info, container) => {
    const table = document.createElement("table");
    table.className = "demo-schema-preview";
    const row = table.insertRow();
    for (const column of info.preview as string[]) row.insertCell().textContent = column;
    container.appendChild(table);
    return () => table.remove();
  },
};

const ports = memoryPorts({
  references: { "table-schema": schemaResolver },
  // 콜아웃 `> [!rocket]`처럼 아이콘을 모르는 종류의 아이콘 표(동작 시험이 쓴다).
  calloutIcons: { rocket: "🚀" },
  assets,
  links: {
    open: async (url) => {
      opened.push(url);
    },
  },
});

const params = new URLSearchParams(window.location.search);
const collab = params.has("collab");
// `?raw=1`이면 모르는 문법을 원문 그대로 담는 `raw` 노드를 켜고 끝에 예를 붙인다(동작 시험 전용; 기준 스타일에는 영향이 없다).
const raw = params.has("raw");
const ref = params.has("ref");
// `?embed=1`·`?indent=1`: 임베드 노드(`/임베드`)와 문단 들여쓰기(Tab)를 켠다(동작 시험 전용).
const embed = params.has("embed");
const indent = params.has("indent");
// `?extras=1`: 추가 문법(하이라이트·첨자·색·약어·주석·태그·인용·정의 목록·목차·이모지)을 모두 켠다(동작 시험 전용).
const extras = params.has("extras") ? { marks: true, abbr: true, comments: true, tags: true, citations: { narrative: true, bibliography: true }, definitions: true, toc: true, emoji: true, kbd: true, taskStatus: true } : undefined;
const withRefs = (base: typeof DEMO_DOC) =>
  ref
    ? {
        ...base,
        content: [
          ...(base.content ?? []),
          { type: "reference", attrs: { kind: "table-schema", id: "monster" } },
          { type: "reference", attrs: { kind: "table-schema", id: "gone" } },
          { type: "reference", attrs: { kind: "unknown-kind", id: "x" } },
        ],
      }
    : base;
// `?svg=1`: 끝에 예시 SVG 이미지를 붙인다(SVG 테마 맞춤 확인용; `data-md-theme="dark"`를 달면 바뀐다).
const svg = params.has("svg");
const withSvg = (base: typeof DEMO_DOC) =>
  svg
    ? { ...base, content: [...(base.content ?? []), { type: "image", attrs: { id: "demosvg001", hash: SVG_HASH, mime: "image/svg+xml", alt: "SVG 예시", width: 320 } }] }
    : base;
// `?png=1`: 끝에 투명한 PNG 예시를 붙이고, `?backdrop=auto|always`면 `--md-image-backdrop`을 그 값으로 둔다(바탕 깔기 확인용).
const pngSamples = params.has("png");
const backdropMode = params.get("backdrop");
if (backdropMode) document.documentElement.style.setProperty("--md-image-backdrop", backdropMode);
const withPng = (base: typeof DEMO_DOC) =>
  pngSamples
    ? {
        ...base,
        content: [
          ...(base.content ?? []),
          ...(Object.keys(PNG_SAMPLES) as (keyof typeof PNG_SAMPLES)[]).map((kind) => ({ type: "image", attrs: { id: `demopng-${kind}`, hash: PNG_SAMPLES[kind], mime: "image/png", alt: `PNG ${kind}`, width: 240 } })),
        ],
      }
    : base;
const doc = withPng(withSvg(withRefs(raw
  ? {
      ...DEMO_DOC,
      content: [
        ...(DEMO_DOC.content ?? []),
        { type: "raw", attrs: { text: ":::fold{h=1}\n안쪽 줄\n:::" } },
        { type: "paragraph", content: [{ type: "text", text: "앞 " }, { type: "rawInline", attrs: { text: ":postlink[글]{slug=a}" } }, { type: "text", text: " 뒤" }] },
      ],
    }
  : DEMO_DOC)));
const ydoc = collab ? new Y.Doc() : null;
const extensions = createReactExtensions(ydoc, { ports, raw, reference: ref, embed, indent, ...(extras ? { extras } : {}) });
if (ydoc) prosemirrorJSONToYXmlFragment(getSchema(extensions), doc, ydoc.getXmlFragment("default"));

const editor = new Editor({
  extensions,
  ...(ydoc ? {} : { content: doc }),
  editorProps: { attributes: { class: "md-editor", "aria-label": "본문" } },
});

(window as unknown as { __demo: unknown }).__demo = {
  editor,
  ydoc,
  opened,
  /** 동작 시험용: 가짜 표 스키마를 바꾸거나(`null`이면 지움) 알린다. */
  setSchema: (id: string, schema: DemoSchema | null) => {
    if (schema === null) schemas.delete(id);
    else schemas.set(id, schema);
    notifySchema(id);
  },
};

createRoot(document.getElementById("root")!).render(
  <EditorPortsProvider ports={ports}>
    <FixedToolbar editor={editor} />
    <EditorContent editor={editor} />
    <TableToolbar editor={editor} />
    {extras && <SelectionToolbar editor={editor} />}
    <MathEditorHost />
    <FootnoteEditorHost />
  </EditorPortsProvider>,
);
