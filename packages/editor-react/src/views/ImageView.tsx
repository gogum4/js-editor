import { type NodeViewProps, NodeViewWrapper } from "@tiptap/react";
import { type ReactNode, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

import {
  IMAGE_WIDTH_PRESETS,
  type ImageAlign,
  imageLayout,
  matchingPreset,
  presetWidth,
  resizedWidth,
  normalizeImageCaption,
} from "@gogum4/editor-schema/imageLayout";
import type { AnchorRect } from "@gogum4/editor-schema/menuPosition";
import { AssetImage } from "./AssetImage";
import { useEditorPorts, useEditorStrings } from "../context";
import { Icon, type IconName } from "../icons/Icon";
import { copyImage, saveImage } from "../lib/imageActions";
import { scrollParentOf } from "../lib/scrollParent";
import { anchorOf, FloatingPanel } from "../parts/FloatingPanel";

const ALIGN_BUTTONS: ReadonlyArray<{ align: ImageAlign; icon: IconName }> = [
  { align: "left", icon: "alignLeft" },
  { align: "center", icon: "alignCenter" },
  { align: "right", icon: "alignRight" },
];

/** 막대가 이미지 위에 들어갈 자리(px). 이미지 윗부분이 스크롤 칸 위에서 이만큼 안쪽에 못 들어오면 막대를 이미지 안쪽 위로 옮긴다. */
const TOOLBAR_ROOM = 56;

/** 확대 보기: 화면 가득 덮는 창. Esc·바깥(어두운 바탕)·닫기 단추로 닫는다. */
function ImageLightbox({ hash, mime, alt, onClose }: { hash: string; mime: string; alt: string; onClose: () => void }) {
  const strings = useEditorStrings().image;
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    closeRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      event.preventDefault();
      event.stopPropagation();
      onClose();
    };
    document.addEventListener("keydown", onKey, true);
    return () => {
      document.removeEventListener("keydown", onKey, true);
      previous?.focus?.();
    };
  }, [onClose]);
  return createPortal(
    <div className="image-lightbox" role="dialog" aria-modal="true" aria-label={alt || strings.lightbox} onMouseDown={(event) => event.target === event.currentTarget && onClose()}>
      <button ref={closeRef} type="button" className="image-lightbox-close" aria-label={strings.closeLightbox} title={strings.closeLightbox} onClick={onClose}>
        <Icon name="close" size={18} />
      </button>
      <AssetImage hash={hash} mime={mime} alt={alt} className="image-lightbox-img" />
    </div>,
    document.body,
  );
}

/**
 * 에디터 안의 이미지 블록. 누르면 블록이 선택되고(Backspace로 지움) 드래그로 옮길 수 있다. 더블클릭하면 크게 본다.
 * 선택하면 **막대**(정렬·너비 프리셋·확대·Alt 편집·복사·저장·삭제)가 뜨고 양쪽 가장자리 세로 가운데에 **알약 모양 크기 손잡이**가 생긴다.
 * 손잡이를 끌면 비율을 지킨 채 너비가 바뀌고(너비만 저장, 높이는 비율대로) 이미지 위에 `px` 배지가 실시간으로 보인다.
 * 끄는 동안은 화면에서만 바꾸고 손을 뗄 때 한 번에 저장한다(되돌리기 한 번에 취소). 막대가 들어갈 위쪽 자리가 모자라면 이미지 안쪽 위로 옮겨 잘리지 않게 한다.
 */
