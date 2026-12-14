import { type Candidate, MAX_CANDIDATES, MAX_MANUAL_CANDIDATES } from "./words";

/**
 * ` ```abc ` 악보 코드 블록의 문맥별 자동완성.
 * 일반 음표(`CDEF`, `[CEG]`)를 치는 동안에는 방해하지 않고,
 * 지시어(`%%…`), 헤더 값(`K:`·`M:`·`L:`·`Q:`·`V:`), 코드 심볼(`"Cmaj7"`, `"Dm7/F"`), 셈여림·주법 기호(`!fermata!`) 문맥에서만 자동으로 뜬다.
 * `Ctrl+Space`를 누르면 어느 자리에서나 현재 문맥에 맞는 후보를 연다.
 */

export interface AbcCompletionMatch {
  /** 바꿀 시작 오프셋(블록 글자 기준). */
  start: number;
  /** 바꿀 끝 오프셋(보통 커서 자리, 이미 닫는 `!`가 뒤에 있으면 포함한다). */
  end: number;
  /** 후보 앞부분 강조에 쓸 접두사. */
  prefix: string;
  items: Candidate[];
}

const DIRECTIVES: readonly string[] = [
  "%%score {1 | 2}",
  "%%score (1 2) | (3 4)",
  "%%score (1 2)",
  "%%staves {1 2}",
  "%%MIDI program 0",
  "%%MIDI chordprog 0",
  "%%MIDI bassprog 0",
  "%%MIDI gchordon",
  "%%MIDI gchordoff",
  "%%MIDI transpose 0",
  "%%scale 1.0",
  "%%staffsep 46",
  "%%stretchlast 1",
];

const HEADER_TEMPLATES: readonly string[] = [
  "X:1",
  "T:",
  "M:4/4",
  "L:1/4",
  "Q:1/4=100",
  "K:C",
  "V:1 clef=treble",
  "V:2 clef=bass",
  "%%score {1 | 2}",
  "%%score (1 2) | (3 4)",
  "w:",
];

const METERS: readonly string[] = ["4/4", "3/4", "2/4", "6/8", "9/8", "12/8", "2/2", "3/8", "5/4", "7/8", "C", "C|"];

const UNIT_LENGTHS: readonly string[] = ["1/4", "1/8", "1/16", "1/2", "1/1"];

const TEMPOS: readonly string[] = [
  "1/4=60",
  "1/4=72",
  "1/4=84",
  "1/4=96",
  "1/4=100",
  "1/4=108",
  "1/4=120",
  "1/4=140",
  "3/8=60",
  "1/2=60",
];

const COMMON_KEYS: readonly string[] = [
  "C",
  "G",
  "D",
  "A",
  "E",
  "B",
  "F#",
  "F",
  "Bb",
  "Eb",
  "Ab",
  "Db",
  "Am",
  "Em",
  "Bm",
  "F#m",
  "C#m",
  "Dm",
  "Gm",
  "Cm",
  "Fm",
  "Bbm",
];

const KEY_MODES: readonly string[] = ["", "m", "maj", "min", "dor", "phr", "lyd", "mix", "aeo", "loc"];

const VOICE_TEMPLATES: readonly string[] = [
  "1 clef=treble",
  "2 clef=bass",
  '1 clef=treble name="S"',
  '2 clef=treble name="A"',
  '3 clef=bass name="T"',
  '4 clef=bass name="B"',
  "clef=treble",
  "clef=bass",
  "clef=alto",
  "clef=tenor",
  "stem=up",
  "stem=down",
  "merge",
];

const VOICE_PARAMS: readonly string[] = [
  "clef=treble",
  "clef=bass",
  "clef=alto",
  "clef=tenor",
  "clef=treble-8",
  "clef=perc",
  "stem=up",
  "stem=down",
  'name=""',
  'snm=""',
  "merge",
  "transpose=0",
];

const CHORD_QUALITIES: readonly string[] = [
  "",
  "m",
  "7",
  "maj7",
  "m7",
  "m7b5",
  "dim7",
  "dim",
  "aug",
  "mMaj7",
  "sus4",
  "sus2",
  "7sus4",
  "6",
  "m6",
  "add9",
  "9",
  "maj9",
  "m9",
  "7b9",
  "7#9",
  "7#11",
  "7b13",
  "7alt",
  "11",
  "13",
];

const DEFAULT_CHORDS: readonly string[] = ["C", "Cmaj7", "Dm7", "Em7", "Fmaj7", "G7", "Am7", "Bm7b5", "C7", "F", "G", "Am"];

