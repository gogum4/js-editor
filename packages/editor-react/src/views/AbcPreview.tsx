import { useEffect, useRef, useState } from "react";

import {
  ABC_PLAYBACK_RATES,
  type AbcPlayer,
  type AbcPlayerState,
  type AbcScoreData,
  auditionAbcNotes,
  createAbcPlayer,
  renderAbcInto,
  supportsAbcAudio,
} from "@gogum4/editor-core";
import { useEditorStrings } from "../context";
import { Icon } from "../icons/Icon";
import { copySvgText } from "../lib/svgExport";
import { AbcKeyboard } from "./AbcKeyboard";
import { MermaidViewer } from "./MermaidViewer";
import { PreviewActions } from "./PreviewActions";

/** 입력이 멈춘 뒤 이만큼 지나야 다시 그린다(타이핑 중간 상태를 덜 깜빡이게). */
const RENDER_DELAY_MS = 350;

function formatClock(sec: number): string {
  const whole = Math.max(0, Math.floor(sec));
  const m = Math.floor(whole / 60);
  const s = whole % 60;
  return `${m}:${String(s).padStart(2, "0")}`;
}

function nextRate(current: number): number {
  const index = ABC_PLAYBACK_RATES.findIndex((r) => Math.abs(r - current) < 0.01);
  if (index < 0 || index === ABC_PLAYBACK_RATES.length - 1) return ABC_PLAYBACK_RATES[0];
  return ABC_PLAYBACK_RATES[index + 1]!;
}

const INITIAL_PLAYER: AbcPlayerState = { playing: false, progress: 0, currentSec: 0, duration: 0, rate: 1, loop: false };

/**
 * `abc` 코드 블록 아래에 보이는 악보와 오프라인 재생 막대.
 * `abcjs`로 SVG 오선보를 그리고, 외부 사운드폰트 없이 Web Audio 피아노 신스로 화음·진행을 연주한다.
 * 음표를 누르면 해당 음/화음을 바로 들려주고, 재생 중에는 현재 연주 중인 음표를 강조한다.
 */