export function ImageView({ node, selected, updateAttributes, deleteNode }: NodeViewProps) {
  const strings = useEditorStrings().image;
  const { assets, notifier } = useEditorPorts();
  const hash = String(node.attrs.hash ?? "");
  const mime = String(node.attrs.mime ?? "");
  const alt = String(node.attrs.alt ?? "");
  const { width, align } = imageLayout(node.attrs);
  const caption = normalizeImageCaption(node.attrs.caption);
  // 입력 중에는 화면 값만 바꾸고 포커스를 잃거나 Enter를 칠 때 저장한다(글자마다 되돌리기 단계가 생기지 않게).
  const [captionDraft, setCaptionDraft] = useState<string | null>(null);
  const commitCaption = () => {
    if (captionDraft === null) return;
    const next = normalizeImageCaption(captionDraft);
    setCaptionDraft(null);
    if (next !== caption) updateAttributes({ caption: next });
  };

  const frameRef = useRef<HTMLDivElement>(null);
  // 끄는 중의 너비(저장 전). 끝나면 null.
  const [draft, setDraft] = useState<number | null>(null);
  const shownWidth = draft ?? width;
  const [lightbox, setLightbox] = useState(false);
  const [altPanel, setAltPanel] = useState<AnchorRect | null>(null);
  const [altDraft, setAltDraft] = useState("");
  const altButtonRef = useRef<HTMLButtonElement>(null);
  /** 막대를 이미지 위에 둘 자리가 모자라 이미지 안쪽 위로 옮겼는가. */
  const [inside, setInside] = useState(false);

  // 선택된 동안 이미지 윗부분이 스크롤 칸의 위쪽에 너무 가까우면 막대를 안쪽으로 옮긴다(스크롤·창 크기에 따라 다시 잰다).
  useLayoutEffect(() => {
    if (!selected) {
      setAltPanel(null);
      return;
    }
    const measure = () => {
      const frame = frameRef.current;
      if (!frame) return;
      const scroller = scrollParentOf(frame);
      const limit = (scroller ? scroller.getBoundingClientRect().top : 0) + TOOLBAR_ROOM;
      setInside(frame.getBoundingClientRect().top < limit);
    };
    measure();
    window.addEventListener("scroll", measure, true);
    window.addEventListener("resize", measure);
    return () => {
      window.removeEventListener("scroll", measure, true);
      window.removeEventListener("resize", measure);
    };
  }, [selected]);

  /** 이미지가 놓일 칸(에디터 본문)의 너비. */
  const containerWidth = () => frameRef.current?.parentElement?.getBoundingClientRect().width ?? 0;
  /** 끄는 동안의 본문 폭(배지의 % 계산). 끌기를 시작할 때 잰다. */
  const dragContainer = useRef(0);

  const startResize = (side: "left" | "right") => (event: React.PointerEvent) => {
    const frame = frameRef.current;
    if (!frame || event.button !== 0) return;
    event.preventDefault();
    event.stopPropagation();
    const startX = event.clientX;
    const startWidth = frame.getBoundingClientRect().width;
    const container = containerWidth();
    dragContainer.current = container;
    let latest = Math.round(startWidth);
    setDraft(latest);
    // 끄는 동안 이미지 블록이 "끌어서 옮기기"로 잡히지 않게 한다.
    const blockDrag = (e: Event) => e.preventDefault();
    document.addEventListener("dragstart", blockDrag, true);

    const move = (e: PointerEvent) => {
      latest = resizedWidth(startWidth, e.clientX - startX, side, align, container);
      setDraft(latest);
    };
    const end = () => {
      window.removeEventListener("pointermove", move);
      window.removeEventListener("pointerup", end);
      window.removeEventListener("pointercancel", end);
      document.removeEventListener("dragstart", blockDrag, true);
      setDraft(null);
      if (latest !== Math.round(startWidth)) updateAttributes({ width: latest });
    };
    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", end);
    window.addEventListener("pointercancel", end);
  };

  const activePreset = matchingPreset(width, containerWidth());

  const run = async (action: () => Promise<void>, ok: string | null, failed: string) => {
    try {
      await action();
      if (ok) notifier.notice(ok);
    } catch {
      notifier.notice(failed);
    }
  };

  const openAlt = (button: HTMLButtonElement) => {
    setAltDraft(alt);
    setAltPanel(anchorOf(button));
  };
  const saveAlt = () => {
    updateAttributes({ alt: altDraft.trim() });
    setAltPanel(null);
  };

  const actionButton = (id: string, icon: IconName, label: string, onClick: () => void, extra?: { buttonRef?: React.Ref<HTMLButtonElement>; pressed?: boolean }): ReactNode => (
    <button key={id} ref={extra?.buttonRef} type="button" title={label} aria-label={label} aria-pressed={extra?.pressed} data-image-action={id} onClick={onClick}>
      <Icon name={icon} size={14} />
    </button>
  );

  return (
    <NodeViewWrapper className={["image-block", selected ? "is-selected" : ""].filter(Boolean).join(" ")} data-image-hash={hash} contentEditable={false}>
      <div
        ref={frameRef}
        className="image-frame"
        data-align={align}
        data-sized={shownWidth !== null ? "true" : undefined}
        data-resizing={draft !== null ? "true" : undefined}
        style={shownWidth !== null ? { width: shownWidth } : undefined}
        onDoubleClick={() => setLightbox(true)}
      >
        <AssetImage hash={hash} mime={mime} alt={alt} />
        {draft !== null && (
          <div className="image-size-badge" aria-live="off">
            {dragContainer.current > 0 ? `${draft}px · ${Math.round((draft / dragContainer.current) * 100)}%` : `${draft}px`}
          </div>
        )}
        {selected && (
          <>
            <div className="image-toolbar" data-placement={inside ? "inside" : "above"} role="toolbar" aria-label={strings.toolbarLabel} onMouseDown={(event) => event.preventDefault()}>
              {ALIGN_BUTTONS.map((button) => (
                <button
                  key={button.align}
                  type="button"
                  title={strings.align[button.align].title}
                  aria-label={strings.align[button.align].label}
                  aria-pressed={align === button.align}
                  data-image-align={button.align}
                  onClick={() => updateAttributes({ textAlign: button.align === "left" ? null : button.align })}
                >
                  <Icon name={button.icon} size={14} />
                </button>
              ))}
              <span className="image-toolbar-sep" aria-hidden="true" />
              {IMAGE_WIDTH_PRESETS.map((percent) => (
                <button
                  key={percent}
                  type="button"
                  title={percent === 100 ? strings.widthFull : strings.widthPercent(percent)}
                  aria-pressed={activePreset === percent}
                  data-image-preset={percent}
                  onClick={() => updateAttributes({ width: presetWidth(percent, containerWidth()) })}
                >
                  {percent}%
                </button>
              ))}
              <button
                type="button"
                title={strings.originalSize}
                aria-pressed={width === null}
                data-image-preset="original"
                onClick={() => updateAttributes({ width: null })}
              >
                {strings.originalShort}
              </button>
              <span className="image-toolbar-sep" aria-hidden="true" />
              {actionButton("zoom", "zoom", strings.actions.zoom, () => setLightbox(true))}
              <button
                ref={altButtonRef}
                type="button"
                className="image-alt-button"
                title={strings.actions.editAlt}
                aria-label={strings.actions.editAlt}
                aria-haspopup="dialog"
                aria-pressed={alt !== ""}
                data-image-action="alt"
                onClick={(event) => (altPanel ? setAltPanel(null) : openAlt(event.currentTarget))}
              >
                Alt
              </button>
              {actionButton("copy", "duplicate", strings.actions.copy, () => void run(() => copyImage(assets, hash, mime), strings.copied, strings.copyFailed))}
              {actionButton("save", "download", strings.actions.save, () => void run(() => saveImage(assets, hash, mime), null, strings.saveFailed))}
              {actionButton("remove", "trash", strings.actions.remove, () => deleteNode())}
            </div>
            {(["left", "right"] as const).map((side) => (
              <div
                key={side}
                className="image-resize-handle"
                data-side={side}
                role="separator"
                aria-orientation="vertical"
                aria-label={side === "left" ? strings.resizeLeft : strings.resizeRight}
                onPointerDown={startResize(side)}
              />
            ))}
          </>
        )}
      </div>
      {altPanel !== null && (
        <FloatingPanel anchor={altPanel} insideRefs={[altButtonRef]} onClose={() => setAltPanel(null)} className="image-alt-panel" role="dialog" label={strings.altLabel}>
          <form
            onSubmit={(event) => {
              event.preventDefault();
              saveAlt();
            }}
          >
            <label>
              <span>{strings.altLabel}</span>
              <input
                autoFocus
                value={altDraft}
                placeholder={strings.altPlaceholder}
                onChange={(event) => setAltDraft(event.target.value)}
                onKeyDown={(event) => {
                  // 입력 칸의 키는 에디터로 가지 않는다. Esc는 패널을 닫는다.
                  event.stopPropagation();
                  if (event.key === "Escape") {
                    event.preventDefault();
                    setAltPanel(null);
                  }
                }}
              />
            </label>
            <button type="submit">{strings.altSave}</button>
          </form>
        </FloatingPanel>
      )}
      {(selected || caption !== null || captionDraft !== null) && (
        <input
          className="image-caption"
          type="text"
          value={captionDraft ?? caption ?? ""}
          placeholder={strings.captionPlaceholder}
          aria-label={strings.captionPlaceholder}
          onChange={(event) => setCaptionDraft(event.target.value)}
          onBlur={commitCaption}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              commitCaption();
              (event.target as HTMLInputElement).blur();
            }
          }}
        />
      )}
      {lightbox && <ImageLightbox hash={hash} mime={mime} alt={alt} onClose={() => setLightbox(false)} />}
    </NodeViewWrapper>
  );
}
