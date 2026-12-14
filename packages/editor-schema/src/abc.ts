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

// ───────────────────────── 건반 입력용 MIDI → ABC 변환·편집 ─────────────────────────

const SHARP_ORDER = ["F", "C", "G", "D", "A", "E", "B"] as const;
const FLAT_ORDER = ["B", "E", "A", "D", "G", "C", "F"] as const;

/** 장조 기준 5도권 조표 개수(양수=♯ 개수, 음수=♭ 개수). */
const MAJOR_FIFTHS: Readonly<Record<string, number>> = {
  Cb: -7,
  Gb: -6,
  Db: -5,
  Ab: -4,
  Eb: -3,
  Bb: -2,
  F: -1,
  C: 0,
  G: 1,
  D: 2,
  A: 3,
  E: 4,
  B: 5,
  "F#": 6,
  "C#": 7,
};

/** 선법별 5도권 보정(장조 대비). */
const MODE_FIFTHS_SHIFT: Readonly<Record<string, number>> = {
  "": 0,
  maj: 0,
  ion: 0,
  lyd: 1,
  mix: -1,
  dor: -2,
  m: -3,
  min: -3,
  aeo: -3,
  phr: -4,
  loc: -5,
};

const NATURAL_SEMITONE: Readonly<Record<string, number>> = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
const LETTERS = ["C", "D", "E", "F", "G", "A", "B"] as const;
const SHARP_SPELLING = ["C", "^C", "D", "^D", "E", "F", "^F", "G", "^G", "A", "^A", "B"] as const;
const FLAT_SPELLING = ["C", "_D", "D", "_E", "E", "F", "_G", "G", "_A", "A", "_B", "B"] as const;