export function AbcPreview({
  source,
  codeHidden,
  onToggleCode,
  onChangeSource,
}: {
  source: string;
  codeHidden?: boolean;
  onToggleCode?: () => void;
  /** 편집 가능할 때 가상 건반 입력기가 코드 블록 본문을 갱신하는 콜백. */
  onChangeSource?: (next: string) => void;
}) {
  const strings = useEditorStrings().abc;
  const [text, setText] = useState(source);
  const first = useRef(true);
  const immediateSourceRef = useRef<string | null>(null);
  const scoreRef = useRef<HTMLDivElement | null>(null);
  const highlightedRef = useRef<Element[]>([]);
  const playerRef = useRef<AbcPlayer | null>(null);

  const [status, setStatus] = useState<"idle" | "loading" | "ready" | "error">(() => (source.trim() ? "loading" : "idle"));
  const [score, setScore] = useState<AbcScoreData | null>(null);
  const [error, setError] = useState<string>("");
  const [playerState, setPlayerState] = useState<AbcPlayerState>(INITIAL_PLAYER);
  const [audioFailed, setAudioFailed] = useState(false);
  const [viewing, setViewing] = useState(false);
  const [showKeyboard, setShowKeyboard] = useState(false);

  const applyKeyboardSource = (next: string) => {
    if (!onChangeSource) return;
    immediateSourceRef.current = next;
    onChangeSource(next);
  };

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    if (immediateSourceRef.current === source) {
      immediateSourceRef.current = null;
      setText(source);
      return;
    }
    const timer = window.setTimeout(() => setText(source), RENDER_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, [source]);

  const clearHighlighted = () => {
    for (const el of highlightedRef.current) el.classList.remove("abc-playing");
    highlightedRef.current = [];
  };

  useEffect(() => {
    const trimmed = text.trim();
    if (trimmed.length === 0) {
      playerRef.current?.destroy();
      playerRef.current = null;
      clearHighlighted();
      setScore(null);
      setError("");
      setStatus("idle");
      setViewing(false);
      return;
    }

    const host = scoreRef.current;
    if (!host) return;
    let stale = false;
    setAudioFailed(false);
    setStatus((prev) => (prev === "ready" ? prev : "loading"));

    void renderAbcInto(host, text, {
      onClickNote: (pitches) => {
        void auditionAbcNotes(pitches);
      },
    }).then((result) => {
      if (stale) return;
      playerRef.current?.destroy();
      playerRef.current = null;
      clearHighlighted();

      if (!result.ok) {
        setScore(null);
        setError(result.error);
        setStatus("error");
        setViewing(false);
        return;
      }

      setScore(result.score);
      setError("");
      setStatus("ready");
      setPlayerState({
        playing: false,
        progress: 0,
        currentSec: 0,
        duration: result.score.duration,
        rate: 1,
        loop: false,
      });

      if (result.score.notes.length > 0) {
        playerRef.current = createAbcPlayer(result.score, {
          onState: (next) => {
            if (!stale) setPlayerState(next);
          },
          onHighlight: (elements) => {
            if (stale) return;
            for (const el of highlightedRef.current) el.classList.remove("abc-playing");
            highlightedRef.current = [...elements];
            for (const el of highlightedRef.current) el.classList.add("abc-playing");
          },
        });
      }
    });

    return () => {
      stale = true;
      playerRef.current?.destroy();
      playerRef.current = null;
      clearHighlighted();
    };
  }, [text]);

  const empty = text.trim().length === 0;
  const canPlay = status === "ready" && score !== null && score.notes.length > 0 && supportsAbcAudio();

  const togglePlay = () => {
    const player = playerRef.current;
    if (!player) return;
    if (playerState.playing) {
      player.pause();
    } else {
      void player.play().then((ok) => {
        if (!ok) setAudioFailed(true);
      });
    }
  };

  const stopPlay = () => {
    playerRef.current?.stop();
  };

  const cycleRate = () => {
    const player = playerRef.current;
    if (!player) return;
    player.setRate(nextRate(playerState.rate));
  };

  const toggleLoop = () => {
    const player = playerRef.current;
    if (!player) return;
    player.setLoop(!playerState.loop);
  };

  return (
    <div className="preview-frame abc-frame" contentEditable={false}>
      {empty && <div className="abc-preview abc-empty">{strings.empty}</div>}
      {!empty && status === "loading" && <div className="abc-preview abc-empty">{strings.loading}</div>}
      {!empty && status === "error" && (
        <div className="abc-preview abc-error" role="alert">
          <strong>{strings.syntaxError}</strong>
          {error && <pre>{error}</pre>}
        </div>
      )}

      {/* abcjs가 SVG를 직접 그리므로 노드는 늘 마운트해 두고 비었거나 오류일 때만 숨긴다. */}
      <div
        ref={scoreRef}
        className="abc-preview abc-score"
        hidden={empty || status === "error"}
        title={canPlay ? strings.clickHint : undefined}
      />

      {((status === "ready" && score !== null) || onChangeSource !== undefined) && (
        <div className="abc-controls" role="group" aria-label={strings.actions}>
          {status === "ready" && score !== null && (
            canPlay ? (
              <>
                <button
                  type="button"
                  className="abc-ctrl-btn abc-ctrl-play"
                  data-abc-control="play"
                  aria-pressed={playerState.playing}
                  aria-label={playerState.playing ? strings.pause : strings.play}
                  title={playerState.playing ? strings.pause : strings.play}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={togglePlay}
                >
                  <Icon name={playerState.playing ? "pause" : "play"} size={14} />
                </button>
                <button
                  type="button"
                  className="abc-ctrl-btn"
                  data-abc-control="stop"
                  aria-label={strings.stop}
                  title={strings.stop}
                  disabled={!playerState.playing && playerState.currentSec === 0}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={stopPlay}
                >
                  <Icon name="stop" size={14} />
                </button>
                <input
                  type="range"
                  className="abc-progress"
                  min={0}
                  max={1000}
                  value={Math.round(playerState.progress * 1000)}
                  aria-label={strings.progress}
                  onChange={(event) => playerRef.current?.seek(Number(event.target.value) / 1000)}
                />
                <span className="abc-time" aria-hidden="true">
                  {formatClock(playerState.currentSec)} / {formatClock(playerState.duration)}
                </span>
                <button
                  type="button"
                  className="abc-ctrl-btn abc-ctrl-rate"
                  data-abc-control="rate"
                  aria-label={strings.rate}
                  title={strings.rate}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={cycleRate}
                >
                  {playerState.rate}×
                </button>
                <button
                  type="button"
                  className="abc-ctrl-btn"
                  data-abc-control="loop"
                  aria-pressed={playerState.loop}
                  aria-label={strings.loop}
                  title={strings.loop}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={toggleLoop}
                >
                  <Icon name="repeat" size={14} />
                </button>
              </>
            ) : (
              <span className="abc-status-note">{audioFailed || !supportsAbcAudio() ? strings.audioUnsupported : strings.noAudio}</span>
            )
          )}
          {onChangeSource !== undefined && (
            <button
              type="button"
              className="abc-ctrl-btn abc-ctrl-keyboard"
              data-abc-control="keyboard"
              aria-pressed={showKeyboard}
              aria-label={strings.keyboard.toggle}
              title={strings.keyboard.toggle}
              onMouseDown={(event) => event.preventDefault()}
              onClick={() => setShowKeyboard((open) => !open)}
            >
              <Icon name="piano" size={14} />
              <span>{strings.keyboard.toggle}</span>
            </button>
          )}
        </div>
      )}

      {showKeyboard && onChangeSource !== undefined && <AbcKeyboard source={source} onChangeSource={applyKeyboardSource} />}

      {status === "ready" && score !== null && (
        <>
          <PreviewActions
            label={strings.actions}
            doneLabel={strings.copied}
            failedLabel={strings.copyFailed}
            actions={[
              { key: "enlarge", label: strings.enlarge, icon: "zoom", silent: true, onClick: () => setViewing(true) },
              { key: "copy", label: strings.copySvg, icon: "duplicate", onClick: () => copySvgText(score.svg) },
              ...(onToggleCode
                ? [{ key: "code", label: codeHidden ? strings.showCode : strings.hideCode, icon: "code" as const, pressed: !!codeHidden, onClick: onToggleCode }]
                : []),
            ]}
          />
          {viewing && <MermaidViewer name="score" tone="adaptive" svg={score.svg} onClose={() => setViewing(false)} />}
        </>
      )}
    </div>
  );
}
