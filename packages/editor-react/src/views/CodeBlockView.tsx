import { type NodeViewProps, NodeViewContent, NodeViewWrapper } from "@tiptap/react";
import { useEffect, useRef, useState } from "react";

import { normalizeCodeMeta, parseCodeMeta, withLineNumbers } from "@gogum4/editor-schema/codeMeta";
import { resolveLanguage } from "@gogum4/editor-schema/codeLanguages";
import { isMermaidLanguage } from "@gogum4/editor-core";
import { isAbcLanguage } from "@gogum4/editor-schema/abc";
import { isPlotLanguage } from "@gogum4/editor-schema/plot";
import { AbcPreview } from "./AbcPreview";
import { LanguagePicker } from "./LanguagePicker";
import { MermaidPreview } from "./MermaidPreview";
import { PlotPreview } from "./PlotPreview";
import { useEditorStrings } from "../context";
import { Icon } from "../icons/Icon";

type CopyState = "idle" | "copied" | "failed";

/**
 * 코드 블록 한 개의 화면: 위쪽 막대에 언어 선택·제목(파일명)·강조 줄 배지·보기 전환(줄 번호·들여쓰기 가이드·줄바꿈)·복사, 아래에 코드.
 * 줄 번호와 강조 줄(`{2,4}`)은 `meta`를 읽어 **편집 중에도 실시간으로** 그린다(코드 줄 수는 글에서 센다).
 * 줄 번호·강조 띠는 줄 높이가 같다는 전제로 자리를 정하므로, **줄바꿈을 켜면 숨긴다**(보기 전용 설정이라 문서·저장에는 영향이 없다).
 */
