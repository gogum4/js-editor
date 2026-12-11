import type { Editor } from "@tiptap/core";
import { useState } from "react";

import { useEditorStrings } from "../context";
import { Icon } from "../icons/Icon";
import { normalizeHref } from "../lib/href";
import { chainOf } from "./chain";

/**
 * 링크 주소 입력 폼: 적용(빈 칸이면 해제)·해제·열기(↗) 단추와 주소 검증 안내.
 * `javascript:` 같은 프로토콜이나 주소가 아닌 글은 적용하지 않고 안내를 보인다. 끝나면(적용·해제·Esc) `onDone`이 불린다.
 */
export function LinkForm({ editor, onDone }: { editor: Editor; onDone: () => void }) {
  const strings = useEditorStrings().selection;
  const existing = (editor.getAttributes("link").href as string | undefined) ?? "";
  const [text, setText] = useState(existing);
  const [invalid, setInvalid] = useState(false);
  const linked = editor.isActive("link");
  const parsed = normalizeHref(text);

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
