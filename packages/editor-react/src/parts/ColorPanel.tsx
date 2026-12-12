import type { Editor } from "@tiptap/core";

import { BACKGROUND_COLOR_PALETTE, TEXT_COLOR_PALETTE } from "@gogum4/editor-schema/extras";
import { useEditorStrings } from "../context";
import { Icon } from "../icons/Icon";
import { chainOf } from "./chain";

/** 지금 커서·선택에 걸린 색(없으면 null). */
function currentColor(editor: Editor, mark: "textColor" | "backgroundColor"): string | null {
  const value = editor.getAttributes(mark).color;
  return typeof value === "string" ? value : null;
}

/**
 * 글자색·배경색 고르기. 글자색은 색이 입혀진 `A` 칩, 배경색은 색이 채워진 원형 칩으로 구분하고,
 * 지금 걸린 색에는 강조 링과 `aria-pressed`를 단다. 색을 고르면 `onApplied`가 불린다(패널을 닫는 데 쓴다).
 */
export function ColorPanel({ editor, onApplied }: { editor: Editor; onApplied?: () => void }) {
  const strings = useEditorStrings().selection;
  const apply = (kind: "text" | "background", color: string | null) => {
    const chain = chainOf(editor);
    if (kind === "text") (color === null ? chain.unsetTextColor!() : chain.setTextColor!(color)).run();
    else (color === null ? chain.unsetBackgroundColor!() : chain.setBackgroundColor!(color)).run();
    onApplied?.();
  };
  const groups = [
    { kind: "text" as const, label: strings.textColor, palette: TEXT_COLOR_PALETTE, current: currentColor(editor, "textColor") },
    { kind: "background" as const, label: strings.backgroundColor, palette: BACKGROUND_COLOR_PALETTE, current: currentColor(editor, "backgroundColor") },
  ];

  return (
    <div className="selection-toolbar-panel" data-panel-body="color">
      {groups.map(({ kind, label, palette, current }) => (
        <div key={kind} className="selection-toolbar-swatches" role="group" aria-label={label}>
          <span className="selection-toolbar-label">{label}</span>
          {Object.entries(palette).map(([name, value]) => {
            const title = `${label} · ${strings.colors[name] ?? name}`;
            const selected = current === value;
            return (
              <button
                key={name}
                type="button"
                className={`selection-toolbar-swatch is-${kind}${selected ? " is-current" : ""}`}
                title={title}
                aria-label={title}
                aria-pressed={selected}
                data-color={name}
                data-kind={kind}
                style={kind === "text" ? { color: value } : { background: value }}
                onClick={() => apply(kind, value)}
              >
                {kind === "text" ? "A" : null}
              </button>
            );
          })}
          <button
            type="button"
            className="selection-toolbar-clear"
            title={`${label} · ${strings.clearColor}`}
            aria-label={`${label} · ${strings.clearColor}`}
            data-kind={kind}
            data-color="none"
            onClick={() => apply(kind, null)}
          >
            <Icon name="close" size={12} />
          </button>
        </div>
      ))}
    </div>
  );
}