export function CodeBlockView({ editor, node, getPos, updateAttributes }: NodeViewProps) {
  const strings = useEditorStrings();
  const attrLanguage = (node.attrs.language as string | null) ?? null;
  // 저장된 값이 별칭(ts)이어도 목록에는 정식 이름(typescript)으로 보인다. 모르는 이름은 그대로 보여 준다.
  const shown = resolveLanguage(attrLanguage) ?? (attrLanguage?.trim() ? attrLanguage : null);

  const isMermaid = isMermaidLanguage(attrLanguage);
  const isPlot = isPlotLanguage(attrLanguage);
  const isAbc = isAbcLanguage(attrLanguage);
  const hasPreview = isMermaid || isPlot || isAbc;
  // 그림이 있는 블록(mermaid·plot·abc)에서만 쓰는 것: 코드를 접고 그림만 볼 수 있다. 접어도 코드는 그대로 남아 있다.
  const [codeHidden, setCodeHidden] = useState(false);

  const meta = (node.attrs.meta as string | null) ?? "";
  // 입력 중에는 화면 값만 바꾸고, 포커스를 잃거나 Enter를 칠 때 문서에 저장한다(글자마다 되돌리기 단계가 생기지 않게).
  const [metaDraft, setMetaDraft] = useState<string | null>(null);
  const commitMeta = () => {
    if (metaDraft === null) return;
    const next = normalizeCodeMeta(metaDraft);
    setMetaDraft(null);
    if (next !== normalizeCodeMeta(meta)) updateAttributes({ meta: next });
  };

  const parsed = parseCodeMeta(meta);
  const [wrap, setWrap] = useState(false);
  const [guides, setGuides] = useState(false);
  const lineCount = node.textContent.split("\n").length;
  const showGutter = parsed.showLineNumbers && !wrap;
  const bands = wrap ? [] : parsed.lines.filter((line) => line <= lineCount);

  const [copyState, setCopyState] = useState<CopyState>("idle");
  const resetTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(resetTimer.current), []);

  const replaceCodeText = (next: string) => {
    if (!editor.isEditable) return;
    const pos = getPos();
    if (typeof pos !== "number") return;
    const from = pos + 1;
    const to = pos + 1 + node.content.size;
    const tr = editor.state.tr;
    if (next.length > 0) tr.replaceWith(from, to, editor.state.schema.text(next));
    else tr.delete(from, to);
    editor.view.dispatch(tr);
  };

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(node.textContent);
      setCopyState("copied");
    } catch (error) {
      console.warn("코드를 복사하지 못했어요", error);
      setCopyState("failed");
    }
    window.clearTimeout(resetTimer.current);
    resetTimer.current = window.setTimeout(() => setCopyState("idle"), 1500);
  };

  return (
    <NodeViewWrapper className="code-block" data-wrap={wrap ? "" : undefined} data-guides={guides ? "" : undefined}>
      {/* 이 막대는 편집 대상이 아니다. 누를 때 에디터의 선택이 옮겨 가지 않게 mousedown을 막는다. */}
      <div className="code-block-bar" contentEditable={false}>
        <LanguagePicker value={shown} onChange={(language) => updateAttributes({ language })} />
        {parsed.title !== null && (
          <span className="code-block-title" title={strings.codeBlock.titleLabel}>
            {parsed.title}
          </span>
        )}
        {bands.length > 0 && <span className="code-block-badge">{strings.codeBlock.highlighted(bands.length)}</span>}
        <input
          className="code-block-meta"
          data-filled={(metaDraft ?? meta) !== "" ? "" : undefined}
          type="text"
          value={metaDraft ?? meta}
          placeholder={strings.codeBlock.metaPlaceholder}
          aria-label={strings.codeBlock.metaLabel}
          spellCheck={false}
          onChange={(event) => setMetaDraft(event.target.value)}
          onBlur={commitMeta}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              commitMeta();
              (event.target as HTMLInputElement).blur();
            }
          }}
        />
        <div className="code-block-actions">
          {hasPreview && (
            <button
              type="button"
              className="code-block-toggle"
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => setCodeHidden((hidden) => !hidden)}
            >
              {codeHidden ? strings.codeBlock.show : strings.codeBlock.hide}
            </button>
          )}
          <button
            type="button"
            className="code-block-tool"
            data-code-tool="lines"
            aria-pressed={parsed.showLineNumbers}
            aria-label={strings.codeBlock.lineNumbers}
            title={strings.codeBlock.lineNumbers}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => updateAttributes({ meta: withLineNumbers(meta, !parsed.showLineNumbers) })}
          >
            <Icon name="orderedList" size={14} />
          </button>
          <button
            type="button"
            className="code-block-tool"
            data-code-tool="guides"
            aria-pressed={guides}
            aria-label={strings.codeBlock.tabGuide}
            title={strings.codeBlock.tabGuide}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setGuides((on) => !on)}
          >
            <Icon name="tabGuide" size={14} />
          </button>
          <button
            type="button"
            className="code-block-tool"
            data-code-tool="wrap"
            aria-pressed={wrap}
            aria-label={strings.codeBlock.wrap}
            title={parsed.showLineNumbers || parsed.lines.length > 0 ? `${strings.codeBlock.wrap} · ${strings.codeBlock.wrapNote}` : strings.codeBlock.wrap}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => setWrap((on) => !on)}
          >
            <Icon name="wrap" size={14} />
          </button>
          <button
            type="button"
            className="code-block-copy"
            data-state={copyState}
            onMouseDown={(event) => event.preventDefault()}
            onClick={() => void copy()}
          >
            {copyState === "copied" && <Icon name="check" size={13} />}
            <span aria-live="polite">{copyState === "copied" ? strings.codeBlock.copied : copyState === "failed" ? strings.codeBlock.copyFailed : strings.codeBlock.copy}</span>
          </button>
        </div>
      </div>
      {/* 코드를 접어도 NodeViewContent는 그대로 두어야 문서 내용이 유지된다. 화면에서만 숨긴다. */}
      <pre hidden={hasPreview && codeHidden} data-line-numbers={showGutter ? "" : undefined}>
        {/* 강조 줄 띠와 줄 번호 칸: 편집 대상이 아니다(글 뒤·옆에 그리기만 한다). */}
        {bands.map((line) => (
          <span key={line} className="code-hl" aria-hidden="true" contentEditable={false} style={{ top: `calc(var(--md-code-pad, 0.3rem) + ${line - 1} * var(--md-code-line, 1.4rem))` }} />
        ))}
        {showGutter && (
          <span className="code-lines" aria-hidden="true" contentEditable={false}>
            {Array.from({ length: lineCount }, (_, i) => i + 1).join("\n")}
          </span>
        )}
        <NodeViewContent<"code"> as="code" style={{ whiteSpace: wrap ? "pre-wrap" : "pre" }} />
      </pre>
      {isMermaid && <MermaidPreview source={node.textContent} codeHidden={codeHidden} onToggleCode={() => setCodeHidden((hidden) => !hidden)} />}
      {isPlot && <PlotPreview source={node.textContent} />}
      {isAbc && (
        <AbcPreview
          source={node.textContent}
          codeHidden={codeHidden}
          onToggleCode={() => setCodeHidden((hidden) => !hidden)}
          onChangeSource={editor.isEditable ? replaceCodeText : undefined}
        />
      )}
    </NodeViewWrapper>
  );
}
