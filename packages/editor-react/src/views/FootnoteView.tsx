import { type NodeViewProps, NodeViewWrapper } from "@tiptap/react";
import { useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import { collectFootnotes } from "@gogum4/editor-core";
import { type AnchorRect, computeMenuPosition } from "@gogum4/editor-schema/menuPosition";
import { openFootnoteEditor } from "../stores/footnoteEditStore";
import { useEditorStrings } from "../context";

/** 각주 번호 위에 뜨는 내용 미리보기. 브라우저 기본 말풍선(`title`)과 달리 지연이 없고 줄바꿈·긴 글이 읽기 좋게 보인다. */
function FootnotePreview({ anchor, label, text, empty, hint }: { anchor: AnchorRect; label: string | null; text: string; empty: boolean; hint: string }) {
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
      {label !== null && <div className="footnote-preview-label">{label}</div>}
      <div className="footnote-preview-text">{text}</div>
      <div className="footnote-preview-hint">{hint}</div>
    </div>,
    document.body,
  );
}

/**
 * 문장 안의 각주 번호. 번호 글자는 CSS 카운터가 문서 순서대로 붙인다(`.footnote-ref::after`).
 * 누르면(포커스한 채 Enter·Space) 에디터 바깥의 편집 창이 열린다. 마우스를 올리거나 키보드(Tab)로 포커스하면 번호와 내용이 **미리보기 팝오버**로 바로 보인다.
 */
export function FootnoteView({ node, editor, getPos, selected }: NodeViewProps) {
  const strings = useEditorStrings().footnote;
  const text = String(node.attrs.text ?? "");
  const [anchor, setAnchor] = useState<AnchorRect | null>(null);
  // 번호는 CSS 카운터가 그려서 화면 쪽에는 없다 — 열 때 문서 순서로 센다.
  const [number, setNumber] = useState<number | null>(null);
  const show = (element: Element) => {
    const rect = element.getBoundingClientRect();
    const pos = getPos();
    const index = typeof pos === "number" ? collectFootnotes(editor.state.doc).findIndex((note) => note.pos === pos) : -1;
    setNumber(index < 0 ? null : index + 1);
    setAnchor({ left: rect.left, top: rect.top, bottom: rect.bottom });
  };
  const open = () => {
    setAnchor(null);
    const pos = getPos();
    if (typeof pos === "number") openFootnoteEditor(editor, pos);
  };
  return (
    <NodeViewWrapper
      as="sup"
      className={["footnote-ref", selected ? "is-selected" : ""].filter(Boolean).join(" ")}
      data-footnote=""
      aria-label={text === "" ? strings.refEmptyTitle : text}
      contentEditable={false}
      onMouseEnter={(event: React.MouseEvent) => show(event.currentTarget)}
      onMouseLeave={(event: React.MouseEvent) => {
        // 키보드 포커스가 남아 있으면 미리보기를 그대로 둔다.
        if (event.currentTarget !== document.activeElement) setAnchor(null);
      }}
      tabIndex={0}
      role="button"
      aria-haspopup="dialog"
      onFocus={(event: React.FocusEvent) => show(event.currentTarget)}
      onBlur={() => setAnchor(null)}
      onKeyDown={(event: React.KeyboardEvent) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          event.stopPropagation();
          open();
        } else if (event.key === "Escape") {
          setAnchor(null);
        }
      }}
      onClick={(event: React.MouseEvent) => {
        event.preventDefault();
        open();
      }}
    >
      {anchor && <FootnotePreview anchor={anchor} label={number === null ? null : strings.editorLabel(number)} text={text === "" ? strings.refEmptyTitle : text} empty={text === ""} hint={strings.previewHint} />}
    </NodeViewWrapper>
  );
}