const DECORATIONS: readonly string[] = [
  "!p!",
  "!pp!",
  "!mp!",
  "!mf!",
  "!f!",
  "!ff!",
  "!sfz!",
  "!fp!",
  "!crescendo(!",
  "!crescendo)!",
  "!diminuendo(!",
  "!diminuendo)!",
  "!fermata!",
  "!trill!",
  "!accent!",
  "!tenuto!",
  "!staccato!",
  "!marcato!",
  "!arpeggio!",
  "!breath!",
  "!turn!",
  "!mordent!",
  "!segno!",
  "!coda!",
  "!D.C.!",
  "!D.S.!",
  "!fine!",
  "!upbow!",
  "!downbow!",
];

const INLINE_SNIPPETS: readonly string[] = [
  "[K:C]",
  "[M:3/4]",
  "[L:1/8]",
  "[Q:1/4=120]",
  "!fermata!",
  "!arpeggio!",
  "!mf!",
  "!crescendo(!",
  "!crescendo)!",
  "|]",
  ":||:",
];

const PITCH_TO_SEMITONE: Readonly<Record<string, number>> = {
  C: 0,
  "C#": 1,
  Db: 1,
  D: 2,
  "D#": 3,
  Eb: 3,
  E: 4,
  F: 5,
  "F#": 6,
  Gb: 6,
  G: 7,
  "G#": 8,
  Ab: 8,
  A: 9,
  "A#": 10,
  Bb: 10,
  B: 11,
};

const SHARP_NAMES = ["C", "C#", "D", "D#", "E", "F", "F#", "G", "G#", "A", "A#", "B"] as const;
const FLAT_NAMES = ["C", "Db", "D", "Eb", "E", "F", "Gb", "G", "Ab", "A", "Bb", "B"] as const;

