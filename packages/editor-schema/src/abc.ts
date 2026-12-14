/**
 * ABC 악보(` ```abc ` 코드 블록)의 순수 규칙.
 * 노드를 더하지 않는다 — 언어가 `abc`인 일반 코드 블록이고(mermaid·plot과 같은 방식), 편집기·렌더러가
 * `abcjs`로 오선보를 그리고 내장 Web Audio 신스로 소리를 낸다. 그래서 본문 스키마와 Markdown 왕복은 그대로다.
 */

export const ABC_LANGUAGE = "abc";

/** 코드 블록의 언어가 ABC 악보인지(대소문자·공백 무시). */
export function isAbcLanguage(language: string | null | undefined): boolean {
  return typeof language === "string" && language.trim().toLowerCase() === ABC_LANGUAGE;
}

/** MIDI 음높이 번호(69 = A4 = 440Hz)와 센트 오프셋을 진동수(Hz)로 바꾼다. */
export function midiToFrequency(pitch: number, cents = 0): number {
  return 440 * Math.pow(2, (pitch - 69 + cents / 100) / 12);
}

/** 1배속 기준으로 정규화된 음표 이벤트(초 단위). */
export interface AbcNoteEvent {
  pitch: number;
  cents: number;
  /** 시작 시각(초). */
  start: number;
  /** 지속 시간(초). */
  duration: number;
  /** 음량(0~1). */
  volume: number;
}

/** `abcjs`의 `TuneObject.setUpAudio()`가 돌려주는 트랙 항목 가운데 우리가 읽는 최소 모양. */
export interface AbcTrackEventLike {
  cmd?: string;
  pitch?: number;
  start?: number;
  duration?: number;
  gap?: number;
  volume?: number;
  cents?: number;
}

export interface NormalizedAbcAudio {
  /** 시작 시각 순으로 정렬된 음표 목록. */
  notes: AbcNoteEvent[];
  /** 전체 길이(초). */
  duration: number;
}

/** 지나치게 짧은 음표가 클릭음처럼 끊기지 않게 최소 지속 시간을 둔다. */
const MIN_NOTE_DURATION_SEC = 0.04;

/**
 * `abcjs`의 `setUpAudio()` 트랙(온음표 단위)을 Web Audio 재생용 초 단위 음표 목록으로 바꾼다.
 * `secondsPerWholeNote = millisecondsPerMeasure / 1000 / meterSize`.
 */
export function normalizeAbcTracks(
  tracks: readonly (readonly AbcTrackEventLike[])[],
  secondsPerWholeNote: number,
  totalWholeNotes?: number,
): NormalizedAbcAudio {
  if (!Number.isFinite(secondsPerWholeNote) || secondsPerWholeNote <= 0) {
    return { notes: [], duration: 0 };
  }

  const notes: AbcNoteEvent[] = [];
  let maxEnd = 0;

  for (const track of tracks) {
    for (const ev of track) {
      if (ev.cmd !== "note") continue;
      if (typeof ev.pitch !== "number" || !Number.isFinite(ev.pitch)) continue;
      if (typeof ev.start !== "number" || !Number.isFinite(ev.start) || ev.start < 0) continue;
      if (typeof ev.duration !== "number" || !Number.isFinite(ev.duration) || ev.duration <= 0) continue;

      const rawGap = typeof ev.gap === "number" && Number.isFinite(ev.gap) && ev.gap > 0 ? ev.gap : 0;
      const gap = Math.min(rawGap, (ev.duration * 2) / 3);
      const start = ev.start * secondsPerWholeNote;
      const duration = Math.max(MIN_NOTE_DURATION_SEC, (ev.duration - gap) * secondsPerWholeNote);
      const rawVolume = typeof ev.volume === "number" && Number.isFinite(ev.volume) ? ev.volume : 96;
      const volume = Math.min(1, Math.max(0.05, rawVolume / 127));
      const cents = typeof ev.cents === "number" && Number.isFinite(ev.cents) ? ev.cents : 0;

      notes.push({ pitch: ev.pitch, cents, start, duration, volume });
      const end = start + duration;
      if (end > maxEnd) maxEnd = end;
    }
  }

  notes.sort((a, b) => a.start - b.start || a.pitch - b.pitch);

  const declared =
    typeof totalWholeNotes === "number" && Number.isFinite(totalWholeNotes) && totalWholeNotes > 0
      ? totalWholeNotes * secondsPerWholeNote
      : 0;
  return { notes, duration: Math.max(maxEnd, declared) };
}
