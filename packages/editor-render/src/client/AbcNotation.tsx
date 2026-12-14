"use client";

import { useEffect, useRef, useState } from "react";

import { midiToFrequency, normalizeAbcTracks, type AbcNoteEvent } from "@gogum4/editor-schema/abc";

export interface AbcNotationProps {
  /** ABC 악보 소스. */
  source: string;
}

type State = "pending" | "ready" | "failed";

/** 읽기 전용 화면용 경량 오프라인 Web Audio 재생기. */
function playNotesOffline(
  notes: readonly AbcNoteEvent[],
  duration: number,
  onEnd: () => void,
): (() => void) | null {
  if (typeof window === "undefined" || notes.length === 0 || duration <= 0) return null;
  const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (typeof Ctor !== "function") return null;

  const ctx = new Ctor();
  const master = ctx.createGain();
  master.gain.value = 0.5;
  master.connect(ctx.destination);

  const oscs: OscillatorNode[] = [];
  const base = ctx.currentTime + 0.03;

  for (const n of notes) {
    const freq = midiToFrequency(n.pitch, n.cents);
    if (!Number.isFinite(freq) || freq < 20 || freq > 16000) continue;
    const start = base + n.start;
    const end = start + Math.max(0.04, n.duration);
    const peak = Math.min(0.28, Math.max(0.03, n.volume * 0.22));

    const env = ctx.createGain();
    env.gain.setValueAtTime(0.0001, start);
    env.gain.linearRampToValueAtTime(peak, start + 0.008);
    env.gain.exponentialRampToValueAtTime(Math.max(peak * 0.35, 0.001), end);
    env.gain.exponentialRampToValueAtTime(0.0001, end + 0.14);

    const filter = ctx.createBiquadFilter();
    filter.type = "lowpass";
    filter.frequency.setValueAtTime(Math.min(4800, Math.max(600, freq * 6)), start);
    filter.frequency.exponentialRampToValueAtTime(Math.min(1800, Math.max(350, freq * 2.2)), end);

    const osc = ctx.createOscillator();
    osc.type = "triangle";
    osc.frequency.setValueAtTime(freq, start);
    osc.connect(filter);
    filter.connect(env);
    env.connect(master);
    osc.start(start);
    osc.stop(end + 0.16);
    oscs.push(osc);
  }

  const timer = window.setTimeout(() => {
    void ctx.close().catch(() => {});
    onEnd();
  }, Math.ceil((duration + 0.25) * 1000));

  return () => {
    window.clearTimeout(timer);
    for (const o of oscs) {
      try {
        o.stop();
      } catch {
        // 무시
      }
    }
    void ctx.close().catch(() => {});
  };
}

/**
 * ABC 악보 읽기 전용 컴포넌트.
 * **서버(와 JS가 꺼진 환경)에서는 소스를 담은 `<pre class="abc">`** 가 나오고,
 * 브라우저에서 `abcjs`를 동적으로 불러와 오선보(SVG)로 바꾼다(선택 의존성 peer).
 * 음표가 있으면 외부 요청 없이 Web Audio로 바로 재생·정지할 수 있다.
 */
export function AbcNotation({ source }: AbcNotationProps) {
  const [state, setState] = useState<State>("pending");
  const [svg, setSvg] = useState<string>("");
  const [audio, setAudio] = useState<{ notes: AbcNoteEvent[]; duration: number } | null>(null);
  const [playing, setPlaying] = useState(false);
  const stopRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    let cancelled = false;
    stopRef.current?.();
    stopRef.current = null;
    setPlaying(false);
    setState("pending");

    if (source.trim().length === 0) {
      setState("failed");
      return;
    }

    import("abcjs")
      .then((mod) => {
        if (cancelled) return;
        const abcjs = (mod as unknown as { default?: typeof mod }).default ?? mod;
        const host = document.createElement("div");
        host.style.position = "fixed";
        host.style.left = "-99999px";
        host.style.visibility = "hidden";
        host.style.width = "700px";
        document.body.appendChild(host);
        try {
          const tunes = abcjs.renderAbc(host, source, {
            responsive: "resize",
            add_classes: true,
            foregroundColor: "currentColor",
            staffwidth: 680,
            paddingtop: 8,
            paddingbottom: 10,
            paddingleft: 4,
            paddingright: 4,
          });
          const tune = tunes[0];
          const svgEl = host.querySelector("svg");
          if (!tune || !svgEl) {
            setState("failed");
            return;
          }
          const rawAudio = tune.setUpAudio({});
          const meter = tune.getMeterFraction();
          const meterSize = meter && meter.den ? meter.num / meter.den : 1;
          const msPerMeasure = tune.millisecondsPerMeasure(rawAudio.tempo);
          const spwn = meterSize > 0 ? msPerMeasure / 1000 / meterSize : 2;
          const normalized = normalizeAbcTracks(rawAudio.tracks, spwn, rawAudio.totalDuration);

          setSvg(svgEl.outerHTML);
          setAudio(normalized.notes.length > 0 ? normalized : null);
          setState("ready");
        } finally {
          host.remove();
        }
      })
      .catch(() => {
        if (!cancelled) setState("failed");
      });

    return () => {
      cancelled = true;
      stopRef.current?.();
      stopRef.current = null;
    };
  }, [source]);

  const togglePlay = () => {
    if (playing) {
      stopRef.current?.();
      stopRef.current = null;
      setPlaying(false);
      return;
    }
    if (!audio) return;
    const stop = playNotesOffline(audio.notes, audio.duration, () => {
      stopRef.current = null;
      setPlaying(false);
    });
    if (stop) {
      stopRef.current = stop;
      setPlaying(true);
    }
  };

  if (state === "ready") {
    return (
      <figure className="abc-notation">
        <div className="abc-notation-svg" role="img" aria-label="score" dangerouslySetInnerHTML={{ __html: svg }} />
        {audio && (
          <div className="abc-notation-bar">
            <button type="button" className="abc-notation-btn" aria-pressed={playing} onClick={togglePlay}>
              {playing ? "■ Stop" : "▶ Play"}
            </button>
          </div>
        )}
      </figure>
    );
  }
  return <pre className="abc">{source}</pre>;
}
