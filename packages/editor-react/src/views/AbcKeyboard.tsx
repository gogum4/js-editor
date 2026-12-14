import { useMemo, useState } from "react";

import { auditionAbcNotes } from "@gogum4/editor-core";
import { appendAbcToken, detectAbcKey, formatAbcNotes, isFlatAbcKey, removeLastAbcToken } from "@gogum4/editor-schema/abc";
import { useEditorStrings } from "../context";

interface KeyDef {
  midi: number;
  name: string;
  isBlack: boolean;
  /** 흰 건반 순번(0~14). 검은 건반은 바로 왼쪽 흰 건반의 순번. */
  whiteIndex: number;
}

const WHITE_OFFSETS = [
  { semi: 0, name: "C", hasBlackAfter: true, blackName: "C#" },
  { semi: 2, name: "D", hasBlackAfter: true, blackName: "D#" },
  { semi: 4, name: "E", hasBlackAfter: false, blackName: "" },
  { semi: 5, name: "F", hasBlackAfter: true, blackName: "F#" },
  { semi: 7, name: "G", hasBlackAfter: true, blackName: "G#" },
  { semi: 9, name: "A", hasBlackAfter: true, blackName: "A#" },
  { semi: 11, name: "B", hasBlackAfter: false, blackName: "" },
] as const;

const LENGTH_OPTIONS = [
  { suffix: "/", label: "1/2" },
  { suffix: "", label: "1" },
  { suffix: "3/2", label: "3/2" },
  { suffix: "2", label: "2" },
  { suffix: "4", label: "4" },
] as const;

const MIN_OCTAVE = 2;
const MAX_OCTAVE = 4;
const WHITE_KEY_COUNT = 15; // 2옥타브 + 맨 위 C

function buildKeys(baseOctave: number): { whites: KeyDef[]; blacks: KeyDef[] } {
  const whites: KeyDef[] = [];
  const blacks: KeyDef[] = [];
  let whiteIndex = 0;

  for (let oct = baseOctave; oct < baseOctave + 2; oct += 1) {
    const baseMidi = (oct + 1) * 12;
    for (const def of WHITE_OFFSETS) {
      whites.push({ midi: baseMidi + def.semi, name: `${def.name}${oct}`, isBlack: false, whiteIndex });
      if (def.hasBlackAfter) {
        blacks.push({ midi: baseMidi + def.semi + 1, name: `${def.blackName}${oct}`, isBlack: true, whiteIndex });
      }
      whiteIndex += 1;
    }
  }
  const topOct = baseOctave + 2;
  whites.push({ midi: (topOct + 1) * 12, name: `C${topOct}`, isBlack: false, whiteIndex });
  return { whites, blacks };
}

/**
 * ABC 악보 아래에 펼쳐 쓰는 미니 피아노 건반 입력기.
 * 단음 모드에서는 누른 음이 즉시 소리와 함께 악보에 들어가고,
 * 화음 모드에서는 여러 음을 쌓아 미리 들어 본 뒤 `[CEGB]` 형태로 한 번에 넣는다.
 */
