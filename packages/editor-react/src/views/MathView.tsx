import { type NodeViewProps, NodeViewWrapper } from "@tiptap/react";

import { useMathHtml } from "../hooks/useMathHtml";
import { openMathEditor } from "../stores/mathEditStore";
import { useEditorStrings } from "../context";

/** 수식을 그린 HTML 또는 자리표시·오류. 인라인과 블록이 함께 쓴다. */
function MathBody({ latex, display, result }: { latex: string; display: boolean; result: { html: string | null; error: string | null } }) {
  const strings = useEditorStrings();
  const { html, error } = result;
  if (latex.trim() === "") return <span className="math-placeholder">{strings.math.placeholder}</span>;
  if (html === null) return <span className="math-placeholder">…</span>;
  return (
    <>
      <span className="math-rendered" dangerouslySetInnerHTML={{ __html: html }} />
      {error && (
        <span className="math-error" role="note">
          {display ? ` ${error}` : ""}
        </span>
      )}
    </>
  );
}

/**
 * 문장 안의 수식(`$x^2$`). 누르면 에디터 바깥의 편집 창이 열린다.
 * 식에 오류가 있으면 점선 밑줄(`has-error`)이 그어지고, 올리면 오류 메시지가 말풍선으로 보인다(누르면 편집 창이 오류를 보여 준다).
 */
export function MathInlineView({ node, editor, getPos, selected }: NodeViewProps) {
  const strings = useEditorStrings().math;
  const latex = String(node.attrs.latex ?? "");
  const result = useMathHtml(latex, false);
  const { error } = result;
  return (
    <NodeViewWrapper
      as="span"
      className={["math-inline", selected ? "is-selected" : "", error ? "has-error" : ""].filter(Boolean).join(" ")}
      data-math-inline=""
      data-math-error={error ? "true" : undefined}
      title={error ? `${strings.errorPrefix}${error}` : latex}
      contentEditable={false}
      onClick={(event: React.MouseEvent) => {
        event.preventDefault();
        const pos = getPos();
        if (typeof pos === "number") openMathEditor(editor, pos);
      }}
    >
      <MathBody latex={latex} display={false} result={result} />
    </NodeViewWrapper>
  );
}

/** 한 줄을 차지하는 큰 수식(`$$ … $$`). 누르면 편집 창이 열린다. */
export function MathBlockView({ node, editor, getPos, selected }: NodeViewProps) {
  const latex = String(node.attrs.latex ?? "");
  const result = useMathHtml(latex, true);
  return (
    <NodeViewWrapper
      className={["math-block", selected ? "is-selected" : ""].filter(Boolean).join(" ")}
      data-math-block=""
      contentEditable={false}
      onClick={(event: React.MouseEvent) => {
        event.preventDefault();
        const pos = getPos();
        if (typeof pos === "number") openMathEditor(editor, pos);
      }}
    >
      <MathBody latex={latex} display result={result} />
    </NodeViewWrapper>
  );
}