function keyFifths(key: string | null | undefined): number {
  if (!key) return 0;
  const m = /^\s*([A-Ga-g])([#b]?)(maj|min|ion|dor|phr|lyd|mix|aeo|loc|m)?/i.exec(key);
  if (!m) return 0;
  const root = `${m[1]!.toUpperCase()}${m[2] ?? ""}`;
  const base = MAJOR_FIFTHS[root];
  if (base === undefined) return 0;
  const mode = (m[3] ?? "").toLowerCase();
  const shift = MODE_FIFTHS_SHIFT[mode] ?? 0;
  const total = base + shift;
  return total >= -7 && total <= 7 ? total : 0;
}

/** ABC 소스에서 마지막으로 선언된 조표(`K:` 또는 `[K:]`)를 찾는다. 없으면 null. */
export function detectAbcKey(source: string): string | null {
  let found: string | null = null;
  const re = /(?:^|\n)K:\s*([A-Ga-g][#b]?(?:maj|min|ion|dor|phr|lyd|mix|aeo|loc|m)?)|\[K:\s*([A-Ga-g][#b]?(?:maj|min|ion|dor|phr|lyd|mix|aeo|loc|m)?)/gi;
  for (const m of source.matchAll(re)) {
    found = m[1] ?? m[2] ?? found;
  }
  return found;
}

/** 플랫 조표인지 여부(건반 임시표 기본값 선택에 쓴다). */
export function isFlatAbcKey(key: string | null | undefined): boolean {
  return keyFifths(key) < 0;
}

/** 조표가 각 음이름(`C`~`B`)에 거는 임시표(`-1`=♭, `0`=제자리, `+1`=♯). */
export function keySignatureAccidentals(key: string | null | undefined): Record<string, number> {
  const acc: Record<string, number> = { C: 0, D: 0, E: 0, F: 0, G: 0, A: 0, B: 0 };
  const fifths = keyFifths(key);
  if (fifths > 0) {
    for (let i = 0; i < fifths; i += 1) acc[SHARP_ORDER[i]!] = 1;
  } else if (fifths < 0) {
    for (let i = 0; i < -fifths; i += 1) acc[FLAT_ORDER[i]!] = -1;
  }
  return acc;
}

function formatLetterOctave(letter: string, octave: number): string {
  if (octave <= 4) return `${letter.toUpperCase()}${",".repeat(4 - octave)}`;
  return `${letter.toLowerCase()}${"'".repeat(octave - 5)}`;
}

/**
 * MIDI 음높이 번호를 ABC 음표 글자로 바꾼다.
 * 조표(`key`)를 주면 조표에 이미 포함된 음은 불필요한 임시표를 생략하고, 조표와 다른 흰 건반에는 제자리표(`=`)를 붙인다.
 */
export function midiToAbcPitch(
  midi: number,
  options: { key?: string | null; preferFlats?: boolean } = {},
): string {
  const rounded = Math.round(midi);
  const pc = ((rounded % 12) + 12) % 12;
  const keyAcc = keySignatureAccidentals(options.key);

  // 1) 조표가 이미 그 반음에 해당하는 음이름을 갖고 있으면 임시표 없이 그대로 쓴다(예: K:G에서 F# → F, K:F에서 Bb → B).
  for (const letter of LETTERS) {
    const acc = keyAcc[letter]!;
    const semi = (NATURAL_SEMITONE[letter]! + acc + 12) % 12;
    if (semi === pc) {
      const octave = Math.floor((rounded - acc) / 12) - 1;
      return formatLetterOctave(letter, octave);
    }
  }

  // 2) 흰 건반인데 조표 때문에 ♯/♭이 걸려 있으면 제자리표(`=`)를 붙인다(예: K:G에서 F → =F).
  for (const letter of LETTERS) {
    if (NATURAL_SEMITONE[letter] === pc) {
      const octave = Math.floor(rounded / 12) - 1;
      return `=${formatLetterOctave(letter, octave)}`;
    }
  }

  // 3) 검은 건반(조표 밖 임시표): preferFlats 설정에 따라 ♯ 또는 ♭으로 적는다.
  const useFlat = options.preferFlats ?? isFlatAbcKey(options.key);
  const raw = useFlat ? FLAT_SPELLING[pc]! : SHARP_SPELLING[pc]!;
  const prefix = raw[0] === "^" || raw[0] === "_" ? raw[0] : "";
  const letter = prefix ? raw[1]! : raw[0]!;
  const acc = prefix === "^" ? 1 : prefix === "_" ? -1 : 0;
  const octave = Math.floor((rounded - acc) / 12) - 1;
  return `${prefix}${formatLetterOctave(letter, octave)}`;
}

/** 하나 이상의 MIDI 음높이와 길이 접미사(`""`, `"2"`, `"/"` 등)를 ABC 단음·화음 토큰으로 만든다. */
export function formatAbcNotes(
  pitches: readonly number[],
  lengthSuffix = "",
  options: { key?: string | null; preferFlats?: boolean } = {},
): string {
  const unique = [...new Set(pitches.map((p) => Math.round(p)))].sort((a, b) => a - b);
  if (unique.length === 0) return "";
  if (unique.length === 1) return `${midiToAbcPitch(unique[0]!, options)}${lengthSuffix}`;
  return `[${unique.map((p) => midiToAbcPitch(p, options)).join("")}]${lengthSuffix}`;
}

const DEFAULT_ABC_HEADER = "X:1\nM:4/4\nL:1/4\nK:C\n";

/** ABC 본문 끝에 새 토큰(음표·화음·쉼표·마디선)을 덧붙인다. 끝세로줄(`|]`)이 있으면 그 앞에 끼워 넣는다. */
export function appendAbcToken(source: string, token: string): string {
  const clean = token.trim();
  if (!clean) return source;
  if (source.trim().length === 0) return `${DEFAULT_ABC_HEADER}${clean}`;

  const endBar = /([ \t]*\|\]\s*)$/.exec(source);
  if (endBar) {
    const body = source.slice(0, endBar.index).replace(/[ \t]+$/, "");
    const suffix = endBar[1]!.trimStart();
    const sep = body.length === 0 || body.endsWith("\n") ? "" : " ";
    return `${body}${sep}${clean} ${suffix}`;
  }

  const trimmedRight = source.replace(/[ \t]+$/, "");
  const sep = trimmedRight.length === 0 || trimmedRight.endsWith("\n") ? "" : " ";
  return `${trimmedRight}${sep}${clean}`;
}

/** 마지막 본문 토큰(음표·화음·쉼표·마디선)을 하나 지운다. 헤더 줄(`X:`·`K:`·`%%`)은 건드리지 않는다. */
export function removeLastAbcToken(source: string): string {
  if (source.trim().length === 0) return source;

  const endBar = /([ \t]*\|\]\s*)$/.exec(source);
  const tail = endBar ? endBar[1]! : "";
  const main = endBar ? source.slice(0, endBar.index) : source;

  const lines = main.split("\n");
  // 끝의 빈 줄을 건너뛰고 마지막 본문 줄을 찾는다.
  let idx = lines.length - 1;
  while (idx >= 0 && lines[idx]!.trim() === "") idx -= 1;
  if (idx < 0) return source;

  const line = lines[idx]!;
  // 헤더 줄·지시어 줄은 지우지 않는다.
  if (/^\s*(?:[A-Za-z]:|%%)/.test(line)) return source;

  const trimmed = line.replace(/[ \t]+$/, "");
  // 마지막 공백 뒤 토큰 하나(또는 줄 전체가 토큰 하나면 빈 줄)를 제거한다.
  const space = trimmed.lastIndexOf(" ");
  lines[idx] = space >= 0 ? trimmed.slice(0, space) : "";

  const nextMain = lines.join("\n");
  if (!tail) return nextMain;
  const cleanMain = nextMain.replace(/[ \t]+$/, "");
  const joiner = cleanMain.endsWith("\n") || cleanMain === "" ? "" : " ";
  return `${cleanMain}${joiner}${tail.trimStart()}`;
}