/** 코드 기호(`Dm7`, `Cmaj7` 등)의 자리바꿈(3음·5음·7음) 베이스를 앞쪽에 배치한 슬래시 코드 목록. */
function slashChordsFor(chord: string): string[] {
  const m = /^([A-G](?:#|b)?)(.*)$/.exec(chord);
  if (!m) return [];
  const root = m[1]!;
  const quality = m[2]!;
  const semi = PITCH_TO_SEMITONE[root];
  if (semi === undefined) return [];

  const preferFlats = root.includes("b") || root === "F" || (quality.startsWith("m") && !quality.startsWith("maj") && (root === "D" || root === "G" || root === "C"));
  const names = preferFlats ? FLAT_NAMES : SHARP_NAMES;
  const noteAt = (interval: number) => names[(semi + interval) % 12]!;

  const isMinor = quality.startsWith("m") && !quality.startsWith("maj");
  const isDim = quality.startsWith("dim");
  const isAug = quality.startsWith("aug");
  const isSus4 = quality.includes("sus4");
  const isSus2 = quality.includes("sus2");

  const third = isSus4 ? 5 : isSus2 ? 2 : isMinor || isDim ? 3 : 4;
  const fifth = isDim || quality.includes("b5") ? 6 : isAug ? 8 : 7;
  const seventh = quality.includes("maj7") || quality.includes("Maj7") ? 11 : isDim && quality.includes("7") ? 9 : 10;

  const ordered = [noteAt(third), noteAt(fifth), noteAt(seventh)];
  for (const name of names) {
    if (name !== root && !ordered.includes(name)) ordered.push(name);
  }
  return ordered.map((bass) => `${chord}/${bass}`);
}

function filterCandidates(
  entries: readonly Candidate[],
  prefix: string,
  limit: number,
  options: { caseSensitive?: boolean; keepExact?: boolean } = {},
): Candidate[] {
  const { caseSensitive = false, keepExact = false } = options;
  const needle = caseSensitive ? prefix : prefix.toLowerCase();
  const seen = new Set<string>();
  const matched: Candidate[] = [];
  for (const entry of entries) {
    if (seen.has(entry.word)) continue;
    seen.add(entry.word);
    const hay = caseSensitive ? entry.word : entry.word.toLowerCase();
    if (!hay.startsWith(needle)) continue;
    if (!keepExact && needle.length > 0 && hay === needle) continue;
    matched.push(entry);
  }
  // 대소문자까지 일치하는 항목을 앞으로, 나머지는 목록 본래 순서(화성학 빈도순)를 유지한다.
  return matched
    .sort((a, b) => {
      const exactA = a.word.startsWith(prefix) ? 0 : 1;
      const exactB = b.word.startsWith(prefix) ? 0 : 1;
      return exactA - exactB;
    })
    .slice(0, limit);
}

/** 주어진 줄 문자열에서 닫히지 않은 문자(따옴표·느낌표)의 마지막 인덱스를 찾는다. 짝이 맞으면 -1. */
function unclosedIndex(line: string, ch: string): number {
  let last = -1;
  let count = 0;
  for (let i = 0; i < line.length; i += 1) {
    if (line[i] === ch && line[i - 1] !== "\\") {
      count += 1;
      last = i;
    }
  }
  return count % 2 === 1 ? last : -1;
}

/**
 * `abc` 코드 블록의 커서 위치에서 문맥에 맞는 자동완성 후보를 계산한다.
 * `manual`이 false면 문맥 트리거(지시어·헤더 값·코드 따옴표·기호 `!`)에서만 열리고, 일반 음표 입력 중에는 null을 돌려준다.
 */
export function abcCompletion(
  text: string,
  offset: number,
  options: { manual?: boolean; limit?: number } = {},
): AbcCompletionMatch | null {
  const manual = options.manual === true;
  const limit = options.limit ?? (manual ? MAX_MANUAL_CANDIDATES : MAX_CANDIDATES);

  const lineStart = text.lastIndexOf("\n", offset - 1) + 1;
  const nextNl = text.indexOf("\n", offset);
  const lineEnd = nextNl < 0 ? text.length : nextNl;
  const before = text.slice(lineStart, offset);
  const after = text.slice(offset, lineEnd);

  // 자동 호출일 때 단어 한가운데를 고치는 중이면 띄우지 않는다.
  if (!manual && after.length > 0 && /[A-Za-z0-9_#=/+-]/.test(after[0]!)) {
    return null;
  }

  // 1) 지시어 (`%%...`)
  if (before.startsWith("%%")) {
    const items = filterCandidates(
      DIRECTIVES.map((word) => ({ word, kind: "keyword" as const })),
      before,
      limit,
    );
    return items.length > 0 ? { start: lineStart, end: offset, prefix: before, items } : null;
  }

  // 2) 따옴표 안의 코드 심볼 (`"Cmaj7"`, `"Dm7/F"`) — 자동 닫힌 `""` 사이에서도 바로 뜬다.
  const openQuote = unclosedIndex(before, '"');
  if (openQuote >= 0) {
    const inside = before.slice(openQuote + 1);
    const start = lineStart + openQuote + 1;
    // 슬래시 베이스(`"Dm7/` → 자리바꿈 베이스 제안)
    const slash = /^([A-G](?:#|b)?[A-Za-z0-9#b+()-]*)\/([A-G]?[#b]?)$/.exec(inside);
    if (slash) {
      const candidates = slashChordsFor(slash[1]!).map((word) => ({ word, kind: "literal" as const }));
      const items = filterCandidates(candidates, inside, limit, { caseSensitive: true });
      return items.length > 0 ? { start, end: offset, prefix: inside, items } : null;
    }
    // 근음 입력(`"C`, `"Dm`, `"F#`, `"Bb7` 등)
    const chord = /^([A-G](?:#|b)?)([A-Za-z0-9#b+()-]*)$/.exec(inside);
    if (chord) {
      const root = chord[1]!;
      const candidates = CHORD_QUALITIES.map((q) => ({ word: `${root}${q}`, kind: "literal" as const }));
      const items = filterCandidates(candidates, inside, limit, { caseSensitive: true });
      return items.length > 0 ? { start, end: offset, prefix: inside, items } : null;
    }
    if (manual && inside === "") {
      const items = DEFAULT_CHORDS.map((word) => ({ word, kind: "literal" as const })).slice(0, limit);
      return { start, end: offset, prefix: "", items };
    }
    return null;
  }

  // 3) 주법·셈여림 기호 (`!fermata!`, `!crescendo(!`, `!mf!`)
  const openBang = unclosedIndex(before, "!");
  if (openBang >= 0) {
    const inside = before.slice(openBang + 1);
    if (/^[A-Za-z0-9.()<>]*$/.test(inside) && (manual || inside.length >= 1)) {
      const prefix = `!${inside}`;
      const start = lineStart + openBang;
      // 커서 바로 뒤에 이미 닫는 `!`가 있으면 같이 교체해 `!!`가 겹치지 않게 한다.
      const end = after[0] === "!" ? offset + 1 : offset;
      const items = filterCandidates(
        DECORATIONS.map((word) => ({ word, kind: "builtin" as const })),
        prefix,
        limit,
      );
      return items.length > 0 ? { start, end, prefix, items } : null;
    }
  }

  // 4) K: / V: 헤더 뒤의 매개변수 (`clef=treble`, `stem=up`, `name=""` 등)
  const paramMatch = /^(?:[KV]:|.*\[[KV]:).*\s([A-Za-z0-9_=-]*)$/.exec(before);
  if (paramMatch) {
    const prefix = paramMatch[1]!;
    if (manual || prefix.length >= 2) {
      const start = offset - prefix.length;
      const items = filterCandidates(
        VOICE_PARAMS.map((word) => ({ word, kind: "keyword" as const })),
        prefix,
        limit,
      );
      return items.length > 0 ? { start, end: offset, prefix, items } : null;
    }
    return null;
  }

  // 5) K: 조표·모드 (줄 헤더 `K:...` 또는 인라인 `[K:...]`)
  const keyMatch = /^(?:K:|.*\[K:)\s*([A-Ga-g]?[#b]?[A-Za-z]*)$/.exec(before);
  if (keyMatch) {
    const prefix = keyMatch[1]!;
    // `K:C` + Enter가 `K:Cm`으로 바뀌지 않도록 자동 호출은 2글자 이상(모드·임시표 입력 중)에서만 연다.
    if (!manual && prefix.length < 2) return null;
    const start = offset - prefix.length;
    const rootMatch = /^([A-Ga-g][#b]?)/.exec(prefix);
    const root = rootMatch ? rootMatch[1]![0]!.toUpperCase() + rootMatch[1]!.slice(1) : null;
    const pool = root
      ? [
          ...KEY_MODES.map((m) => ({ word: `${root}${m}`, kind: "literal" as const })),
          ...COMMON_KEYS.map((word) => ({ word, kind: "literal" as const })),
        ]
      : COMMON_KEYS.map((word) => ({ word, kind: "literal" as const }));
    const items = filterCandidates(pool, prefix, limit);
    return items.length > 0 ? { start, end: offset, prefix, items } : null;
  }

  // 6) M: 박자 (`4/4`, `3/4`, `6/8` …)
  const meterMatch = /^(?:M:|.*\[M:)\s*([0-9/Cc|]*)$/.exec(before);
  if (meterMatch) {
    const prefix = meterMatch[1]!;
    if (!manual && prefix.length < 1) return null;
    const start = offset - prefix.length;
    const items = filterCandidates(
      METERS.map((word) => ({ word, kind: "literal" as const })),
      prefix,
      limit,
    );
    return items.length > 0 ? { start, end: offset, prefix, items } : null;
  }

  // 7) L: 기본 음가 (`1/4`, `1/8`, `1/16` …)
  const lengthMatch = /^(?:L:|.*\[L:)\s*([0-9/]*)$/.exec(before);
  if (lengthMatch) {
    const prefix = lengthMatch[1]!;
    if (!manual && prefix.length < 1) return null;
    const start = offset - prefix.length;
    const items = filterCandidates(
      UNIT_LENGTHS.map((word) => ({ word, kind: "literal" as const })),
      prefix,
      limit,
    );
    return items.length > 0 ? { start, end: offset, prefix, items } : null;
  }

  // 8) Q: 템포 (`1/4=96`, `1/4=120` …)
  const tempoMatch = /^(?:Q:|.*\[Q:)\s*([0-9/=]*)$/.exec(before);
  if (tempoMatch) {
    const prefix = tempoMatch[1]!;
    if (!manual && prefix.length < 2) return null;
    const start = offset - prefix.length;
    const items = filterCandidates(
      TEMPOS.map((word) => ({ word, kind: "literal" as const })),
      prefix,
      limit,
    );
    return items.length > 0 ? { start, end: offset, prefix, items } : null;
  }

  // 9) V: 성부 선언 (자동 호출은 `clef` 등 2글자 이상일 때만, `V:1` + Enter는 방해하지 않음)
  const voiceMatch = /^V:\s*([A-Za-z0-9_=-]*)$/.exec(before);
  if (voiceMatch) {
    const prefix = voiceMatch[1]!;
    if (!manual && prefix.length < 2) return null;
    const start = offset - prefix.length;
    const items = filterCandidates(
      VOICE_TEMPLATES.map((word) => ({ word, kind: "keyword" as const })),
      prefix,
      limit,
    );
    return items.length > 0 ? { start, end: offset, prefix, items } : null;
  }

  // 10) 수동 호출(Ctrl+Space): 줄 맨 앞이면 헤더 목록, 본문 중간이면 자주 쓰는 인라인 기호·마디선
  if (manual) {
    const trimmed = before.trim();
    if (trimmed === "" || /^[A-Za-z%:]*$/.test(before)) {
      const items = filterCandidates(
        HEADER_TEMPLATES.map((word) => ({ word, kind: "keyword" as const })),
        before,
        limit,
        { keepExact: true },
      );
      if (items.length > 0) return { start: lineStart, end: offset, prefix: before, items };
    }
    const token = /[\[!|:A-Za-z0-9=/]*$/.exec(before)?.[0] ?? "";
    const start = offset - token.length;
    const items = filterCandidates(
      INLINE_SNIPPETS.map((word) => ({ word, kind: "builtin" as const })),
      token,
      limit,
      { keepExact: true },
    );
    if (items.length > 0) return { start, end: offset, prefix: token, items };
  }

  return null;
}
