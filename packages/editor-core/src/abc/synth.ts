import { type AbcNoteEvent, midiToFrequency } from "@gogum4/editor-schema/abc";
import type { AbcTimingSlice } from "./renderer";

/**
 * 외부 사운드폰트(CDN) 없이 브라우저 내장 Web Audio API만으로 동작하는 오프라인 악보 신디사이저.
 * 화성학 공부에서 화음(3화음·7화음·4성부)의 어울림과 성부 진행이 또렷하게 들리도록
 * 배음(1·2·3배음) + 저역 통과 필터 감쇠 + 마스터 컴프레서를 조합한 부드러운 건반(EP/피아노) 톤을 낸다.
 */

export const ABC_PLAYBACK_RATES = [0.5, 0.75, 1, 1.25, 1.5] as const;

export interface AbcPlayerState {
  playing: boolean;
  /** 0~1 진행률. */
  progress: number;
  /** 현재 위치(1배속 악보 기준 초). */
  currentSec: number;
  /** 전체 길이(1배속 악보 기준 초). */
  duration: number;
  rate: number;
  loop: boolean;
}

export interface AbcPlayerCallbacks {
  onState?: (state: AbcPlayerState) => void;
  onHighlight?: (elements: readonly Element[]) => void;
}

export interface AbcPlayer {
  play(): Promise<boolean>;
  pause(): void;
  stop(): void;
  seek(fraction: number): void;
  setRate(rate: number): void;
  setLoop(loop: boolean): void;
  getState(): AbcPlayerState;
  destroy(): void;
}

interface ActiveVoice {
  stop(now: number): void;
}

let sharedContext: AudioContext | null = null;
let sharedMaster: AudioNode | null = null;
/** 한 번에 한 악보만 재생되도록, 새 재생을 시작하면 이전 재생을 멈춘다. */
let activeStopper: (() => void) | null = null;

/** 브라우저가 Web Audio API를 지원하는가. */
export function supportsAbcAudio(): boolean {
  if (typeof window === "undefined") return false;
  const ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  return typeof ctor === "function";
}

function getAudioEngine(): { ctx: AudioContext; destination: AudioNode } | null {
  if (!supportsAbcAudio()) return null;
  if (!sharedContext || sharedContext.state === "closed") {
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctor();
    const master = ctx.createGain();
    master.gain.value = 0.55;
    if (typeof ctx.createDynamicsCompressor === "function") {
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14;
      comp.knee.value = 18;
      comp.ratio.value = 4;
      comp.attack.value = 0.005;
      comp.release.value = 0.12;
      master.connect(comp);
      comp.connect(ctx.destination);
    } else {
      master.connect(ctx.destination);
    }
    sharedContext = ctx;
    sharedMaster = master;
  }
  return { ctx: sharedContext, destination: sharedMaster! };
}

/** 건반 1음 발음. 화음이 겹쳐도 찌그러지지 않게 완만한 배음 감쇠와 저역 필터를 건다. */
function triggerPianoNote(
  ctx: AudioContext,
  destination: AudioNode,
  pitch: number,
  cents: number,
  startTime: number,
  duration: number,
  volume: number,
  voices: Set<ActiveVoice>,
): void {
  const freq = midiToFrequency(pitch, cents);
  if (!Number.isFinite(freq) || freq < 20 || freq > 16000) return;

  const attack = 0.008;
  const release = 0.16;
  const holdEnd = startTime + Math.max(0.04, duration);
  const stopAt = holdEnd + release + 0.02;
  // 낮은 음은 약간 더 풍부하게, 높은 음은 날카롭지 않게 보정한다.
  const registerScale = pitch < 48 ? 1.05 : pitch > 76 ? 0.8 : 0.95;
  const peak = Math.min(0.32, Math.max(0.03, volume * 0.24 * registerScale));

  const env = ctx.createGain();
  env.gain.setValueAtTime(0.0001, startTime);
  env.gain.linearRampToValueAtTime(peak, startTime + attack);
  // 누르고 있는 동안 피아노처럼 서서히 감쇠한다.
  const sustainLevel = Math.max(peak * 0.35, 0.001);
  env.gain.exponentialRampToValueAtTime(sustainLevel, holdEnd);
  env.gain.exponentialRampToValueAtTime(0.0001, holdEnd + release);

  const filter = ctx.createBiquadFilter();
  filter.type = "lowpass";
  filter.Q.value = 0.7;
  const brightCutoff = Math.min(5200, Math.max(600, freq * 6.5));
  const warmCutoff = Math.min(2000, Math.max(350, freq * 2.2));
  filter.frequency.setValueAtTime(brightCutoff, startTime);
  filter.frequency.exponentialRampToValueAtTime(warmCutoff, startTime + Math.min(1.4, Math.max(0.12, duration)));

  filter.connect(env);
  env.connect(destination);

  // 기음(삼각파) + 2배음·3배음(사인파): 화음의 3도·5도·7도가 맑게 구분된다.
  const osc1 = ctx.createOscillator();
  osc1.type = "triangle";
  osc1.frequency.setValueAtTime(freq, startTime);
  const g1 = ctx.createGain();
  g1.gain.value = 0.65;
  osc1.connect(g1);
  g1.connect(filter);

  const osc2 = ctx.createOscillator();
  osc2.type = "sine";
  osc2.frequency.setValueAtTime(freq * 2, startTime);
  const g2 = ctx.createGain();
  g2.gain.setValueAtTime(0.24, startTime);
  g2.gain.exponentialRampToValueAtTime(0.04, startTime + Math.min(0.6, duration + 0.1));
  osc2.connect(g2);
  g2.connect(filter);

  const osc3 = ctx.createOscillator();
  osc3.type = "sine";
  osc3.frequency.setValueAtTime(freq * 3, startTime);
  const g3 = ctx.createGain();
  g3.gain.setValueAtTime(0.08, startTime);
  g3.gain.exponentialRampToValueAtTime(0.005, startTime + Math.min(0.22, duration + 0.05));
  osc3.connect(g3);
  g3.connect(filter);

  const oscs = [osc1, osc2, osc3];
  const voice: ActiveVoice = {
    stop(now) {
      try {
        env.gain.cancelScheduledValues(now);
        env.gain.setValueAtTime(Math.max(env.gain.value, 0.0001), now);
        env.gain.exponentialRampToValueAtTime(0.0001, now + 0.03);
        for (const o of oscs) {
          try {
            o.stop(now + 0.035);
          } catch {
            // 이미 멈춘 오실레이터
          }
        }
      } catch {
        // 무시
      }
    },
  };
  voices.add(voice);

  osc1.onended = () => {
    voices.delete(voice);
    try {
      filter.disconnect();
      env.disconnect();
    } catch {
      // 무시
    }
  };

  for (const o of oscs) {
    o.start(startTime);
    o.stop(stopAt);
  }
}

