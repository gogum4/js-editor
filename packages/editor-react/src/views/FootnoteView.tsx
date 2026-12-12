import { type NodeViewProps, NodeViewWrapper } from "@tiptap/react";
import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { type AnchorRect, computeMenuPosition } from "@gogum4/editor-schema/menuPosition";
import { openFootnoteEditor } from "../stores/footnoteEditStore";
import { useEditorStrings } from "../context";

/** 각주 번호 위에 뜨는 내용 미리보기. 브라우저 기본 말풍선(`title`)과 달리 지연이 없고 줄바꿈·긴 글이 읽기 좋게 보인다. */
function FootnotePreview({ anchor, text, empty, hint }: { anchor: AnchorRect; text: string; empty: boolean; hint: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [position, setPosition] = useState<{ top: number; left: number } | null>(null);
  useLayoutEffect(() => {
    const element = ref.current;
    const { width, height } = element?.getBoundingClientRect() ?? { width: 0, height: 0 };
    const next = computeMenuPosition(anchor, { width, height }, { width: window.innerWidth, height: window.innerHeight }, 6);
    setPosition({ top: next.top, left: next.left });
  }, [anchor, text]);
  return createPortal(
    <div ref={ref} className="footnote-preview" role="tooltip" data-empty={empty ? "true" : undefined} style={position ?? { top: anchor.bottom + 6, left: anchor.left, visibility: "hidden" }}>
      <div className="footnote-preview-text">{text}</div>
      <div className="footnote-preview-hint">{hint}</div>
    </div>,
    document.body,
  );
}

/**
 * 문장 안의 각주 번호. 번호 글자는 CSS 카운터가 문서 순서대로 붙인다(`.footnote-ref::after`).
 * 누르면 에디터 바깥의 편집 창이 열린다. 마우스를 올리거나 키보드로 포커스하면 내용이 **미리보기 팝오버**로 바로 보인다.
 */
export function FootnoteView({ node, editor, getPos, selected }: NodeViewProps) {
  const strings = useEditorStrings().footnote;
  const text = String(node.attrs.text ?? "");
  const [anchor, setAnchor] = useState<AnchorRect | null>(null);
  const show = (element: Element) => {
    const rect = element.getBoundingClientRect();
    setAnchor({ left: rect.left, top: rect.top, bottom: rect.bottom });
  };
  return (
    <NodeViewWrapper
      as="sup"
      className={["footnote-ref", selected ? "is-selected" : ""].filter(Boolean).join(" ")}
      data-footnote=""
      aria-label={text === "" ? strings.refEmptyTitle : text}
      contentEditable={false}
      onMouseEnter={(event: React.MouseEvent) => show(event.currentTarget)}
      onMouseLeave={() => setAnchor(null)}
      onClick={(event: React.MouseEvent) => {
        event.preventDefault();
        setAnchor(null);
        const pos = getPos();
        if (typeof pos === "number") openFootnoteEditor(editor, pos);
      }}
    >
      {anchor && <FootnotePreview anchor={anchor} text={text === "" ? strings.refEmptyTitle : text} empty={text === ""} hint={strings.previewHint} />}
    </NodeViewWrapper>
  );
}
