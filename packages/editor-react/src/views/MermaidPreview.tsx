import { useEffect, useRef, useState } from "react";

import { type MermaidResult, type MermaidTheme, peekMermaid, renderMermaid } from "@gogum4/editor-core";
import { copySvgText } from "../lib/svgExport";
import { MermaidViewer } from "./MermaidViewer";
import { PreviewActions } from "./PreviewActions";
import { useDarkTheme } from "./useDarkTheme";
import { useEditorStrings } from "../context";

/** 입력이 멈춘 뒤 이만큼 지나야 다시 그린다. 타이핑하는 동안 문법이 계속 틀려 있는 것을 보여 주지 않으려는 것. */
const RENDER_DELAY_MS = 400;

/**
 * `mermaid` 코드 블록 아래에 보이는 그림. 소스가 바뀌면 잠시 뒤 다시 그린다.
 * 마우스를 올리면 오른쪽 위에 동작 알약(크게 보기 · SVG 복사 · 코드 접기/보기)이 뜬다. 코드 접기는 코드 블록 쪽 상태라 `codeHidden`·`onToggleCode`로 받는다.
 */
export function MermaidPreview(props: { source: string; codeHidden?: boolean; onToggleCode?: () => void }) {
  // 어두운 테마인지 읽으려면 DOM 위치가 필요하다 — 박스를 만들지 않는 래퍼(display: contents)를 기준점으로 둔다.
  const hostRef = useRef<HTMLDivElement>(null);
  const dark = useDarkTheme(hostRef);
  return (
    <div ref={hostRef} className="preview-host">
      <MermaidPreviewBody {...props} theme={dark ? "dark" : "default"} />
    </div>
  );
}

function MermaidPreviewBody({ source, codeHidden, onToggleCode, theme }: { source: string; codeHidden?: boolean; onToggleCode?: () => void; theme: MermaidTheme }) {
  const strings = useEditorStrings();
  // 이미 그려 둔 그림이면 처음부터 보인다(페이지를 다시 열 때 기다리지 않는다).
  const [result, setResult] = useState<MermaidResult | null>(() => peekMermaid(source, theme));
  // 보기 창에서 반대 테마 배경을 고를 때 쓰는 그림(창을 열 때 그린다).
  const [alt, setAlt] = useState<MermaidResult | null>(null);
  const otherTheme: MermaidTheme = theme === "dark" ? "default" : "dark";
  const rendered = useRef(false);
  const [viewing, setViewing] = useState(false);
  const empty = source.trim().length === 0;

  useEffect(() => {
    if (empty) return;
    let stale = false;
    // 처음 그릴 때는 기다리지 않는다. 지연은 타이핑으로 소스가 바뀔 때만 둔다(문법이 틀려 있는 중간 상태를 보여 주지 않으려는 것).
    const delay = rendered.current ? RENDER_DELAY_MS : 0;
    rendered.current = true;
    const timer = window.setTimeout(() => {
      void renderMermaid(source, theme).then((next) => {
        if (!stale) setResult(next);
      });
    }, delay);
    return () => {
      stale = true;
      window.clearTimeout(timer);
    };
  }, [source, empty, theme]);

  useEffect(() => {
    if (!viewing || empty) return;
    let stale = false;
    void renderMermaid(source, otherTheme).then((next) => {
      if (!stale) setAlt(next);
    });
    return () => {
      stale = true;
    };
  }, [viewing, source, empty, otherTheme]);

  // 그림이 없어지면(비었거나 문법 오류) 열려 있던 보기 창도 닫는다. 나중에 그림이 돌아와도 저절로 열리지 않게.
  const failed = result !== null && !result.ok;
  useEffect(() => {
    if (empty || failed) setViewing(false);
  }, [empty, failed]);

  // 이 영역은 편집 대상이 아니다(`contentEditable={false}`).
  if (empty) {
    return (
      <div className="mermaid-preview mermaid-empty" contentEditable={false}>
        {strings.mermaid.empty}
      </div>
    );
  }
  if (!result) {
    return (
      <div className="mermaid-preview mermaid-empty" contentEditable={false}>
        {strings.mermaid.loading}
      </div>
    );
  }
  if (!result.ok) {
    return (
      <div className="mermaid-preview mermaid-error" contentEditable={false} role="alert">
        <strong>{strings.mermaid.syntaxError}</strong>
        <pre>{result.error || strings.mermaid.emptyError}</pre>
      </div>
    );
  }
  // 그림을 누르면(또는 Enter·Space) 화면 전체의 보기 창이 열린다.
  // svg는 mermaid가 `securityLevel: "strict"`로 걸러 낸 결과다.
  return (
    <div className="preview-frame" contentEditable={false}>
      <div
        className="mermaid-preview mermaid-clickable"
        contentEditable={false}
        role="button"
        tabIndex={0}
        title={strings.mermaid.enlargeTitle}
        aria-label={strings.mermaid.enlargeLabel}
        onClick={() => setViewing(true)}
        onKeyDown={(event) => {
          if (event.key === "Enter" || event.key === " ") {
            event.preventDefault();
            setViewing(true);
          }
        }}
        dangerouslySetInnerHTML={{ __html: result.svg }}
      />
      <PreviewActions
        label={strings.mermaid.preview.actions}
        doneLabel={strings.mermaid.preview.copied}
        failedLabel={strings.mermaid.preview.copyFailed}
        actions={[
          { key: "enlarge", label: strings.mermaid.preview.enlarge, icon: "zoom", silent: true, onClick: () => setViewing(true) },
          { key: "copy", label: strings.mermaid.preview.copySvg, icon: "duplicate", onClick: () => copySvgText(result.svg) },
          ...(onToggleCode ? [{ key: "code", label: codeHidden ? strings.mermaid.preview.showCode : strings.mermaid.preview.hideCode, icon: "code" as const, pressed: !!codeHidden, onClick: onToggleCode }] : []),
        ]}
      />
      {viewing && <MermaidViewer svg={result.svg} tone={theme === "dark" ? "dark" : "light"} altSvg={alt?.ok ? alt.svg : undefined} onClose={() => setViewing(false)} />}
    </div>
  );
}
