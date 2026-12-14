import { type AbcNoteEvent, normalizeAbcTracks } from "@gogum4/editor-schema/abc";
import type * as AbcjsModule from "abcjs";

/**
 * ABC 악보(` ```abc `)를 `abcjs`로 SVG 오선보로 그리고, 오프라인 재생·음표 강조에 필요한 데이터를 뽑는다.
 * `abcjs`는 악보 블록을 처음 그릴 때만 동적으로 불러온다(Vite가 별도 청크로 나눈다).
 */

type AbcjsApi = typeof AbcjsModule;

let loading: Promise<AbcjsApi> | null = null;

/** `abcjs`를 한 번만 불러온다. 실패하면 다음에 다시 시도할 수 있게 비워 둔다. */
export function loadAbc(): Promise<AbcjsApi> {
  loading ??= import("abcjs")
    .then((mod) => {
      const api = (mod as unknown as { default?: AbcjsApi }).default ?? mod;
      return api;
    })
    .catch((error) => {
      loading = null;
      throw error;
    });
  return loading;
}

const USED_KEY = "abc.used";

/** 이 브라우저에서 악보를 그려 본 적이 있는가(저장소를 못 쓰면 `false`). */
export function hasUsedAbc(): boolean {
  try {
    return localStorage.getItem(USED_KEY) === "1";
  } catch {
    return false;
  }
}

function markAbcUsed(): void {
  try {
    localStorage.setItem(USED_KEY, "1");
  } catch {
    // 못 적어도 악보는 그려졌다.
  }
}

/** 한가한 때 `abcjs` 모듈을 미리 불러온다. 실패해도 나중에 그릴 때 다시 시도한다. */
export function preloadAbc(): void {
  void loadAbc().catch(() => {});
}

/** 재생 중 특정 시각 구간에 강조할 SVG 요소 묶음. */
export interface AbcTimingSlice {
  startSec: number;
  endSec: number;
  elements: Element[];
}

export interface AbcScoreData {
  svg: string;
  notes: AbcNoteEvent[];
  duration: number;
  bpm: number;
  warnings: string[];
  timings: AbcTimingSlice[];
}

export type AbcRenderResult = { ok: true; score: AbcScoreData } | { ok: false; error: string };

/** `abcElem` 클릭 시 그 자리에 해당하는 MIDI 음높이 목록을 뽑는다. */
function collectClickedPitches(
  abcElem: AbcjsModule.AbcElem,
  pitchesByStartChar: ReadonlyMap<number, number[]>,
): number[] {
  if (typeof abcElem.startChar === "number") {
    const mapped = pitchesByStartChar.get(abcElem.startChar);
    if (mapped && mapped.length > 0) return mapped;
  }
  if (abcElem.midiPitches && abcElem.midiPitches.length > 0) {
    return abcElem.midiPitches.map((p) => p.pitch).filter((n) => Number.isFinite(n));
  }
  return [];
}

/** `abcjs`의 `TimingCallbacks`에서 시각별 SVG 요소 묶음을 뽑는다. */
function extractTimings(
  abcjs: AbcjsApi,
  tune: AbcjsModule.TuneObject,
  totalDuration: number,
): AbcTimingSlice[] {
  try {
    const timing = new abcjs.TimingCallbacks(tune, {});
    const raw = timing.noteTimings ?? [];
    const slices: AbcTimingSlice[] = [];
    for (let i = 0; i < raw.length; i += 1) {
      const ev = raw[i]!;
      if (ev.type === "end") continue;
      const elements: Element[] = [];
      for (const group of ev.elements ?? []) {
        for (const el of group) {
          if (el) elements.push(el);
        }
      }
      if (elements.length === 0) continue;
      const startSec = Math.max(0, ev.milliseconds / 1000);
      const next = raw[i + 1];
      const endSec = next ? Math.max(startSec, next.milliseconds / 1000) : Math.max(startSec, totalDuration);
      slices.push({ startSec, endSec, elements });
    }
    return slices;
  } catch {
    return [];
  }
}

