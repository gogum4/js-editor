import { type NodeViewProps, NodeViewContent, NodeViewWrapper } from "@tiptap/react";
import { useEffect, useLayoutEffect, useRef } from "react";
import { useStore } from "zustand";

import { useEditorPorts, useEditorStrings } from "../context";
import { toggleStoreFor } from "../stores/toggleStore";

/** 토글 안 제목 줄(첫 블록)의 세로 가운데에 화살표를 맞춘다(제목이 H1~H3처럼 커도). */
const ARROW_SIZE_REM = 1.4;

/**
 * 토글 블록의 화면: 왼쪽 화살표로 열고 닫는다. 닫으면 제목 줄(첫 문단)만 남기고 나머지는 CSS로 숨긴다.
 * 열린 본문 왼쪽에는 2px 세로 가이드선이 서고, 닫히면 숨은 블록 개수 배지가 보인다.
 * 열림 상태는 문서가 아니라 이 컴퓨터의 설정에 있다(`toggleStore`). 블록 id가 아직 없으면(방금 만든 직후 한순간) 열린 채로 둔다.
 */
export function ToggleView({ node, editor, getPos }: NodeViewProps) {
  const id = typeof node.attrs.id === "string" ? node.attrs.id : null;
  const strings = useEditorStrings().toggle;
  const store = toggleStoreFor(useEditorPorts().keyValue);
  const closed = useStore(store, (s) => id !== null && s.closed.includes(id));
  const load = useStore(store, (s) => s.load);
  const setOpen = useStore(store, (s) => s.setOpen);
  useEffect(() => {
    void load();
  }, [load]);

  const arrowRef = useRef<HTMLButtonElement>(null);
  // 제목 줄이 크거나 줄바꿈되면 높이가 달라지므로, 화살표 위치를 제목 첫 줄 가운데로 다시 잡는다.
  useLayoutEffect(() => {
    const arrow = arrowRef.current;
    const block = arrow?.parentElement;
    const title = block?.querySelector<HTMLElement>(":scope > .toggle-body > [data-node-view-content-react] > :first-child");
    if (!arrow || !block || !title) return;
    const place = () => {
      const lineHeight = parseFloat(getComputedStyle(title).lineHeight);
      const firstLine = Number.isFinite(lineHeight) ? lineHeight : title.offsetHeight;
      const rem = parseFloat(getComputedStyle(document.documentElement).fontSize) || 16;
      const top = title.offsetTop + Math.max(0, (firstLine - ARROW_SIZE_REM * rem) / 2);
      block.style.setProperty("--toggle-arrow-top", `${top}px`);
    };
    place();
    if (typeof ResizeObserver === "undefined") return;
    const observer = new ResizeObserver(place);
    observer.observe(title);
    return () => observer.disconnect();
  }, [node]);

  const hidden = node.childCount - 1;

  const toggle = () => {
    if (id === null) return;
    if (!closed) {
      // 닫으면 숨겨지는 내용 안에 커서가 있을 수 있다. 보이지 않는 곳에 커서가 남지 않게 제목 줄 끝으로 옮긴다.
      const pos = getPos();
      const title = node.firstChild;
      if (typeof pos === "number" && title) {
        const titleEnd = pos + title.nodeSize;
        const { from } = editor.state.selection;
        if (from > titleEnd && from < pos + node.nodeSize) editor.commands.setTextSelection(titleEnd);
      }
    }
    setOpen(id, closed);
  };

  return (
    <NodeViewWrapper className="toggle-block" data-open={closed ? "false" : "true"} data-has-body={hidden > 0 ? "true" : undefined}>
      <button
        ref={arrowRef}
        type="button"
        contentEditable={false}
        className="toggle-arrow"
        aria-expanded={!closed}
        aria-label={closed ? strings.expandLabel : strings.collapseLabel}
        title={closed ? strings.expandTitle : strings.collapseTitle}
        onMouseDown={(event) => event.preventDefault()}
        onClick={toggle}
      >
        ▸
      </button>
      {closed && hidden > 0 && (
        <span className="toggle-count" contentEditable={false}>
          {strings.hiddenCount(hidden)}
        </span>
      )}
      <NodeViewContent className="toggle-body" />
    </NodeViewWrapper>
  );
}
