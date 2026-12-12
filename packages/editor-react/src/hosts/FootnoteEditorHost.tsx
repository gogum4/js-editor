import { useLayoutEffect, useRef } from "react";

import { computeMenuPosition } from "@gogum4/editor-schema/menuPosition";
import { type FootnoteEditState, setFootnoteText } from "@gogum4/editor-core";
import { closeFootnoteEditor, useFootnoteEditStore } from "../stores/footnoteEditStore";
import { useEditorStrings } from "../context";
import { Icon } from "../icons/Icon";
import { useOutsidePointer } from "../parts/useOutsidePointer";

/**
 * 각주 내용을 고치는 작은 창 (앱 전체에서 하나). Enter 또는 **카드 바깥을 누르면** 저장(카드 안을 누르거나 스크롤해도 닫히지 않는다), Shift+Enter는 줄바꿈, Esc는 취소.
 * 아래 줄은 `[삭제] … [취소] [저장]`.
 * 내용을 비우고 확정하면 각주가 지워지고, 방금 만든 각주를 Esc로 닫아도 지워진다. **한글 조합 중의 Enter·Esc는 입력기의 키라서 무시한다.**
 */
export function FootnoteEditorHost() {
  const edit = useFootnoteEditStore((s) => s.edit);
  return edit ? <FootnoteEditor key={`${edit.pos}:${edit.original}`} edit={edit} /> : null;
}

function FootnoteEditor({ edit }: { edit: FootnoteEditState }) {
  const strings = useEditorStrings().footnote;
  const cardRef = useRef<HTMLDivElement>(null);
  const areaRef = useRef<HTMLTextAreaElement>(null);
  // 확정·취소는 한 번만 일어난다(Enter 뒤에 이어지는 blur로 두 번 저장되지 않게).
  const finished = useRef(false);

  useLayoutEffect(() => {
    const card = cardRef.current;
    if (!card) return;
    const { width, height } = card.getBoundingClientRect();
    const position = computeMenuPosition(edit.rect, { width, height }, { width: window.innerWidth, height: window.innerHeight });
    card.style.left = `${position.left}px`;
    card.style.top = `${position.top}px`;
    card.style.visibility = "visible";
    areaRef.current?.focus();
    areaRef.current?.setSelectionRange(areaRef.current.value.length, areaRef.current.value.length);
  }, [edit]);

  const finish = (apply: () => void) => {
    if (finished.current) return;
    finished.current = true;
    apply();
    closeFootnoteEditor();
    edit.editor.commands.focus();
  };

  const commit = (value: string) => finish(() => void setFootnoteText(edit.editor, edit.pos, value));
  // 방금 만든(내용이 빈) 각주를 취소하면 지운다. 이미 내용이 있던 각주는 그대로 둔다.
  const cancel = () => finish(() => void (edit.original === "" ? setFootnoteText(edit.editor, edit.pos, "") : undefined));
  const remove = () => finish(() => void setFootnoteText(edit.editor, edit.pos, ""));
  // 카드 바깥을 누르면 저장한다(카드 안의 단추·스크롤은 바깥이 아니다).
  useOutsidePointer(cardRef, () => commit(areaRef.current?.value ?? edit.original));

  return (
    <div
      ref={cardRef}
      role="dialog"
      aria-label={strings.editorLabel(edit.number)}
      data-testid="footnote-editor"
      style={{ position: "fixed", left: 0, top: 0, width: "min(320px, calc(100vw - 16px))", zIndex: 70, visibility: "hidden" }}
      className="md-card"
    >
      <div className="md-card-head">
        <p className="md-card-title">{strings.editorLabel(edit.number)}</p>
        <button type="button" className="md-card-close" aria-label={strings.close} title={strings.close} onMouseDown={(e) => e.preventDefault()} onClick={() => commit(areaRef.current?.value ?? edit.original)}>
          <Icon name="close" size={14} />
        </button>
      </div>
      <textarea
        ref={areaRef}
        defaultValue={edit.original}
        rows={3}
        maxLength={2000}
        placeholder={strings.editorPlaceholder}
        aria-label={strings.editorPlaceholder}
        onKeyDown={(e) => {
          if (e.nativeEvent.isComposing || e.keyCode === 229) return;
          if (e.key === "Enter" && !e.shiftKey) {
            e.preventDefault();
            commit(e.currentTarget.value);
          } else if (e.key === "Escape") {
            e.preventDefault();
            cancel();
          }
        }}
        className="md-card-textarea"
      />
      <p className="md-card-hint">{strings.editorHint}</p>
      <div className="md-card-footer">
        <button
          type="button"
          // 눌러도 입력창의 포커스가 빠지지 않게 mousedown을 막는다.
          onMouseDown={(e) => e.preventDefault()}
          onClick={remove}
          className="md-card-delete"
        >
          {strings.delete}
        </button>
        <div className="md-card-actions">
          <button type="button" className="md-card-btn" onMouseDown={(e) => e.preventDefault()} onClick={cancel}>
            {strings.cancel}
          </button>
          <button type="button" className="md-card-btn is-primary" data-footnote-save onMouseDown={(e) => e.preventDefault()} onClick={() => commit(areaRef.current?.value ?? edit.original)}>
            {strings.save}
          </button>
        </div>
      </div>
    </div>
  );
}