/** 악보에서 음표나 화음을 눌렀을 때 즉시 소리를 들려준다(화성 청음용). */
export async function auditionAbcNotes(pitches: readonly number[], durationSec = 0.75): Promise<boolean> {
  if (pitches.length === 0) return false;
  const engine = getAudioEngine();
  if (!engine) return false;
  try {
    if (engine.ctx.state === "suspended") await engine.ctx.resume();
    const now = engine.ctx.currentTime + 0.01;
    const voices = new Set<ActiveVoice>();
    // 화음이 두꺼울수록 개별 음량을 살짝 낮춰 고르게 들리게 한다.
    const vel = pitches.length > 3 ? 0.65 : 0.8;
    for (const pitch of pitches) {
      triggerPianoNote(engine.ctx, engine.destination, pitch, 0, now, durationSec, vel, voices);
    }
    return true;
  } catch {
    return false;
  }
}

const LOOKAHEAD_SEC = 0.18;
const SCHEDULER_INTERVAL_MS = 45;

/** 악보 하나를 재생·일시정지·탐색·속도 조절·반복하는 오프라인 플레이어를 만든다. */
export function createAbcPlayer(
  score: { notes: readonly AbcNoteEvent[]; duration: number; timings: readonly AbcTimingSlice[] },
  callbacks: AbcPlayerCallbacks = {},
): AbcPlayer {
  const notes = score.notes;
  const duration = Math.max(0, score.duration);
  const timings = score.timings;

  let playing = false;
  let rate = 1;
  let loop = false;
  /** 일시정지·정지 시 기억해 두는 1배속 악보 기준 재생 위치(초). */
  let offsetSec = 0;
  /** 재생 시작 시점의 AudioContext 시각(초). */
  let startAudioTime = 0;
  /** 다음에 스케줄할 음표 인덱스. */
  let nextIndex = 0;
  let schedulerTimer: number | null = null;
  let rafId: number | null = null;
  let destroyed = false;
  let lastSliceIndex = -1;
  const voices = new Set<ActiveVoice>();

  const scoreTimeNow = (): number => {
    if (!playing || !sharedContext) return offsetSec;
    return offsetSec + Math.max(0, sharedContext.currentTime - startAudioTime) * rate;
  };

  const getState = (): AbcPlayerState => {
    const currentSec = Math.min(duration, Math.max(0, scoreTimeNow()));
    return {
      playing,
      progress: duration > 0 ? Math.min(1, currentSec / duration) : 0,
      currentSec,
      duration,
      rate,
      loop,
    };
  };

  const emitState = () => {
    if (!destroyed) callbacks.onState?.(getState());
  };

  const clearHighlight = () => {
    if (lastSliceIndex !== -1) {
      lastSliceIndex = -1;
      if (!destroyed) callbacks.onHighlight?.([]);
    }
  };

  const stopVoices = () => {
    const now = sharedContext?.currentTime ?? 0;
    for (const v of [...voices]) v.stop(now);
    voices.clear();
  };

  const clearTimers = () => {
    if (schedulerTimer !== null) {
      window.clearInterval(schedulerTimer);
      schedulerTimer = null;
    }
    if (rafId !== null) {
      window.cancelAnimationFrame(rafId);
      rafId = null;
    }
  };

  const findNextIndex = (sec: number): number => {
    let lo = 0;
    let hi = notes.length;
    while (lo < hi) {
      const mid = (lo + hi) >>> 1;
      if (notes[mid]!.start < sec - 0.001) lo = mid + 1;
      else hi = mid;
    }
    return lo;
  };

  const updateHighlight = (sec: number) => {
    if (timings.length === 0) return;
    let found = -1;
    for (let i = 0; i < timings.length; i += 1) {
      const slice = timings[i]!;
      if (sec >= slice.startSec && sec < slice.endSec) {
        found = i;
        break;
      }
    }
    if (found !== lastSliceIndex) {
      lastSliceIndex = found;
      if (!destroyed) callbacks.onHighlight?.(found >= 0 ? timings[found]!.elements : []);
    }
  };

  const scheduleChunk = () => {
    if (!playing || !sharedContext || !sharedMaster) return;
    const now = sharedContext.currentTime;
    const currentScoreSec = scoreTimeNow();
    const horizonScoreSec = currentScoreSec + LOOKAHEAD_SEC * rate;

    while (nextIndex < notes.length) {
      const note = notes[nextIndex]!;
      if (note.start > horizonScoreSec) break;
      const delaySec = (note.start - currentScoreSec) / rate;
      const audioAt = Math.max(now, now + delaySec);
      const durSec = Math.max(0.03, note.duration / rate);
      triggerPianoNote(sharedContext, sharedMaster, note.pitch, note.cents, audioAt, durSec, note.volume, voices);
      nextIndex += 1;
    }
  };

  const pause = () => {
    if (!playing) return;
    offsetSec = Math.min(duration, Math.max(0, scoreTimeNow()));
    playing = false;
    clearTimers();
    stopVoices();
    if (activeStopper === stop) activeStopper = null;
    emitState();
  };

  const stop = () => {
    playing = false;
    offsetSec = 0;
    nextIndex = 0;
    clearTimers();
    stopVoices();
    clearHighlight();
    if (activeStopper === stop) activeStopper = null;
    emitState();
  };

  const tick = () => {
    if (!playing || destroyed) return;
    const currentSec = scoreTimeNow();
    if (currentSec >= duration) {
      if (loop && duration > 0) {
        offsetSec = 0;
        startAudioTime = sharedContext!.currentTime;
        nextIndex = 0;
        lastSliceIndex = -1;
        scheduleChunk();
        updateHighlight(0);
        emitState();
        rafId = window.requestAnimationFrame(tick);
        return;
      }
      stop();
      return;
    }
    updateHighlight(currentSec);
    emitState();
    rafId = window.requestAnimationFrame(tick);
  };

  const play = async (): Promise<boolean> => {
    if (destroyed || duration <= 0 || notes.length === 0) return false;
    const engine = getAudioEngine();
    if (!engine) return false;

    if (activeStopper && activeStopper !== stop) activeStopper();
    activeStopper = stop;

    if (engine.ctx.state === "suspended") {
      try {
        await engine.ctx.resume();
      } catch {
        return false;
      }
    }
    if (destroyed) return false;

    if (offsetSec >= duration - 0.01) offsetSec = 0;
    playing = true;
    startAudioTime = engine.ctx.currentTime;
    nextIndex = findNextIndex(offsetSec);
    scheduleChunk();
    schedulerTimer = window.setInterval(scheduleChunk, SCHEDULER_INTERVAL_MS);
    updateHighlight(offsetSec);
    emitState();
    rafId = window.requestAnimationFrame(tick);
    return true;
  };

  const seek = (fraction: number) => {
    const clamped = Math.min(1, Math.max(0, fraction));
    const target = clamped * duration;
    offsetSec = target;
    if (playing && sharedContext) {
      stopVoices();
      startAudioTime = sharedContext.currentTime;
      nextIndex = findNextIndex(offsetSec);
      scheduleChunk();
      updateHighlight(offsetSec);
    } else {
      clearHighlight();
    }
    emitState();
  };

  const setRate = (nextRate: number) => {
    if (!Number.isFinite(nextRate) || nextRate <= 0) return;
    if (playing && sharedContext) {
      offsetSec = Math.min(duration, Math.max(0, scoreTimeNow()));
      startAudioTime = sharedContext.currentTime;
      stopVoices();
      rate = nextRate;
      nextIndex = findNextIndex(offsetSec);
      scheduleChunk();
    } else {
      rate = nextRate;
    }
    emitState();
  };

  const setLoop = (nextLoop: boolean) => {
    loop = nextLoop;
    emitState();
  };

  const destroy = () => {
    if (destroyed) return;
    destroyed = true;
    playing = false;
    clearTimers();
    stopVoices();
    if (activeStopper === stop) activeStopper = null;
  };

  return { play, pause, stop, seek, setRate, setLoop, getState, destroy };
}
