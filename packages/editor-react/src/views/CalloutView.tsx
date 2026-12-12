import { type NodeViewProps, NodeViewContent, NodeViewWrapper } from "@tiptap/react";
import { useEffect, useRef, useState } from "react";

import {
  CALLOUT_COLORS,
  CALLOUT_SVG_ICON_NAMES,
  CALLOUT_TITLE_MAX,
  CALLOUT_TYPES,
  type CalloutColor,
  type CalloutType,
  calloutMeta,
  normalizeCalloutColor,
  normalizeCalloutFold,
  normalizeCalloutIcon,
  normalizeCalloutTitle,
  normalizeCalloutType,
  resolveCalloutIcon,
  type ResolvedCalloutIcon,
} from "@gogum4/editor-schema/callout";
import { useEditorPorts, useEditorStrings } from "../context";
import { Icon } from "../icons/Icon";
import { type AnchorRect } from "@gogum4/editor-schema/menuPosition";
import { anchorOf, FloatingPanel } from "../parts/FloatingPanel";

/** 콜아웃 아이콘 한 개: 내장 벡터는 `currentColor` 선 아이콘, 나머지는 글자(이모지). */
function CalloutGlyph({ icon, size = 16 }: { icon: ResolvedCalloutIcon; size?: number }) {
  if (icon.kind === "text") return <>{icon.text}</>;
  return (
    <svg className="callout-svg" viewBox="0 0 24 24" width={size} height={size} fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden focusable="false">
      {icon.paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  );
}

/**
 * 콜아웃 한 개의 화면: 왼쪽 틴트 아이콘 배지(누르면 꾸미기 패널: 종류 프리셋·색 7종·아이콘 10종과 이모지·제목/접기)와 오른쪽 본문.
 * 제목 줄은 `[제목 입력] … [접기 셰브론]`이고, 종류 이름을 다시 적은 라벨은 두지 않는다.
 */
export function CalloutView({ node, updateAttributes }: NodeViewProps) {
  const strings = useEditorStrings();
  const { calloutIcons } = useEditorPorts();
  const type = normalizeCalloutType(node.attrs.type);
  const title = normalizeCalloutTitle(node.attrs.title);
  const fold = normalizeCalloutFold(node.attrs.fold);
  const color = normalizeCalloutColor(node.attrs.color);
  const customIcon = normalizeCalloutIcon(node.attrs.icon);
  // 제목 입력칸은 제목이 있거나 접을 수 있을 때 보인다. 제목을 막 넣은 빈 칸도 보이도록 따로 기억한다.
  const [titleOpen, setTitleOpen] = useState(false);
  const hasTitleField = title !== null || titleOpen;
  const showHead = hasTitleField || fold !== null;
  // 접은 상태는 화면에만 있는 값이다(문서의 `fold`는 처음 상태가 아니라 "접을 수 있는가"와 기본 상태).
  const [collapsed, setCollapsed] = useState(fold === "-");
  useEffect(() => setCollapsed(fold === "-"), [fold]);
  const [panel, setPanel] = useState<AnchorRect | null>(null);
  // 키보드(Enter·Space)로 열었으면 패널 안으로 포커스를 옮긴다. 마우스로 열면 에디터의 포커스를 그대로 둔다.
  const [panelByKeyboard, setPanelByKeyboard] = useState(false);
  const iconRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const insideRefs = [iconRef];

  // "제목 넣기" 직후에는 제목 입력칸에 바로 포커스한다.
  useEffect(() => {
    if (titleOpen) titleRef.current?.focus();
  }, [titleOpen]);

  const toggleTitle = () => {
    if (hasTitleField) {
      updateAttributes({ title: null });
      setTitleOpen(false);
    } else {
      setTitleOpen(true);
    }
    setPanel(null);
  };

  // 글: 사전에 있으면 사전, 없으면(Obsidian 이름·사용자 이름) 정해진 글이나 이름 그대로.
  const labelOf = (kind: CalloutType) => strings.callout.types[kind] ?? calloutMeta(kind).label;
  const icon = resolveCalloutIcon(customIcon, type, calloutIcons);

  return (
    <NodeViewWrapper
      className={`callout callout-${type}`}
      data-callout={type}
      data-callout-color={color ?? undefined}
      data-callout-icon={customIcon ?? undefined}
      data-callout-fold={fold ?? undefined}
      data-collapsed={fold !== null && collapsed ? "true" : undefined}
    >
      {/* 아이콘 영역은 편집 대상이 아니다. 누를 때 에디터의 선택이 옮겨 가지 않게 mousedown을 막는다. */}
      <div ref={iconRef} className="callout-icon" contentEditable={false}>
        <button
          type="button"
          aria-label={strings.callout.changeLabel(labelOf(type))}
          aria-haspopup="dialog"
          aria-expanded={panel !== null}
          title={strings.callout.changeTitle}
          data-callout-badge
          onMouseDown={(event) => event.preventDefault()}
          onClick={(event) => {
            // currentTarget은 핸들러가 끝나면 비워지므로 갱신 함수 밖에서 위치를 잰다.
            const anchor = anchorOf(event.currentTarget);
            setPanelByKeyboard(event.detail === 0);
            setPanel((open) => (open === null ? anchor : null));
          }}
        >
          <CalloutGlyph icon={icon} />
        </button>
        {panel !== null && (
          <FloatingPanel anchor={panel} insideRefs={insideRefs} onClose={() => setPanel(null)} className="callout-picker" role="dialog" label={strings.callout.picker.label}>
            <CalloutPicker
              type={type}
              color={color}
              customIcon={customIcon}
              fold={fold}
              hasTitle={hasTitleField}
              labelOf={labelOf}
              onChange={(attrs) => updateAttributes(attrs)}
              onToggleTitle={toggleTitle}
              onClose={() => setPanel(null)}
              autoFocus={panelByKeyboard}
            />
          </FloatingPanel>
        )}
      </div>
      <div className="callout-main">
        {showHead && (
          // 제목 줄은 편집 대상이 아니라 입력칸이다. 누를 때 에디터의 선택이 옮겨 가지 않게 mousedown은 입력칸이 직접 받는다.
          <div className="callout-head" contentEditable={false}>
            <input
              ref={titleRef}
              className="callout-title-input"
              value={node.attrs.title ?? ""}
              placeholder={strings.callout.titlePlaceholder}
              maxLength={CALLOUT_TITLE_MAX}
              onChange={(event) => updateAttributes({ title: event.target.value === "" ? null : event.target.value })}
            />
            {fold !== null && (
              <button
                type="button"
                className="callout-fold-toggle"
                aria-expanded={!collapsed}
                aria-label={strings.callout.toggleFold}
                title={strings.callout.toggleFold}
                onMouseDown={(event) => event.preventDefault()}
                onClick={() => setCollapsed((current) => !current)}
              >
                <Icon name={collapsed ? "chevronRight" : "chevronDown"} size={14} />
              </button>
            )}
          </div>
        )}
        <NodeViewContent className="callout-content" />
      </div>
    </NodeViewWrapper>
  );
}

type CalloutAttrs = Partial<{ type: CalloutType; color: CalloutColor | null; icon: string | null; fold: "+" | "-" | null }>;

/** 꾸미기 패널의 안쪽: ① 종류 프리셋 ② 색 7종 ③ 아이콘(벡터 10종·빠른 이모지·직접 입력) ④ 제목·접기. */
function CalloutPicker({
  type,
  color,
  customIcon,
  fold,
  hasTitle,
  labelOf,
  onChange,
  onToggleTitle,
  onClose,
  autoFocus = false,
}: {
  type: CalloutType;
  color: CalloutColor | null;
  customIcon: string | null;
  fold: "+" | "-" | null;
  hasTitle: boolean;
  labelOf: (kind: CalloutType) => string;
  onChange: (attrs: CalloutAttrs) => void;
  onToggleTitle: () => void;
  onClose: () => void;
  autoFocus?: boolean;
}) {
  const strings = useEditorStrings().callout;
  const bodyRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!autoFocus) return;
    const body = bodyRef.current;
    (body?.querySelector<HTMLButtonElement>('[data-preset][aria-current="true"]') ?? body?.querySelector<HTMLButtonElement>("button"))?.focus();
    // 열 때 한 번만.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const { calloutIcons } = useEditorPorts();
  const [emoji, setEmoji] = useState("");
  const [emojiInvalid, setEmojiInvalid] = useState(false);
  // 프리셋은 기본 5종이고, 지금 종류가 그 밖의 이름(Obsidian 이름·사용자 이름)이면 그것도 보인다.
  const presets: CalloutType[] = [...CALLOUT_TYPES];
  if (!presets.includes(type)) presets.push(type);
  const keep = (event: { preventDefault: () => void }) => event.preventDefault();

  return (
    <div
      ref={bodyRef}
      className="callout-picker-body"
      onKeyDown={(event) => {
        // 단추 사이를 화살표로 옮긴다(↓→ 다음, ↑← 이전, 끝에서는 처음으로 돈다; Home·End). 입력 칸 안의 화살표는 글자 이동이라 건드리지 않는다.
        if (!(event.target instanceof HTMLButtonElement)) return;
        const buttons = [...event.currentTarget.querySelectorAll<HTMLButtonElement>("button:not(:disabled)")];
        const at = buttons.indexOf(event.target);
        const next =
          event.key === "ArrowDown" || event.key === "ArrowRight"
            ? (at + 1) % buttons.length
            : event.key === "ArrowUp" || event.key === "ArrowLeft"
              ? (at - 1 + buttons.length) % buttons.length
              : event.key === "Home"
                ? 0
                : event.key === "End"
                  ? buttons.length - 1
                  : -1;
        if (next < 0 || at < 0) return;
        event.preventDefault();
        event.stopPropagation();
        buttons[next]!.focus();
      }}
    >
      <section aria-label={strings.picker.presets}>
        <h4>{strings.picker.presets}</h4>
        <div className="callout-picker-row">
          {presets.map((option) => (
            <button
              key={option}
              type="button"
              data-preset={option}
              aria-current={option === type && color === null && customIcon === null}
              title={labelOf(option)}
              onMouseDown={keep}
              // 프리셋은 종류와 함께 그 종류의 기본 색·아이콘으로 되돌린다.
              onClick={() => onChange({ type: option, color: null, icon: null })}
            >
              {/* 본문 배지와 같은 그림(기본 종류는 벡터, 사용자 표의 아이콘이면 그 글자). */}
              <span className="callout-preset-glyph" aria-hidden>
                <CalloutGlyph icon={resolveCalloutIcon(null, option, calloutIcons)} size={14} />
              </span>
              <span>{labelOf(option)}</span>
            </button>
          ))}
        </div>
      </section>

      <section aria-label={strings.picker.color}>
        <h4>{strings.picker.color}</h4>
        <div className="callout-picker-row">
          <button type="button" className="callout-swatch is-default" data-color="default" aria-pressed={color === null} title={strings.picker.colorDefault} aria-label={strings.picker.colorDefault} onMouseDown={keep} onClick={() => onChange({ color: null })}>
            <Icon name="close" size={12} />
          </button>
          {CALLOUT_COLORS.map((name) => (
            <button key={name} type="button" className="callout-swatch" data-color={name} aria-pressed={color === name} title={strings.picker.colors[name]} aria-label={strings.picker.colors[name]} onMouseDown={keep} onClick={() => onChange({ color: name })} />
          ))}
        </div>
      </section>

      <section aria-label={strings.picker.icon}>
        <h4>{strings.picker.icon}</h4>
        <div className="callout-picker-row">
          <button type="button" data-icon="default" aria-pressed={customIcon === null} title={strings.picker.iconDefault} aria-label={strings.picker.iconDefault} onMouseDown={keep} onClick={() => onChange({ icon: null })}>
            <Icon name="close" size={14} />
          </button>
          {CALLOUT_SVG_ICON_NAMES.map((name) => (
            <button key={name} type="button" data-icon={`svg:${name}`} aria-pressed={customIcon === `svg:${name}`} title={strings.picker.iconNames[name]} aria-label={strings.picker.iconNames[name]} onMouseDown={keep} onClick={() => onChange({ icon: `svg:${name}` })}>
              <CalloutGlyph icon={resolveCalloutIcon(`svg:${name}`, type)} />
            </button>
          ))}
        </div>
        <div className="callout-picker-row">
          {strings.picker.quickEmoji.map((value) => (
            <button key={value} type="button" data-icon={value} aria-pressed={customIcon === value} aria-label={value} onMouseDown={keep} onClick={() => onChange({ icon: value })}>
              {value}
            </button>
          ))}
        </div>
        <form
          className="callout-picker-row"
          onSubmit={(event) => {
            event.preventDefault();
            if (emoji.trim() === "") return;
            const normalized = normalizeCalloutIcon(emoji);
            if (normalized === null || normalized.startsWith("svg:")) return setEmojiInvalid(true);
            onChange({ icon: normalized });
            setEmoji("");
          }}
        >
          <input
            value={emoji}
            placeholder={strings.picker.emojiPlaceholder}
            aria-label={strings.picker.emojiLabel}
            aria-invalid={emojiInvalid}
            aria-describedby={emojiInvalid ? "callout-emoji-hint" : undefined}
            onChange={(event) => {
              setEmoji(event.target.value);
              setEmojiInvalid(false);
            }}
            onKeyDown={(event) => {
              // 입력 칸의 키는 에디터로 가지 않게 하고, Esc는 패널을 닫는다.
              event.stopPropagation();
              if (event.key === "Escape") {
                event.preventDefault();
                onClose();
              }
            }}
          />
          <button type="submit" aria-label={strings.picker.emojiLabel}>
            <Icon name="check" size={14} />
          </button>
        </form>
        {emojiInvalid && (
          <p id="callout-emoji-hint" role="alert" className="callout-picker-hint">
            {strings.picker.emojiInvalid}
          </p>
        )}
      </section>

      <section aria-label={strings.picker.options}>
        <h4>{strings.picker.options}</h4>
        <div className="callout-picker-row">
          <button type="button" data-action="toggle-title" aria-pressed={hasTitle} onMouseDown={keep} onClick={onToggleTitle}>
            {hasTitle ? strings.removeTitle : strings.addTitle}
          </button>
        </div>
        <div className="callout-picker-row" role="group" aria-label={strings.toggleFold}>
          {([[null, strings.foldNone], ["+", strings.foldOpen], ["-", strings.foldClosed]] as const).map(([value, label]) => (
            <button key={String(value)} type="button" data-fold={String(value)} aria-pressed={fold === value} onMouseDown={keep} onClick={() => onChange({ fold: value })}>
              {label}
            </button>
          ))}
        </div>
      </section>
    </div>
  );
}
