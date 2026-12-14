---
"@gogum4/editor-schema": minor
"@gogum4/editor-core": minor
"@gogum4/editor-react": minor
"@gogum4/editor-render": minor
---

` ```abc ` 코드 블록으로 악보를 그리고 오프라인에서 소리를 듣는 기능을 더한다(본문 스키마·Markdown 왕복은 그대로다).

- **`@gogum4/editor-schema`**: 언어 선택 목록에 `abc`를 더하고, `@gogum4/editor-schema/abc`(`isAbcLanguage`·`midiToFrequency`·`normalizeAbcTracks`)를 내보낸다.
- **`@gogum4/editor-core`**: `abcjs` 지연 로더(`renderAbcInto`·`renderAbcSvg`·`preloadAbc`·`hasUsedAbc`), 외부 사운드폰트 요청 없이 Web Audio API로 화음·진행을 연주하는 오프라인 피아노/EP 신스(`createAbcPlayer`·`auditionAbcNotes`·`supportsAbcAudio`), 한/영 화면 글(`strings.abc`)을 더한다.
- **`@gogum4/editor-react`**: `abc` 코드 블록 아래에 `AbcPreview`를 그린다 — 다크 모드를 따르는 오선보 SVG, 재생/일시정지·정지·위치 탐색·속도(0.5×~1.5×)·반복 재생, 연주 중인 음표 강조, 음표·화음 클릭 즉시 청음, 크게 보기·SVG 복사·코드 접기.
- **`@gogum4/editor-render`**: 읽기 전용 클라이언트 컴포넌트 `AbcNotation`(선택 peer 의존성 `abcjs`, 서버·JS 꺼짐에서는 `<pre class="abc">` 폴백, 브라우저에서는 SVG 렌더링과 오프라인 재생)을 더한다.