/**
 * ABC 소스를 지정한 DOM 요소 안에 SVG로 그리고, 오프라인 재생용 음표·강조 타이밍 데이터를 돌려준다.
 * `onClickNote`를 주면 악보의 음표나 화음을 눌렀을 때 해당 MIDI 음높이 목록을 알려 준다.
 */
export async function renderAbcInto(
  container: HTMLElement,
  source: string,
  options: { onClickNote?: (pitches: number[]) => void } = {},
): Promise<AbcRenderResult> {
  if (source.trim().length === 0) {
    return { ok: false, error: "" };
  }
  try {
    const abcjs = await loadAbc();
    const pitchesByStartChar = new Map<number, number[]>();

    const tunes = abcjs.renderAbc(container, source, {
      responsive: "resize",
      add_classes: true,
      foregroundColor: "currentColor",
      selectionColor: "currentColor",
      staffwidth: 680,
      paddingtop: 8,
      paddingbottom: 10,
      paddingleft: 4,
      paddingright: 4,
      clickListener: options.onClickNote
        ? (abcElem) => {
            const pitches = collectClickedPitches(abcElem, pitchesByStartChar);
            if (pitches.length > 0) options.onClickNote?.(pitches);
          }
        : undefined,
    });

    const tune = tunes[0];
    const svgEl = container.querySelector("svg");
    if (!tune || !svgEl) {
      return { ok: false, error: "" };
    }

    const warnings = (tune.warnings ?? []).map((w) => String(w).replace(/<[^>]*>/g, "").trim()).filter(Boolean);
    const audio = tune.setUpAudio({});

    // 클릭 청음용: 소스 문자 위치별 화음 음높이 색인.
    for (const track of audio.tracks) {
      for (const ev of track) {
        if (ev.cmd !== "note" || typeof ev.startChar !== "number") continue;
        const list = pitchesByStartChar.get(ev.startChar) ?? [];
        if (!list.includes(ev.pitch)) list.push(ev.pitch);
        pitchesByStartChar.set(ev.startChar, list);
      }
    }

    const meter = tune.getMeterFraction();
    const meterSize = meter && meter.den ? meter.num / meter.den : 1;
    const msPerMeasure = tune.millisecondsPerMeasure(audio.tempo);
    const secondsPerWholeNote = meterSize > 0 ? msPerMeasure / 1000 / meterSize : 2;
    const normalized = normalizeAbcTracks(audio.tracks, secondsPerWholeNote, audio.totalDuration);

    // 음표도 오선도 없고 경고만 있다면 문법 오류로 다룬다.
    const hasStaff = (tune.lines ?? []).some((line) => Array.isArray(line.staff) && line.staff.length > 0);
    if (!hasStaff && normalized.notes.length === 0 && warnings.length > 0) {
      container.innerHTML = "";
      return { ok: false, error: warnings.slice(0, 4).join("\n") };
    }

    const timings = extractTimings(abcjs, tune, normalized.duration);
    const bpm = Number.isFinite(audio.tempo) && audio.tempo > 0 ? Math.round(audio.tempo) : Math.round(tune.getBpm() || 120);
    markAbcUsed();

    return {
      ok: true,
      score: {
        svg: svgEl.outerHTML,
        notes: normalized.notes,
        duration: normalized.duration,
        bpm,
        warnings,
        timings,
      },
    };
  } catch (error) {
    const message = error instanceof Error ? error.message : String(error);
    return { ok: false, error: message };
  }
}

/**
 * ABC 소스를 정적 SVG 글자로만 뽑는다(공유 게시·내보내기용).
 * 화면에 보이지 않는 임시 요소에 그린 뒤 바로 치운다.
 */
export async function renderAbcSvg(source: string): Promise<{ ok: true; svg: string } | { ok: false; error: string }> {
  if (typeof document === "undefined") return { ok: false, error: "no-dom" };
  const host = document.createElement("div");
  host.style.position = "fixed";
  host.style.left = "-99999px";
  host.style.top = "-99999px";
  host.style.visibility = "hidden";
  host.style.width = "700px";
  document.body.appendChild(host);
  try {
    const result = await renderAbcInto(host, source);
    return result.ok ? { ok: true, svg: result.score.svg } : result;
  } finally {
    host.remove();
  }
}
