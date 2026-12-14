---
"@gogum4/editor-schema": minor
"@gogum4/editor-core": minor
"@gogum4/editor-react": minor
---

` ```abc ` 악보 블록 아래에 접고 펼치는 **가상 피아노 건반 입력기(`AbcKeyboard`)** 를 더한다(본문 스키마 변경 없음).

- **`@gogum4/editor-schema/abc`**: 조표 인식 MIDI→ABC 음표 변환(`detectAbcKey`·`isFlatAbcKey`·`keySignatureAccidentals`·`midiToAbcPitch`·`formatAbcNotes`)과 본문 토큰 편집(`appendAbcToken`·`removeLastAbcToken`) 순수 함수 추가.
- **`@gogum4/editor-core`**: 건반 입력기 한/영 화면 글(`strings.abc.keyboard`) 추가.
- **`@gogum4/editor-react`**: `AbcPreview` 막대에 "건반 입력" 토글 단추와 2옥타브 가상 피아노 건반 패널 추가 — 단음/화음 모드(화음 쌓기·미리듣기·삽입), 음표 길이(`1/2`·`1`·`3/2`·`2`·`4`), 조표 인식 ♯/♭ 전환, 옥타브 이동(`C2`~`C6`), 쉼표·마디선·마지막 음 지우기, 건반 입력 시 지연 없는 즉시 오선보 갱신.
