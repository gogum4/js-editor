import type { Editor } from "@tiptap/core";
import { useEffect, useRef, useState } from "react";

import { useEditorStrings } from "../context";
import { Icon } from "../icons/Icon";
import { normalizeHref } from "../lib/href";
import { chainOf } from "./chain";

/**
 * 링크 주소 입력 폼: 적용(빈 칸이면 해제)·열기(↗)·복사·해제 단추와 주소 검증 안내. 복사는 이미 걸린 링크가 있을 때만 보이고 1.5초 동안 ✓로 알린다.
 * `javascript:` 같은 프로토콜이나 주소가 아닌 글은 적용하지 않고 안내를 보인다. 끝나면(적용·해제·Esc) `onDone`이 불린다.
 */
export function LinkForm({ editor, onDone }: { editor: Editor; onDone: () => void }) {
  const strings = useEditorStrings().selection;
  const existing = (editor.getAttributes("link").href as string | undefined) ?? "";
  const [text, setText] = useState(existing);
  const [invalid, setInvalid] = useState(false);
  const linked = editor.isActive("link");
  const parsed = normalizeHref(text);
  const [copyState, setCopyState] = useState<"idle" | "copied" | "failed">("idle");
  const resetTimer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(resetTimer.current), []);

  // 지금 걸린 링크 주소(입력 칸에서 고치는 중인 글이 아니다)를 복사한다.
  const copy = async () => {
    try {
      await navigator.clipboard.writeText(existing);
      setCopyState("copied");
    } catch (error) {
      console.warn("링크를 복사하지 못했어요", error);
      setCopyState("failed");
    }
    window.clearTimeout(resetTimer.current);
    resetTimer.current = window.setTimeout(() => setCopyState("idle"), 1500);
  };
  const copyLabel = copyState === "copied" ? strings.linkCopied : copyState === "failed" ? strings.linkCopyFailed : strings.copyLink;

  const remove = () => {
    chainOf(editor).extendMarkRange!("link").unsetLink!().run();
    onDone();
  };

  return (
    <form
      className="selection-toolbar-panel selection-toolbar-form"
      data-panel-body="link"
      onSubmit={(event) => {
        event.preventDefault();
        const value = text.trim();
        if (value === "") return remove();
        if (!parsed.ok) return setInvalid(true);
        chainOf(editor).extendMarkRange!("link").setLink!({ href: parsed.href }).run();
        onDone();
      }}
    >
      <div className="selection-toolbar-form-row">
        <input
          autoFocus
          value={text}
          onChange={(event) => {
            setText(event.target.value);
            setInvalid(false);
          }}
          placeholder={strings.linkPlaceholder}
          aria-label={strings.link}
          aria-invalid={invalid}
          aria-describedby={invalid ? "md-link-hint" : undefined}
          onKeyDown={(event) => {
            event.stopPropagation();
            if (event.key === "Escape") {
              event.preventDefault();
              onDone();
            }
          }}
        />
        <button type="submit" title={strings.apply} aria-label={strings.apply}>
          <Icon name="check" />
        </button>
        <button
          type="button"
          title={strings.openLink}
          aria-label={strings.openLink}
          data-action="open-link"
          disabled={!parsed.ok}
          onClick={() => parsed.ok && window.open(parsed.href, "_blank", "noopener,noreferrer")}
        >
          <Icon name="external" />
        </button>
        {linked && existing !== "" && (
          <button type="button" title={copyLabel} aria-label={copyLabel} data-action="copy-link" data-state={copyState} onClick={() => void copy()}>
            <Icon name={copyState === "copied" ? "check" : "copy"} />
          </button>
        )}
        {linked && (
          <button type="button" title={strings.remove} aria-label={strings.remove} data-action="remove-link" onClick={remove}>
            <Icon name="linkOff" />
          </button>
        )}
      </div>
      {invalid && (
        <p id="md-link-hint" role="alert" className="selection-toolbar-hint">
          {strings.linkInvalid}
        </p>
      )}
    </form>
  );
}