export function AbcKeyboard({ source, onChangeSource }: { source: string; onChangeSource: (next: string) => void }) {
  const strings = useEditorStrings().abc.keyboard;
  const [mode, setMode] = useState<"single" | "chord">("single");
  const [chordPitches, setChordPitches] = useState<number[]>([]);
  const [lengthSuffix, setLengthSuffix] = useState<string>("");
  const [baseOctave, setBaseOctave] = useState<number>(3);
  const [accPref, setAccPref] = useState<"auto" | "sharp" | "flat">("auto");

  const key = useMemo(() => detectAbcKey(source), [source]);
  const preferFlats = accPref === "auto" ? isFlatAbcKey(key) : accPref === "flat";
  const { whites, blacks } = useMemo(() => buildKeys(baseOctave), [baseOctave]);

  const chordPreview = useMemo(
    () => (chordPitches.length > 0 ? formatAbcNotes(chordPitches, lengthSuffix, { key, preferFlats }) : ""),
    [chordPitches, lengthSuffix, key, preferFlats],
  );

  const pushToken = (token: string) => {
    if (!token) return;
    onChangeSource(appendAbcToken(source, token));
  };

  const onPressKey = (midi: number) => {
    if (mode === "single") {
      void auditionAbcNotes([midi], 0.55);
      pushToken(formatAbcNotes([midi], lengthSuffix, { key, preferFlats }));
      return;
    }
    setChordPitches((prev) => {
      if (prev.includes(midi)) return prev.filter((p) => p !== midi);
      void auditionAbcNotes([midi], 0.55);
      return [...prev, midi].sort((a, b) => a - b);
    });
  };

  const commitChord = () => {
    if (chordPitches.length === 0) return;
    void auditionAbcNotes(chordPitches, 0.7);
    pushToken(formatAbcNotes(chordPitches, lengthSuffix, { key, preferFlats }));
    setChordPitches([]);
  };

  const previewChord = () => {
    if (chordPitches.length === 0) return;
    void auditionAbcNotes(chordPitches, 0.75);
  };

  const keepFocus = (event: React.MouseEvent) => event.preventDefault();

  return (
    <div className="abc-keyboard" role="region" aria-label={strings.label} contentEditable={false}>
      <div className="abc-kb-bar">
        <div className="abc-kb-group" role="group" aria-label={strings.label}>
          <button
            type="button"
            className="abc-kb-btn"
            data-abc-kb="single"
            aria-pressed={mode === "single"}
            onMouseDown={keepFocus}
            onClick={() => {
              setMode("single");
              setChordPitches([]);
            }}
          >
            {strings.single}
          </button>
          <button
            type="button"
            className="abc-kb-btn"
            data-abc-kb="chord"
            aria-pressed={mode === "chord"}
            onMouseDown={keepFocus}
            onClick={() => setMode("chord")}
          >
            {strings.chord}
          </button>
        </div>

        <div className="abc-kb-group" role="group" aria-label={strings.length}>
          {LENGTH_OPTIONS.map((opt) => (
            <button
              key={opt.label}
              type="button"
              className="abc-kb-btn abc-kb-len"
              data-abc-len={opt.label}
              aria-pressed={lengthSuffix === opt.suffix}
              title={`${strings.length}: ${opt.label}`}
              onMouseDown={keepFocus}
              onClick={() => setLengthSuffix(opt.suffix)}
            >
              {opt.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          className="abc-kb-btn"
          data-abc-kb="accidental"
          aria-label={strings.accidental}
          title={strings.accidental}
          onMouseDown={keepFocus}
          onClick={() => setAccPref(preferFlats ? "sharp" : "flat")}
        >
          {preferFlats ? "♭" : "♯"}
        </button>

        <div className="abc-kb-group">
          <button
            type="button"
            className="abc-kb-btn"
            data-abc-kb="oct-down"
            aria-label={strings.octaveDown}
            title={strings.octaveDown}
            disabled={baseOctave <= MIN_OCTAVE}
            onMouseDown={keepFocus}
            onClick={() => setBaseOctave((o) => Math.max(MIN_OCTAVE, o - 1))}
          >
            ◀
          </button>
          <span className="abc-kb-oct" aria-hidden="true">
            C{baseOctave}–C{baseOctave + 2}
          </span>
          <button
            type="button"
            className="abc-kb-btn"
            data-abc-kb="oct-up"
            aria-label={strings.octaveUp}
            title={strings.octaveUp}
            disabled={baseOctave >= MAX_OCTAVE}
            onMouseDown={keepFocus}
            onClick={() => setBaseOctave((o) => Math.min(MAX_OCTAVE, o + 1))}
          >
            ▶
          </button>
        </div>

        <div className="abc-kb-group abc-kb-actions">
          <button
            type="button"
            className="abc-kb-btn"
            data-abc-kb="rest"
            onMouseDown={keepFocus}
            onClick={() => pushToken(`z${lengthSuffix}`)}
          >
            {strings.rest}
          </button>
          <button
            type="button"
            className="abc-kb-btn"
            data-abc-kb="bar"
            onMouseDown={keepFocus}
            onClick={() => pushToken("|")}
          >
            {strings.bar}
          </button>
          <button
            type="button"
            className="abc-kb-btn"
            data-abc-kb="undo"
            aria-label={strings.undo}
            title={strings.undo}
            onMouseDown={keepFocus}
            onClick={() => onChangeSource(removeLastAbcToken(source))}
          >
            ⌫
          </button>
        </div>
      </div>

      {mode === "chord" && (
        <div className="abc-kb-chord-bar">
          <code className="abc-kb-chord-preview">{chordPreview || "…"}</code>
          <button
            type="button"
            className="abc-kb-btn"
            data-abc-kb="chord-preview"
            disabled={chordPitches.length === 0}
            onMouseDown={keepFocus}
            onClick={previewChord}
          >
            {strings.previewChord}
          </button>
          <button
            type="button"
            className="abc-kb-btn abc-kb-primary"
            data-abc-kb="chord-insert"
            disabled={chordPitches.length === 0}
            onMouseDown={keepFocus}
            onClick={commitChord}
          >
            {strings.insertChord}
          </button>
          <button
            type="button"
            className="abc-kb-btn"
            data-abc-kb="chord-clear"
            disabled={chordPitches.length === 0}
            onMouseDown={keepFocus}
            onClick={() => setChordPitches([])}
          >
            {strings.clearChord}
          </button>
        </div>
      )}

      <div className="abc-kb-keys">
        {whites.map((k) => {
          const selected = chordPitches.includes(k.midi);
          return (
            <button
              key={k.midi}
              type="button"
              className="abc-key-white"
              data-midi={k.midi}
              data-selected={selected ? "true" : undefined}
              aria-label={k.name}
              aria-pressed={mode === "chord" ? selected : undefined}
              onMouseDown={keepFocus}
              onClick={() => onPressKey(k.midi)}
            >
              {k.name.startsWith("C") && <span className="abc-key-label">{k.name}</span>}
            </button>
          );
        })}
        {blacks.map((k) => {
          const selected = chordPitches.includes(k.midi);
          return (
            <button
              key={k.midi}
              type="button"
              className="abc-key-black"
              data-midi={k.midi}
              data-selected={selected ? "true" : undefined}
              aria-label={k.name}
              aria-pressed={mode === "chord" ? selected : undefined}
              style={{ left: `calc(${k.whiteIndex + 1} * (100% / ${WHITE_KEY_COUNT}))` }}
              onMouseDown={keepFocus}
              onClick={() => onPressKey(k.midi)}
            />
          );
        })}
      </div>
    </div>
  );
}
