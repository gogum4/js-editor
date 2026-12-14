# @gogum4/editor-core

## 0.15.0

### Minor Changes

- 752025a: ` ```abc ` 악보 블록 아래에 접고 펼치는 **가상 피아노 건반 입력기(`AbcKeyboard`)** 를 더한다(본문 스키마 변경 없음).
  
  - **`@gogum4/editor-schema/abc`**: 조표 인식 MIDI→ABC 음표 변환(`detectAbcKey`·`isFlatAbcKey`·`keySignatureAccidentals`·`midiToAbcPitch`·`formatAbcNotes`)과 본문 토큰 편집(`appendAbcToken`·`removeLastAbcToken`) 순수 함수 추가.
  - **`@gogum4/editor-core`**: 건반 입력기 한/영 화면 글(`strings.abc.keyboard`) 추가.
  - **`@gogum4/editor-react`**: `AbcPreview` 막대에 "건반 입력" 토글 단추와 2옥타브 가상 피아노 건반 패널 추가 — 단음/화음 모드(화음 쌓기·미리듣기·삽입), 음표 길이(`1/2`·`1`·`3/2`·`2`·`4`), 조표 인식 ♯/♭ 전환, 옥타브 이동(`C2`~`C6`), 쉼표·마디선·마지막 음 지우기, 건반 입력 시 지연 없는 즉시 오선보 갱신.

### Patch Changes

- Updated dependencies [752025a]
  - @gogum4/editor-schema@0.15.0
  - @gogum4/editor-markdown@0.15.0

## 0.14.1

### Patch Changes

- ad044bf: ` ```abc ` 악보 코드 블록에서 문맥별 자동완성을 지원한다(본문 스키마·공개 API 변경 없음).
  
  - **지시어**: `%%` 입력 시 대보표(`%%score {1 | 2}`), 4성부(`%%score (1 2) | (3 4)`), `%%MIDI …` 등 제안
  - **코드 심볼**: 따옴표 `"..."` 안에서 근음 입력 시 화음 후보(`Cmaj7`, `Dm7`, `G7b9`, `m7b5`, `dim7` …)와 슬래시 베이스(`"Dm7/` → `Dm7/F`, `Dm7/A`, `Dm7/C` 등 자리바꿈 우선) 제안
  - **셈여림·주법 기호**: `!` 입력 시 `!fermata!`, `!arpeggio!`, `!mf!`, `!crescendo(!` 등 제안
  - **헤더 값**: `K:`(모드·음자리표), `M:`(박자), `L:`(음가), `Q:`(템포), `V:`(성부·음자리표) 값 제안 — 일반 음표 입력과 `K:C` + Enter는 방해하지 않는다
  - **수동 호출(`Ctrl+Space`)**: 빈 줄·헤더·따옴표·본문 어디서나 현재 문맥의 전체 후보를 연다
- @gogum4/editor-markdown@0.14.1
  - @gogum4/editor-schema@0.14.1

## 0.14.0

### Minor Changes

- bef9111: ` ```abc ` 코드 블록으로 악보를 그리고 오프라인에서 소리를 듣는 기능을 더한다(본문 스키마·Markdown 왕복은 그대로다).
  
  - **`@gogum4/editor-schema`**: 언어 선택 목록에 `abc`를 더하고, `@gogum4/editor-schema/abc`(`isAbcLanguage`·`midiToFrequency`·`normalizeAbcTracks`)를 내보낸다.
  - **`@gogum4/editor-core`**: `abcjs` 지연 로더(`renderAbcInto`·`renderAbcSvg`·`preloadAbc`·`hasUsedAbc`), 외부 사운드폰트 요청 없이 Web Audio API로 화음·진행을 연주하는 오프라인 피아노/EP 신스(`createAbcPlayer`·`auditionAbcNotes`·`supportsAbcAudio`), 한/영 화면 글(`strings.abc`)을 더한다.
  - **`@gogum4/editor-react`**: `abc` 코드 블록 아래에 `AbcPreview`를 그린다 — 다크 모드를 따르는 오선보 SVG, 재생/일시정지·정지·위치 탐색·속도(0.5×~1.5×)·반복 재생, 연주 중인 음표 강조, 음표·화음 클릭 즉시 청음, 크게 보기·SVG 복사·코드 접기.
  - **`@gogum4/editor-render`**: 읽기 전용 클라이언트 컴포넌트 `AbcNotation`(선택 peer 의존성 `abcjs`, 서버·JS 꺼짐에서는 `<pre class="abc">` 폴백, 브라우저에서는 SVG 렌더링과 오프라인 재생)을 더한다.

### Patch Changes

- Updated dependencies [bef9111]
  - @gogum4/editor-schema@0.14.0
  - @gogum4/editor-markdown@0.14.0

## 0.13.2

### Patch Changes

- bd8e6bd: 0.13.1 UI 개선 뒤의 마무리 다듬기와 목차 버그 고침 — 저장 형식(본문 스키마)은 그대로다.
  
  **고침**
  
  - 목차가 제목 안의 페이지 링크 같은 글자 없는 인라인 요소(atom)를 빠뜨리던 것을 고친다(`[[A]], [[B]], 글`이 `, , 글`로, 링크뿐인 제목은 통째로 사라졌다).
    새 포트 `EditorPorts.inlineText`(`text(node)`·`subscribe(listener)`)로 소비자가 자기 노드의 보이는 글자를 알려 주고, 글자가 바뀌면(페이지 이름 바꾸기) 목차가 다시 그려진다.
    코어 노드는 기본 글자(태그 `#이름`, 인용 `[@키]`, 인라인 수식의 LaTeX)를 쓴다. 렌더러의 목차도 `pageLink` 옵션의 글 제목을 넣는다(앵커 id는 그대로).
  - 임베드 iframe이 다 불러오면 `aria-busy`를 지운다.
  - 코드 블록 언어 목록을 `FloatingPanel`로 띄워 좁은 창·나눠 보기에서 오른쪽이 잘리지 않는다(바깥 누름·Esc·스크롤에서 닫힘).
  
  **다듬기**
  
  - `:`만 친 이모지 격자가 두 줄(12칸)을 채운다 — 최근 쓴 것이 앞, 남는 칸은 기본 제안. 글자로 찾는 목록은 8개 그대로.
  - 콜아웃 꾸미기 패널의 프리셋 단추도 본문 배지와 같은 SVG 아이콘(종류 색)으로 그린다. 키보드로 열면 지금 프리셋에 포커스하고 ↑↓←→·Home·End로 단추 사이를 옮긴다.
  - LaTeX 자동완성: 종류는 12px 알약 배지, 활성 행은 다른 메뉴처럼 accent-soft 바탕과 왼쪽 강조 바, 넣을 글의 커서 자리 `▮`는 강조색(`.md-latex-caret`).
  - 링크 편집 폼에 **링크 복사** 단추(걸린 링크가 있을 때, 1.5초 ✓ 알림). `copy` 아이콘과 글(`selection.copyLink`·`linkCopied`·`linkCopyFailed`)을 더한다.
  - 각주: 번호를 Tab으로 포커스할 수 있고(미리보기, Enter·Space는 편집 창), 미리보기 위에 "각주 N"이 보인다. 아래 목록의 빈 각주는 `data-empty="true"`로 기울임·흐린 색.
  - 이미지 크기 배지에 본문 폭 대비 %를 함께 보인다(`360px · 52%`).
  - 인라인 수식 오류에 `--md-danger-soft` 바탕, 마메이드 오류는 연한 위험색 바탕과 왼쪽 선의 배너.
  - 시맨틱 토큰과 값이 같은 원시 `--md-c-*` 색을 그 토큰으로 바꿔 소비자 스킨을 따르게 하고, `--md-success` 토큰을 더한다.
  - `render.css`: h2 밑줄은 편집기처럼 기본 없음(`--md-h2-rule`·`--md-h2-rule-gap`으로 켬), 표 폭 100%와 가로 스크롤 그림자, 코드 블록 `tab-size: 4`, 토글 화살표는 움직임 줄이기에서 전환하지 않는다. 바탕색 변수 `--md-bg`를 더한다.
- @gogum4/editor-markdown@0.13.2
  - @gogum4/editor-schema@0.13.2

## 0.13.1

### Patch Changes

- 7197386: 목차 항목을 누르면 그 제목으로 부드럽게 스크롤한다 — 저장 형식은 그대로다.
  
  - 전에는 바로 뛰었다(`focus()`와 ProseMirror의 `scrollIntoView`가 즉시 이동). 이제 선택만 옮기고 스크롤은 `scrollIntoView({ behavior: "smooth" })`로 한다.
  - 운영체제의 "움직임 줄이기"(`prefers-reduced-motion`)를 켠 사람에게는 이전처럼 바로 옮긴다.
  - 제목에 `scroll-margin-top: 4.5rem`을 두어 위의 고정 도구 막대에 가리지 않는다.
- @gogum4/editor-markdown@0.13.1
  - @gogum4/editor-schema@0.13.1

## 0.13.0

### Minor Changes

- 372a7dd: UI 개편 3b(docs/JS-EDITOR-UI.md): 블록 핸들을 `[+] [⋮⋮]` 듀얼 핸들로 바꾸고 동작 메뉴·드롭 가이드선을 더한다. 저장 형식·Markdown 표기는 그대로다.
  
  - **`+`**: 블록 아래에 빈 문단을 만들고 `/` 명령 메뉴를 연다(그 블록이 이미 빈 문단이면 그 자리에서 연다).
  - **`⋮⋮`**: 끌면 블록 이동, 누르면 블록을 선택하고 동작 메뉴가 열린다 — 복제 · 블록 종류 바꾸기(문단·제목만, `/` 메뉴와 같은 항목) · 위/아래로 이동 · 삭제, 그 사이에 소비자 동작. ↑↓ Home End Enter Esc로 고른다.
  - **드롭 가이드선**: 끄는 동안 놓일 자리(바깥쪽 블록 사이)에 2px 강조선이 보이고, 놓기는 그 자리로 정확히 간다(`handleDrop` → `moveBlockTo`). 끄는 동안 ProseMirror 기본 드롭 커서는 숨긴다. 핸들은 블록이 스크롤 칸 밖이면 거두고, 왼쪽 여백이 좁으면 `⋮⋮`만 남긴다.
  - **core**: `BlockHandle` 옵션에 `addLabel`·`menu`가 더해졌다. `EditorMenus.blockActions`(`BlockActionsRender`·`BlockActionsMenu`·`BlockActionsRequest`)로 동작 메뉴를 주입한다(없으면 `⋮⋮`은 블록 선택만 한다). 블록 단위 함수 `selectBlockAt`·`duplicateBlockAt`·`deleteBlockAt`·`moveBlockAt`·`moveBlockTo`·`addBlockBelow`를 내보낸다. 글: `strings.blockHandle`에 `add`·`menu`가 더해졌다(ko/en).
  - **react**: `reactMenus.blockActions`가 기본으로 들어간다. 메뉴에 동작을 끼우려면(예: 블록 링크 복사) `createBlockActionsRender({ extraActions })`를 `menus.blockActions`로 넘긴다. 아이콘 `duplicate`·`arrowUp`·`arrowDown`·`chevronLeft`가 더해졌다.
  - **DOM이 바뀐다**: `.md-block-handle`은 이제 `[data-block-add]`(`+`)와 `[data-block-grip]`(`⋮⋮`, 끌 수 있는 것은 이쪽) 두 단추를 담는다. 핸들 전체는 더 이상 `draggable`이 아니다.
- 62c34ac: UI 개편 3a(docs/JS-EDITOR-UI.md): 콜아웃의 색·아이콘 꾸미기. **본문 스키마가 더해진다**(속성 추가뿐이라 minor).
  
  - **새 속성** `callout.color`(`blue`·`emerald`·`purple`·`amber`·`rose`·`cyan`·`slate`)·`callout.icon`(`svg:<내장 이름>` 또는 이모지 한 개). 둘 다 선택이고 기본은 `null`(종류의 기본 색·아이콘). **이 버전을 모르는 옛 버전은 다시 저장할 때 두 속성을 잃는다** — 본문을 저장하는 소비자는 켤 때 자기 스키마 버전을 올린다. HTML은 `data-callout-color`·`data-callout-icon`(기본값이면 내보내지 않음).
  - **Markdown**: 값이 있을 때만 머리글 바로 아래에 `> <!-- callout: color=cyan icon=🚀 -->` 한 줄을 쓴다(기본값이면 출력은 그대로). 가져올 때 같은 줄을 읽고, 모르는 키·값은 무시한다. 명세는 `docs/MARKDOWN-DIALECT.md`.
  - **편집기 화면**: 아이콘 배지(28×28, 색 틴트)를 누르면 꾸미기 패널이 열린다 — 종류 프리셋(색·아이콘을 기본으로 되돌림)·색 7종·내장 벡터 아이콘 10종·빠른 이모지·이모지 직접 입력·제목 넣기/빼기·접기 설정. 제목 줄은 `[제목] … [접기 ▾]`이고 오른쪽의 종류 이름 라벨은 없다. 제목을 넣으면 입력칸에 바로 포커스가 간다. 왼쪽에 4px 강조 바가 생기고 색은 `color`가 종류보다 우선한다. 기존 `.callout-menu` 마크업은 없어지고 `.callout-picker`가 대신한다.
  - **렌더러**: `data-callout-color`·`data-callout-icon`을 내보내고 벡터 아이콘은 `<svg><path>`로 그린다. `render.css`에 `cyan`·`slate` 변수(밝은/어두운)와 `--callout-accent`가 더해진다.
  - **스키마 헬퍼**(`@gogum4/editor-schema/callout`): `CALLOUT_COLORS`·`normalizeCalloutColor`·`CALLOUT_SVG_ICONS`·`CALLOUT_SVG_ICON_NAMES`·`normalizeCalloutIcon`·`resolveCalloutIcon`·`calloutMetaComment`·`parseCalloutMetaComment`.
  - **글**(`strings.callout.picker`): 꾸미기 패널의 라벨·색 이름·아이콘 이름·이모지 안내가 더해졌다(ko/en 둘 다).
  - 아이콘이 `null`이면 지금처럼 종류의 이모지(`EditorPorts.calloutIcons`)를 쓴다.
- 7a57257: UI 개편 3e(docs/JS-EDITOR-UI.md): 코드 블록 막대·실시간 줄 번호/강조 줄과 할 일 상태 색·빠른 선택을 더한다. 저장 형식·Markdown 표기는 그대로다.
  
  - **코드 블록**: 막대에 배경 단차·하단 구분선을 두고 제목(파일명) 배지·"강조 n줄" 배지를 보인다. `meta`의 줄 번호(`showLineNumbers`)와 강조 줄(`{2,4}`)을 **편집 중에도 실시간으로** 그린다(글이 늘면 번호도 늘고, 강조 띠는 글 뒤에 깔린다). 막대의 단추 3개: 줄 번호(메타의 `showLineNumbers`를 켜고 끈다 — `withLineNumbers`), 들여쓰기 가이드(탭 칸마다 세로선), 줄바꿈. 복사하면 ✓와 초록 "복사됨"이 뜬다.
  - **줄바꿈 기본값 변경**: 코드는 이제 기본이 `white-space: pre`(줄바꿈 없음, 가로 스크롤)다. 이전에는 `NodeViewContent`의 기본 인라인 스타일 때문에 항상 줄바꿈됐다. 줄바꿈 단추를 켜면 예전처럼 접고, 이때는 줄 높이가 달라져 **줄 번호·강조 띠를 숨긴다**(보기 전용 설정이라 문서·저장에 영향 없음).
  - **할 일(`taskStatus` extras)**: 체크 상자를 일반·상태 모두 같은 18×18px 둥근 컨트롤로 통일하고, 상태별 색(진행=파랑, 중요=앰버, 질문=보라, 미룸=슬레이트, 취소=회색+취소선)을 입힌다. 항목에 마우스를 올리면 오른쪽에 **상태 단추**가 뜨고 누르면 6가지 선택 목록이 열린다(Alt+클릭·단축키도 그대로).
  - 새 문구: `codeBlock.{lineNumbers,wrap,tabGuide,wrapNote,titleLabel,highlighted}`, `taskStatus.*`. 새 CSS 토큰 `--md-c-64748b`(다크 값 포함), 아이콘 `wrap`·`tabGuide`.
- 79f0600: docs/JS-EDITOR-UI.md 갱신에 맞춘 규격 정렬(아직 게시 전인 콜아웃 속성의 이름을 바로잡는다).
  
  - **콜아웃 색 키**: `green`→`emerald`, `red`→`rose`, `gray`→`slate`. 라이트·다크 값은 문서의 7종 팔레트표 그대로이고, 새 `palette.css`(`--md-note-*`·`--md-tip-*`·`--md-imp-*`·`--md-warn-*`·`--md-err-*`·`--md-cyan-*`·`--md-slate-*`의 `-bg`/`-bd`/`-fg`)가 편집기 본문·자동완성 배지·`render.css`의 기준이다.
  - **콜아웃 내장 아이콘 10종**: `info`·`tip`·`important`·`warn`·`caution`·`star`·`bookmark`·`checkCirc`·`bolt`·`term`. 기본 아이콘은 이모지 대신 종류의 내장 SVG이고(개별 `icon` > `calloutIcons[type]` > 내장 SVG, 모르는 이름은 `info`), `calloutMeta(type)`이 종류의 기본 `color`·`svg`도 돌려준다.
  - **Obsidian 프리셋 10종**에 기본 색과 SVG를 정했다(`success`→`emerald`/`checkCirc`, `danger`→`rose`/`bolt` …). 편집기와 렌더러 모두 같은 표를 따른다.
  - **자동완성 배지**: `Keyword`(파랑)·`Function`(보라)·`Word`(중립)·`Type`(초록)·`Literal`(호박)·`Diagram`(청록)으로 종류마다 색이 다르다.
  - **슬래시 항목 `category?: string`**: 소비자가 더한 항목이 구역을 직접 정할 수 있다. 기본 분류 뒤에 소비자가 정한 이름의 구역이 생기고, 분류 없는 항목은 맨 끝이다(`slashItemCategory`·`slashCategoriesOf`). 지정하지 않으면 예전과 같다.
  - 임베드 입력의 적용 단추 문구를 `끼워 넣기`로 바꿨다.
- 6f7a7cf: UI 개편 3c(docs/JS-EDITOR-UI.md): 이미지 블록의 확대·편집·복사·저장·삭제와 크기 손잡이·상태 표시를 개편한다. 저장 형식·Markdown 표기는 그대로다.
  
  - **막대**: 정렬은 아이콘 단추가 되고, 너비 프리셋 뒤에 **확대**·**Alt 편집**·**복사**·**저장**·**삭제**가 붙는다. 위쪽 자리가 모자라 막대가 잘릴 때(이미지가 스크롤 칸 위쪽에 가까울 때)는 이미지 안쪽 위(`data-placement="inside"`)로 옮겨 간다.
  - **확대(라이트박스)**: 막대의 확대 단추나 이미지 더블클릭으로 연다. Esc·바깥(어두운 바탕)·닫기 단추로 닫고, 닫으면 포커스가 원래 자리로 돌아간다(`role="dialog"`, `aria-modal`).
  - **Alt 편집**: 막대의 `Alt` 단추가 입력 창을 띄우고 Enter/저장으로 `alt`를 바꾼다(Esc 취소).
  - **복사·저장**: 복사는 PNG로 클립보드에(PNG가 아니면 캔버스로 바꿔서), 저장은 `image-<해시 8자>.<확장자>`로 내려받는다. 성공·실패는 `notifier.notice`로 알린다.
  - **크기 손잡이**: 양쪽 가장자리 세로 가운데의 알약 모양이 되고(`aria-orientation="vertical"`), 끄는 동안 이미지 위에 `px` 배지(`.image-size-badge`)가 실시간으로 보인다. 막대 안의 `px` 표시(`.image-toolbar-size`)는 없어졌다.
  - **읽는 중·오류**: `AssetImage`가 읽는 동안 반짝이는 뼈대(스켈레톤, `prefers-reduced-motion`이면 정지)를 보이고, 읽지 못하면 아이콘·안내와 **다시 시도** 단추(`data-image-retry`)를 보인다. 오류 상태의 `role`은 `img`에서 `group`으로 바뀐다. 버전 비교 화면도 같은 부품을 쓴다.
  - **글**(`strings.image`): `retry`·`actions`·`lightbox`·`closeLightbox`·`altLabel`·`altPlaceholder`·`altSave`·`copied`·`copyFailed`·`saveFailed`가 더해졌다(ko/en). 아이콘 `zoom`·`download`·`refresh`·`imageOff`가 더해졌다.
  - **DOM이 바뀐다**: 정렬 단추는 글자 대신 아이콘이고(`aria-label`에 이름), 읽는 중 자리표시는 `<span class="image-skeleton-label">`을 담는다.
- 462f747: 수식·각주 카드를 다듬는다.
  
  - 수식·각주 편집 카드: 입력칸 `blur` 저장을 **카드 바깥 누름 저장**으로 바꿔 카드 안을 누르거나 스크롤해도 닫히지 않게 하고, 아래 줄을 `[삭제] … [취소] [저장]`으로, 머리줄에 닫기(×)를 둔다. 폭은 `min(420px, 100vw - 16px)`.
  - 수식 카드: 인라인 ↔ 블록 한 번에 전환(`convertMath`·`canConvertMath`), 자주 쓰는 식 칩(`MATH_SNIPPETS`: 분수·제곱근·합·적분·행렬), 입력칸 자동 높이.
  - 인라인 수식의 LaTeX 오류를 본문에서 점선 밑줄 + 올리면 메시지로 보인다.
  - 각주: 번호에 마우스를 올리면 지연 없는 미리보기 팝오버가 뜨고(브라우저 `title` 대체), 아래 각주 목록 항목마다 `↩ 본문` 단추가 그 각주 자리로 돌아간다(`jumpToFootnote`).
  - 새 문구: `math.{cancel,save,close,kindLabel,toInline,toBlock,snippetsLabel,snippets,errorPrefix}`, `footnote.{cancel,save,close,backToText,backToTextTitle,previewHint}`. DOM 변화: 각주 번호의 `title`이 `aria-label`로, 각주 목록 항목이 `span.footnote-text` + `button.footnote-back` 구조로 바뀐다.
- e7775f8: UI 개편 4(docs/JS-EDITOR-UI.md): 다이어그램·그래프·표·토글을 손보고 렌더러의 시각 언어를 에디터와 맞춘다. 저장 형식·Markdown 표기는 그대로다.
  
  - **다이어그램(mermaid)·수식 그래프(plot)**: 그림에 마우스를 올리면 오른쪽 위에 동작 알약이 뜬다 — 크게 보기 · SVG 복사 · (mermaid) 코드 접기/보기 · (3D plot) 시점 초기화. 3D 그래프에는 "드래그로 회전" 배지가 붙는다.
  - **크게 보기 창**: 배경을 어둡게·밝게·투명(체크무늬)으로 바꾸고, SVG·PNG(2배)로 저장하고, 방향키(Shift는 크게)로 옮기고, Tab이 창 안에서만 돈다. plot도 같은 창을 쓴다. (PNG는 `data:` 주소로 그려서 mermaid의 HTML 라벨이 든 그림도 내보낼 수 있다.)
  - **표**: 표에 마우스를 올리면 아래 가장자리에 `+ 행`, 오른쪽 가장자리에 `+ 열` 단추가 떠서 끝에 한 줄·한 열을 더한다(`TableToolbar`가 함께 그린다). 열 너비 가이드선은 둥근 끝과 번짐으로 더 잘 보인다.
  - **토글**: 열린 본문 왼쪽에 2px 세로 가이드선, 닫히면 숨은 블록 개수 배지(`블록 n개`), 화살표를 제목 첫 줄 가운데로 맞춘다(H1~H3 제목 포함).
  - **editor-render**: 토글(`<details>`)·체크 상자와 상태 색(18×18px)·`h4`~`h6`를 에디터와 같은 모양으로 맞춘다(`--md-slate-accent` 추가).
  - 새 문구: `mermaid.viewer.{bg*,save*}`, `mermaid.preview.*`, `plot.{rotateBadge,actions,resetView,enlarge,copySvg,copied,copyFailed}`, `toggle.hiddenCount`, `table.edge.*`.
- 24c226e: UI 개편 4 마무리(docs/JS-EDITOR-UI.md 4-1·4-2·4-5·4-6의 남은 항목). 저장 형식·Markdown 표기는 그대로다.
  
  - **언어 선택**: 맨 위에 `일반 텍스트` 칩과 최근 고른 언어 칩(최대 5개, 브라우저 저장소), 아래 공간이 모자라면 위로 펼침.
  - **mermaid**: 어두운 테마에서 CSS 색 뒤집기 대신 mermaid 자체 `dark` 테마로 다시 그린다(`renderMermaid(source, theme)`). 보기 창은 배경에 맞는 톤의 그림을 쓰고, 맞는 그림이 없을 때만 뒤집는다. 수식 그래프는 글자색을 따라가는 그림이라 뒤집지 않는다.
  - **표**: 표 설명 칸 포커스 링과 지우기 `×`(`table.captionRemove`), 가로로 넘치는 표의 가장자리 그림자 힌트.
  - **목차·참고문헌·참조 카드**: 목차 접기/펴기와 하위 계층 가이드선, 참고문헌 항목의 복사·`↩`(첫 인용으로) 단추, 참조 카드의 불러오는 중 스켈레톤·다시 시도·카드 지우기·키보드(Tab, Enter/Space) 열기.
  - **원문·임베드**: 원문 상자 헤더(접기·복사·삭제)와 포커스 실선 테두리, 임베드 입력의 지원 서비스 칩·적용/취소 단추·불러오는 동안 스켈레톤·너비 프리셋(50/75/100%).
  - **인라인 칩**: 주석 칩 말풍선 표시와 점선 테두리, 원본을 열 수 있는 인용 칩의 `↗` 표시·안내, `extras.tags.clickable`이면 태그에 손가락 커서.
  - **기본 블록**: 중첩 목록 불릿 계층(disc→circle→square), 중첩 인용, 글 속 코드 테두리, 구분선 선택 링, 정렬을 따르는 빈 줄 안내(placeholder), 정의 목록 설명 왼쪽선, 내용 없는 토글의 연한 화살표.
- cd5f7ca: UI 개편 2단계(docs/JS-EDITOR-UI.md): 아이콘 체계와 막대·메뉴 개편. 저장 형식(ProseMirror JSON)·Markdown 표기는 그대로다.
  
  - **내장 아이콘셋**: `Icon`·`ICON_NAMES`·`IconName`을 `@gogum4/editor-react`에서 내보낸다(24×24 선 아이콘, `currentColor`). 막대·메뉴의 글자·이모지 모양(`↶`·`•`·`🔗` …)이 SVG로 바뀐다.
  - **FixedToolbar**: 실행 취소·다시 실행은 할 수 있을 때만 켜진다. 단추 이름에 플랫폼별 단축키가 붙는다(Ctrl/⌘). 블록 종류는 네이티브 `<select>` 대신 제목 크기를 미리 보여 주는 목록이다. 하이라이트·글자색·링크·문단 정렬 단추가 더해졌고, 좁으면 막대 끝에 그늘이 보인다. "삽입" 메뉴에 찾기 칸·분류 구역·키보드 탐색(↑↓ Home End Enter Esc)이 생겼다. **네이티브 `<select>`가 없어졌으므로 `[data-action="block-type"]`을 `select`로 읽던 시험은 단추로 바꾼다.**
  - **SelectionToolbar**: 묶음 구분선, 서식 지우기, 링크 폼(해제·열기 단추, 주소 검증 — `javascript:` 등은 거절), 색상 칩(글자색 "A"·배경색 채운 원, 걸린 색 표시와 `aria-pressed`).
  - **TableToolbar**: 14개 단추를 행·열·셀·열 정렬·표 묶음으로 나누고 아이콘으로 바꿨다. 실제 크기를 재어 놓고, 글을 선택한 동안에는 선택 서식 막대와 겹치지 않게 표 아래로 내려간다. 표 삭제는 3초 안에 한 번 더 눌러야 한다.
  - **슬래시·자동완성·이모지 메뉴**: 활성 항목에 강조 바, Home·End 키. 슬래시는 아이콘 칸·분류 머리글·Markdown/단축키 표시·검색어 강조, 글자색·배경색 항목은 한 줄로 접힌다. 자동완성은 앞부분 굵게 + 종류 이름표. 이모지는 검색어가 없을 때 6열 격자와 `:이름:` 미리 보기.
  - **글 사전(`EditorStrings`)에 항목이 더해진다**: `slash.categories`·`slash.colorGroup`, `selection.clearFormatting`·`openLink`·`linkInvalid`, `fixed.filterLabel`·`filterPlaceholder`·`noMatch`·`align`, `table.groups`·`confirmDelete`. 직접 사전을 만들어 넘기는 소비자는 이 키를 채워야 타입 검사가 통과한다.
  - core가 `slashCategoryOf`·`isColorSlashItem`·`SLASH_CATEGORIES`·`SlashCategory`를 내보낸다.
- b9c36f1: UI 개편 1단계(docs/JS-EDITOR-UI.md): 색 토큰을 한 체계로 모으고 알려진 결함을 고친다. 저장 형식(ProseMirror JSON)·Markdown 표기는 그대로다.
  
  - **시맨틱 토큰(`styles/tokens.css`, `styles.css`가 함께 가져온다)**: `--md-bg`·`--md-surface`·`--md-surface-2`·`--md-surface-hover`·`--md-border`(`-strong`)·`--md-fg`(`-muted`·`-faint`)·`--md-accent`(`-soft`·`-fg`)·`--md-danger`(`-soft`)·`--md-ring`·`--md-radius-*`·`--md-shadow-*`. 값은 기존 `--md-c-<값>` 토큰을 거쳐 정해지므로 **`--md-c-*`로 스킨을 입힌 소비자와 다크 모드는 고칠 것이 없다.** `:root`에서 정하니 `<html>`에 스킨 변수를 두는 현재 방식이 그대로 맞는다.
  - **`ui.css`의 `--md-c-oklch-*` 토큰을 없앤다**(메뉴·편집 창이 시맨틱 토큰을 읽는다). 이 이름을 직접 덮어쓰던 소비자가 있다면 `--md-border`·`--md-fg` 등으로 옮긴다. 밝은 모드의 회색 값은 눈에 띄지 않을 만큼만 달라진다.
  - **하드코딩 색 제거**: 정의되지 않은 `--md-border`·`--md-subtle` 참조, 어두운 모드에서 안 보이던 `rgba(0,0,0,.06)` 호버(→ 글자색 7%의 `--md-surface-hover`), 콜아웃 제목 초점·표 선택 칸·색 견본 테두리·그림자의 날 `rgb()`를 토큰으로 바꾼다. 날 `rgb()`·`rgba()`는 `check-css-tokens`가 막는다.
  - **초점·모션**: 버튼·입력칸·링크에 통일된 `:focus-visible` 링(`--md-ring`), 마메이드 크게 보기 도구 단추의 초점 표시, `prefers-reduced-motion: reduce`에서 전환·애니메이션을 끈다.
  - **제목 `h4`~`h6`** 크기·굵기를 복구한다(본문과 구분이 안 되던 것).
  - **결함 수정**: LaTeX 자동완성·언어 선택에서 마우스를 올리기만 해도 목록이 스크롤되던 것(키보드로 옮길 때만 스크롤), 주석·인용·원문(인라인) 입력칸에서 한글 조합을 확정하는 Enter가 저장·닫기로 새던 것과 전각 글자에서 입력칸 폭이 모자라던 것, 같은 제목이 여럿일 때 목차가 늘 첫 제목으로 점프하던 것(순서 기준으로 이동), 정의 목록의 빈 용어·설명 줄에 안내 글이 안 보이던 것.
  - **위치 계산**: `computeFloatingPosition`(`@gogum4/editor-schema/menuPosition`)을 더하고, 선택 서식 막대가 고정 좌표(`36`·`center - 160`·`innerWidth - 340`) 대신 실측 크기로 놓인다(패널을 열어도 화면 안에 있고 막대가 튀지 않는다). 고정 서식 막대의 삽입 메뉴도 실측 크기로 놓이고 아래에 자리가 없으면 위로 뒤집힌다.

### Patch Changes

- Updated dependencies [62c34ac]
- Updated dependencies [7a57257]
- Updated dependencies [79f0600]
- Updated dependencies [24c226e]
- Updated dependencies [cd5f7ca]
- Updated dependencies [b9c36f1]
  - @gogum4/editor-schema@0.13.0
  - @gogum4/editor-markdown@0.13.0

## 0.12.1

### Patch Changes

- 4791099: 블록의 모양을 다듬는다(스타일만 바뀌고 저장 형식·Markdown·공개 API는 그대로다).
  
  - **콜아웃·코드 블록**: 모서리를 10px로 키우고, 코드 블록에 옅은 테두리를 둔다. 콜아웃 안쪽 여백을 조금 넓혔다.
  - **인라인 코드**: 모서리와 좌우 여백을 조금 키운다.
  - **할 일 체크 상자**: 크기를 조금 키우고 강조 색(`--md-c-3b82f6`, 다크 모드 값 있음)을 입히며 누를 수 있는 손 모양 커서를 준다. 상태 글자가 든 항목(진행 중·취소 등)은 그대로다.
  - **고정 서식 막대**: 본문과 같은 흰 바탕에 아래 선 하나뿐이라 본문에 섞여 보이던 것을, 옅은 바탕(`--md-c-f5f5f5`)·전체 테두리·둥근 모서리·그림자가 있는 떠 있는 막대로 바꾼다. 단추 호버는 한 단계 진하게, 구분선은 또렷하게 했다. 막대 위아래에 0.5rem 여백이 생기고 붙는 위치도 위에서 0.5rem이다.
  - **제목 위 간격**: 앞에 아무 내용이 없는 첫 제목(본문 맨 위의 제목)은 위 간격을 두지 않는다. 나머지 제목의 간격은 새 CSS 변수 `--md-heading-gap`(배율, 기본 1 — 값을 안 주면 지금과 같다)로 소비자가 좁히거나(0.5) 넓힐(1.6) 수 있다.
  - **이미지**: 모서리 8px. **토글 화살표**: 모서리 6px와 부드러운 회전.
  - 새 색 토큰은 없다 — 소비자가 스킨에서 토큰을 따로 맞출 필요가 없다.
- Updated dependencies [4791099]
  - @gogum4/editor-schema@0.12.1
  - @gogum4/editor-markdown@0.12.1

## 0.12.0

### Minor Changes

- aacc43c: 표와 블록 편집을 다듬는다.
  
  - **표 열 정렬**: 표 편집 막대에 열 정렬 단추(왼쪽·가운데·오른쪽)가 생기고, 누르면 그 열의 모든 칸을 정렬한다(칸 안 문단의 `textAlign`이라 새 속성 없음). 행을 더하면 위·아래 행의 열 정렬을 물려받는다(도구 막대와 표 끝의 Tab 모두). Markdown은 GFM 구분선(`:---:`·`---:`)으로 내보내고 읽는다 — 예전에는 정렬이 든 표를 원문으로만 보존하거나 정렬을 버렸다.
  - **표 설명(캡션)**: 표 노드에 `caption` 속성(문자열, 없으면 null)을 더한다. 표 아래에 작은 글씨로 보이고 그 자리에서 고친다(표 편집 막대의 "표 설명"으로 칸을 연다). HTML은 `<caption>`, 읽기 전용 렌더러도 `<caption>`, Markdown은 표 아래 `Table: 설명` 한 줄이다. **본문 스키마가 바뀐다** — 소비자는 이 버전으로 올릴 때 자기 본문 스키마 버전을 올려 구버전이 새 표를 열지 못하게 한다.
  - **블록 끌기 핸들**: 블록 왼쪽에 마우스를 올리면 뜨는 핸들을 끌어 바깥쪽 블록의 순서를 바꾼다(누르면 블록 선택). `Alt+Shift+↑/↓`로도 옮긴다(`moveBlock`). 블록 id는 그대로 따라간다. `createCoreExtensions({ blockHandle: false })`로 끈다.
  - **다듬기**: 표(머리글 구분·줄무늬·행 강조·여유 있는 칸), 인용(옅은 바탕), 목록 항목 간격, 구분선 여백, 제목 자간.

### Patch Changes

- Updated dependencies [aacc43c]
  - @gogum4/editor-schema@0.12.0
  - @gogum4/editor-markdown@0.12.0

## 0.11.2

### Patch Changes

- 8c7ab2a: 투명한 이미지의 바탕 깔기(`--md-image-backdrop: auto`)가 **밝은 스킨에서 연한 색조의 칸 + 어두운 글자**로 그린 그림에 어두운 바탕을 깔아, 그림 속 어두운 글자(제목·숫자·괄호)가 사라지던 것을 고친다. 아주 연한 파랑·초록 칸(밝기 0.93 초과)을 "밝은 스킨에서 안 보이는 흰 잉크"로 세서 생긴 문제였다.
  
  - **흰 잉크는 거의 무채색인 밝은 픽셀만** 센다(`light`: 밝기 > 0.93 **이고** 채도 < 0.05). 연한 파랑·초록처럼 색조가 있는 연한 칠은 세지 않는다. 그런 칸은 흰 바탕에서도 보이고 안의 글자는 어두운 색이다.
  - **밝은 스킨에서 어두운 잉크가 2% 이상이면 어두운 바탕을 깔지 않는다**(`BACKDROP_MAX_OPPOSITE`). 어두운 잉크가 있다는 것은 밝은 바탕에서 읽도록 그린 그림이고, 어두운 바탕을 깔면 그 글자·선이 오히려 사라진다(흰 칸 안의 검은 글자 등). 흰 잉크만 있는 그림(어두운 바탕용)은 어두운 잉크가 거의 없어 그대로 어두운 바탕을 깐다.
  - 어두운 스킨의 규칙(어두운 픽셀 3% 이상이면 밝은 바탕)과 `always`는 그대로다.
- @gogum4/editor-markdown@0.11.2
  - @gogum4/editor-schema@0.11.2

## 0.11.1

### Patch Changes

- e27ed39: 투명한 이미지의 바탕 깔기(`--md-image-backdrop: auto`)가 **파스텔 상자 + 상자 밖의 어두운 화살표·글자**로 그린 그림을 놓치던 것을 고친다. 평균 밝기로 판정해서, 밝은 파스텔 상자가 면적을 차지하면 어두운 스킨에서 화살표·글자가 사라지는데도 "이미 잘 보인다"고 봤다.
  
  - 판정을 평균 밝기에서 **스킨 바탕에서 안 보이는 픽셀의 비율**로 바꾼다: 어두운 스킨에서는 밝기 0.25 미만, 밝은 스킨에서는 0.93 초과인 픽셀이 보이는 픽셀의 3% 이상이면 바탕을 깐다(파스텔 약 0.91은 밝은 바탕에서도 보이는 색이라 세지 않는다).
  - 사진·그라데이션은 건드리지 않으려고, 가장 흔한 16가지 색(채널당 4비트)이 보이는 픽셀의 60% 이상을 덮는 **평평한 그림**일 때만 따진다.
  - `always`는 안 보이는 잉크가 더 많은 쪽을 살린다(어두운 잉크 → 밝은 바탕). 둘 다 없으면 평균 밝기로 정한다.
  - `ImageStats`에 `dark`·`light`·`flat`이 더해진다(`transparent`·`lum`은 그대로). 상수 `BACKDROP_DARK_INK`·`BACKDROP_LIGHT_INK`는 `BACKDROP_VANISH_DARK`·`BACKDROP_VANISH_LIGHT`·`BACKDROP_MIN_VANISH`·`BACKDROP_FLAT_*`로 바뀐다(패키지 밖으로 내보내지 않던 값).
  - "배경이 없는 그림" 판정에 **바깥 테두리의 투명 비율**을 더한다: 전체의 15% 이상이 투명하거나(기존), 테두리(분석용으로 줄인 그림의 바깥 2px)의 80% 이상이 투명하면(새 조건, 둘 중 하나) 대상이다. 투명 비율이 낮아도 얇은 여백으로 꽉 채운 그림을 놓치지 않고, 모서리만 투명한 둥근 카드는 여전히 자체 배경이 있는 이미지로 본다. `ImageStats`에 `border`가 더해지고 `measureImagePixels(data, width?)`가 너비를 받는다(생략하면 `border`는 `transparent`와 같다).
- @gogum4/editor-markdown@0.11.1
  - @gogum4/editor-schema@0.11.1

## 0.11.0

### Minor Changes

- 804cdf6: 투명한 래스터 이미지(PNG·WebP·GIF·AVIF)에 **필요할 때만 바탕을 까는** 옵션 — 흰 바탕용으로 그린 검은 선은 어두운 스킨에서, 어두운 바탕용으로 그린 흰 선은 밝은 스킨에서 안 보이던 것을 이미지의 색은 건드리지 않고 풀어 준다.
  
  - `editor-core`: `imageBackdrop.ts` — `measureImagePixels`(투명 비율·불투명 부분의 평균 밝기), `backdropFor`(판단), `imageBackdropFromStyle`·`imageBackdropKey`(CSS 변수 읽기), 타입 `Backdrop`·`ImageBackdropMode`·`ImageStats`. `AssetCache.analyze(hash, mime)`가 이미지를 96px 너비로 줄여 한 번만 읽는다(알파 없는 형식·SVG·해독 실패는 null).
  - `editor-react`: `AssetImage`가 `--md-image-backdrop`을 읽는다 — `off`(기본, 변수가 없으면 끔) · `auto`(투명 15% 이상이고 불투명 부분의 평균 밝기가 스킨 바탕과 비슷해 안 읽힐 때만: 어두운 스킨에서 평균 0.35 미만이면 밝은 바탕, 밝은 스킨에서 0.65 초과면 어두운 바탕, 가운데 밝기(색이 섞인 로고·사진 컷아웃)는 그대로) · `always`(투명한 이미지 전부, 잉크와 대비가 큰 쪽). 이미지를 보이기 전에 분석을 마쳐 바탕이 나중에 생기는 깜빡임이 없다. 바탕 색은 `--md-image-backdrop-light`·`-dark`(기본 #f4f4f5·#27272a), 여백·모서리는 `editor.css`의 `img[data-md-image-backdrop]`.
  - JPEG 등 알파가 없는 이미지와 투명하지 않은(자체 배경이 있는) 이미지는 어느 모드에서도 건드리지 않는다. 저장된 이미지·본문 스키마·Markdown은 그대로다(보일 때만 바꾼다).

### Patch Changes

- @gogum4/editor-markdown@0.11.0
  - @gogum4/editor-schema@0.11.0

## 0.10.1

### Patch Changes

- 5e31d08: SVG 이미지의 색 맞춤이 **칸(옅은 칠 + 그 안의 짝 글자)의 칠을 뒤집지 않고**, 어두운 바탕용 SVG를 어두운 스킨에서 건드리지 않는다.
  
  - `editor-core`: 스스로 칠한 불투명한 사각형 안에 놓인 글자와 밝기 차이가 큰(OKLab L 0.4 이상) 짝으로 그려진 칸은 **칠과 안의 글자 색을 그대로** 두고 테두리·칸 밖의 글자와 선만 테마에 맞춘다(밝은·어두운 스킨 모두). 칠이 `<style>` 클래스에 있어도 스타일 속성으로 원래 칠을 되돌린다. 화면을 덮는 바탕·변형(`transform`) 안의 도형·반투명한 칠·짝이 아닌 칸은 예전대로 뒤집는다.
  - 어두운 스킨에서 어두운 바탕용으로 그린 SVG(스스로 칠한 바탕이 없고 글자가 대부분 흰색)는 색을 바꾸지 않는다 — 흰 바탕용으로 보고 뒤집으면 흰 글자(`currentColor`가 흰색인 라벨)가 바탕색이 되어 사라졌다. 이 판단은 글자로만 한다(글자 없는 도형 그림은 예전대로).
- @gogum4/editor-markdown@0.10.1
  - @gogum4/editor-schema@0.10.1

## 0.10.0

### Minor Changes

- 5d92693: SVG 이미지의 색 맞춤이 **밝은 바탕**에서도 일한다 — 어두운 바탕에 맞춰 그린 SVG(투명 바탕에 흰 글자)가 밝은 스킨에서 보이지 않던 문제.
  
  - `editor-core`: `svgThemeFromStyle`가 바탕이 글자보다 밝으면 `recolor.to: "light"`인 테마를 만든다. `themeSvgText`는 이때 **어두운 바탕용으로 그린 SVG만** 알아내(`looksDrawnForDark`: 스스로 칠한 바탕이 없고, 글자 — 글자가 없으면 도형의 선·칠 — 의 60% 이상이 거의 흰색) 어두운 바탕 쪽과 같은 방식으로(`recolorForLightTheme`, 색조·채도는 지키고 밝기만 뒤집는다. 잉크였던 색은 밝은 바탕에서 읽히도록 밝기 상한을 둔다) 바꾼다. 흰 바탕용 SVG, 화면을 덮는 불투명 바탕이 있는 SVG, 스스로 `prefers-color-scheme`를 다루는 SVG는 그대로다. `<style>`의 클래스·상속으로 칠한 색도 읽는다. `svgThemeKey`에 방향이 들어간다.
  - `--md-svg-recolor: off`면 어느 쪽이든 색은 건드리지 않는다.
  - 밝은 스킨에서는 이제 모든 SVG가 테마 사본 경로를 지난다(알아내지 못한 SVG는 원본 글 그대로의 사본). 글꼴 설정이 없던 밝은 테마에서도 SVG를 한 번 읽어 판단한다.

### Patch Changes

- @gogum4/editor-markdown@0.10.0
  - @gogum4/editor-schema@0.10.0

## 0.9.0

### Minor Changes

- 0b23515: SVG 이미지를 테마에 맞춰 보인다(저장된 바이트는 그대로, 보일 때만 고친 사본).
  
  - `editor-core`: `themeSvgText`(색·글꼴을 바꾼 SVG 글), `svgThemeFromStyle`(CSS 변수 → 테마), `svgThemeKey`, `isEmptySvgTheme`, 형 `SvgDisplayTheme`를 더한다. `assetCacheFor(...).loadUrl(hash, mime, theme?)`가 SVG에 테마를 주면 맞춘 사본의 주소를 따로 만든다(원본 글을 기억해 테마가 바뀌어도 저장소를 다시 읽지 않는다).
    - 색: 바탕이 글자보다 어두우면(다크 모드·어두운 스킨) 흰 바탕·검은 선을 전제로 그린 색을 뒤집는다. 무채색은 테마의 글자색↔바탕색 사이로, 유채색은 OKLab에서 색조·채도를 지키고 밝기만 뒤집되 선·글자였던 색은 대비 하한을 둔다. 칠하지 않은 도형(기본 검정)도 글자색이 된다. 마스크·필터 안과 스스로 `prefers-color-scheme`를 다루는 SVG는 건드리지 않는다.
    - 글꼴: 고정폭 글자는 `--md-svg-font-mono`, 나머지는 `--md-svg-font`로 바꾼다(비우면 원본, 설치된 글꼴만).
  - `editor-react`: `AssetImage`가 자리의 CSS 변수(`--md-svg-fg`·`--md-svg-bg`·`--md-svg-font`·`--md-svg-font-mono`·`--md-svg-recolor: off`)를 읽어 SVG를 맞추고, 테마가 바뀌면(`<html>`·`<body>` 속성, `<head>`의 스타일, OS 밝음/어두움) 자리표시 없이 바꿔 그린다. `editor.css`가 `.md-editor`에 `--md-svg-fg`·`--md-svg-bg`의 기본값(본문 글자색·바탕색 토큰)을 둔다 — 소비자가 다크 토큰을 쓰면 따로 할 일이 없다.

### Patch Changes

- @gogum4/editor-markdown@0.9.0
  - @gogum4/editor-schema@0.9.0

## 0.8.1

### Patch Changes

- 7876d0c: 그림만 든 HTML을 붙여넣으면 이미지로 넣는다 — 채팅 화면·웹 페이지에서 "이미지 복사"한 그림(`data:` 주소의 `<img>`, 글 속 `<svg>`)은 클립보드에 파일 없이 HTML로만 들어와서, 해시 없는 `<img>`를 스키마가 버려 붙여넣어도 아무 일이 없었다. 저장소가 받는 형식만 넣고(`acceptedTypes`), 글자가 함께 있으면 원래 붙여넣기를 따른다.
- @gogum4/editor-markdown@0.8.1
  - @gogum4/editor-schema@0.8.1

## 0.8.0

### Minor Changes

- ae627ec: SVG 이미지를 소비자가 켤 수 있게 한다(기본은 그대로 받지 않는다).
  
  - `editor-schema`: `SVG_IMAGE_TYPE`, `looksLikeSvg`를 더하고, `isSupportedImageType`·`checkImageFile`에 받는 형식 목록(`accepted`, 기본 `SUPPORTED_IMAGE_TYPES`)을 선택 인자로 받는다. `assetExtension("image/svg+xml")`은 `svg`다.
  - `editor-core`: `AssetStore.acceptedTypes`(선택)로 붙여넣기·끌어 놓기·고르는 창이 받는 형식을 정한다. SVG를 넣는 소비자는 `put`에서 정화·검사해야 한다. 형식을 모르는 이미지(`mime`이 빈 썸네일 등)를 보일 때 SVG도 알아본다.

### Patch Changes

- Updated dependencies [ae627ec]
  - @gogum4/editor-schema@0.8.0
  - @gogum4/editor-markdown@0.8.0

## 0.7.2

### Patch Changes

- @gogum4/editor-markdown@0.7.2
  - @gogum4/editor-schema@0.7.2

## 0.7.1

### Patch Changes

- @gogum4/editor-markdown@0.7.1
  - @gogum4/editor-schema@0.7.1

## 0.7.0

### Minor Changes

- eb1e174: - 고정 서식 막대 `FixedToolbar`(editor-react): 에디터 위에 늘 보이는 막대. 실행 취소·다시 실행, 블록 종류(본문·제목 1~3), 굵게·기울임·취소선·밑줄·코드, 글머리·번호·체크리스트·인용, 그리고 `/` 메뉴의 나머지 항목(표·이미지·코드 블록·수식·콜아웃 …, 앱이 더한 항목 포함)을 마우스로 고르는 "삽입" 메뉴. 슬래시 메뉴와 같은 항목·같은 동작을 쓰고, 스키마에 없는 서식의 단추는 숨는다. `<FixedToolbar editor={editor} />`를 에디터 위에 둔다. 노드·속성 추가는 없다.
  - `runSlashCommand`를 core에서 내보낸다(막대가 슬래시 항목을 직접 실행한다).
  - 글 사전에 `fixed` 항목이 늘었다(`EditorStrings`를 직접 만드는 소비자는 `fixed`를 채워야 한다 — 한국어·영어 기본 사전에는 들어 있다).

### Patch Changes

- @gogum4/editor-markdown@0.7.0
  - @gogum4/editor-schema@0.7.0

## 0.6.0

### Minor Changes

- aa15838: **수식 그래프** — ` ```plot ` 코드 블록이 2D 함수·매개변수 곡선, 3D 곡면·곡선 그래프가 된다. 노드·속성을 더하지 않아 **본문 스키마 버전은 그대로**고 Markdown에서는 평범한 코드 블록이다.
  
  - 편집기: 코드 아래에 그래프가 보이고(식이 틀리면 오류), 3D는 끌어서 돌리고 더블클릭으로 처음 시점. 언어 선택 목록에 `plot`이 생긴다. 문구 `strings.plot`(ko/en).
  - 렌더러: 올바른 식은 SVG `figure.plot`(3D는 처음 시점의 정지 그림), 틀리면 일반 코드 블록.
  - `@gogum4/editor-schema`: `mathExpr`(`eval` 없는 안전한 수식 계산기), `plot`(글 → 명세·표본), `plotSvg`(명세 → SVG). 자체 파이프라인을 쓰는 소비자(블로그)가 그대로 쓸 수 있다.
  - 문법과 한계는 `docs/MARKDOWN-DIALECT.md` "수식 그래프".

### Patch Changes

- Updated dependencies [aa15838]
  - @gogum4/editor-schema@0.6.0
  - @gogum4/editor-markdown@0.6.0

## 0.5.0

### Minor Changes

- 59b83f1: Obsidian 호환 보완과 새 문법 다섯 가지.
  
  - **같은 글 안의 위치·블록 임베드**: `ImportContext.selfPage`로 `[[#제목]]`·`[[#^블록]]`을 푼다. `![[노트#^블록]]`은 `blockId`가 있는 `pageBlock`으로 읽고, `blockIds`를 켠 내보내기가 같은 글로 쓴다.
  - **코드 블록 메타**(옵션 없이 항상): `codeBlock.attrs.meta`에 `title="a.ts" {2,4}` 같은 펜스 뒤 글을 원문 그대로 보존. `@gogum4/editor-schema/codeMeta`(`parseCodeMeta`·`normalizeCodeMeta`). 렌더러는 파일명 줄·강조 줄·줄 번호, 편집기는 막대의 입력 칸.
  - **이미지 캡션**(옵션 없이 항상): `![alt](src "캡션")` ↔ `image.attrs.caption`. 렌더러 `<figcaption>`, 편집기 입력 칸.
  - **`extras.kbd`**: `<kbd>` 마크.
  - **`extras.taskStatus`**: `- [/]`·`[-]`·`[>]`·`[?]`·`[!]` 할 일 상태(`taskItem.attrs.status`), Alt+클릭·Ctrl/⌘+Alt+Enter·`setTaskStatus`/`cycleTaskStatus`.
  - **`extras.citations`가 객체도 받는다**: `{ narrative: true }` 서술형 인용 `@키`(`citation.attrs.narrative`), `{ bibliography: true }` 참고문헌 블록 `[bibliography]`(`bibliography` 노드). 표시 글은 `citations.label(keys, { narrative })`·`citations.entries(keys)`(편집기 포트), `citationLabel(…, narrative)`·`bibliographyEntry(key)`(렌더러 옵션). `@gogum4/editor-schema/csl`: Zotero CSL JSON을 읽고 인용 글·참고문헌 줄을 만드는 `parseCslJson`·`cslLabelForKeys`·`cslEntry`.
  - 새 노드·마크·속성(`meta`·`caption`·`narrative`·`status`, `kbd`·`bibliography`)이 생기므로 소비자는 본문 스키마 버전을 올린다. 새 옵션은 모두 꺼진 채가 기본이다(`meta`·`caption`은 속성 추가만).
- 13ef075: 이모지 자동완성과 제안을 더한다(`extras.emoji`를 켠 편집기). 줄 맨 앞이나 공백 뒤에서 `:`를 치면 메뉴가 뜬다.
  
  - `:`만 치면 **최근에 쓴 이모지**(없으면 기본 제안), 두 글자 이상이면 이름·한국어·영어 동의어로 찾은 후보(`:웃음`·`:하트`·`:좋아요`·`:thumbs`). 고르면 이모지가 입력되고 최근 목록(포트 `keyValue`의 `emoji.recent`)의 맨 앞에 오른다. 한 글자·시간 표기·코드 안에서는 뜨지 않는다.
  - `@gogum4/editor-schema/extras`: `searchEmoji`·`allEmoji`·`DEFAULT_EMOJI_SUGGESTIONS`·`EMOJI_KEYWORDS`. 편집기: `EmojiSuggest`(core), `menus.emoji`·`emojiMenuRender`(react, `createReactExtensions`가 기본으로 채운다), 문구 `extras.emojiMenu`.
  - 새로 더한 노드·마크는 없어서 본문 스키마 버전은 그대로다.

### Patch Changes

- Updated dependencies [59b83f1]
- Updated dependencies [13ef075]
  - @gogum4/editor-schema@0.5.0
  - @gogum4/editor-markdown@0.5.0

## 0.4.0

### Minor Changes

- 77a3ff4: 추가 문법(`extras`)을 더한다: 하이라이트(`==글==`)·위첨자·아래첨자·삽입·글자색·배경색·약어(마크), 주석(`%%글%%`)·태그(`#태그`)·인용(`[@citekey]`)·정의 목록·목차(`[toc]`), 이모지 단축 코드(`:smile:`), 인라인 각주(`^[글]`), 페이지의 제목 위치(`[[노트#제목]]`, `ImportContext.anchors`), Zotero 링크(`zotero://`).
  
  - **켜야 쓰인다**: `createCoreExtensions({ extras })`, `ImportContext.extras`, `MarkdownOptions.extras`. 켜지 않으면 스키마·읽기·쓰기가 그대로다(노트 앱 영향 없음). 켠 소비자는 본문 스키마 버전을 올린다. `renderMarkdown`은 기본으로 모두 읽는다(`extras: false`로 끈다).
  - 선택 서식 막대 `SelectionToolbar`(editor-react): 글을 선택하면 굵게·기울임·취소선·밑줄·코드, (켠 마크가 있으면) 하이라이트·위/아래 첨자·삽입, 글자색·배경색 팔레트, 약어 설명, 링크. 스키마에 없는 서식의 단추는 숨는다.
  - 옵션: `tags: { skipHexColors: true }`(16진 색 모양은 태그가 아님), `MarkdownOptions.abbrStyle: "definitions"`(약어를 `*[HTML]: 설명` 정의로), 정의 목록 설명의 줄바꿈, 이웃한 정의 목록 자동 합치기.
  - 편집기: 입력 규칙(`==글==`·`^글^`·`++글++`·`%%글%%`·`#태그 `·`[@키]`·`:이모지:`), 단축키(Ctrl+Shift+H 하이라이트, Ctrl+. 위첨자, Ctrl+, 아래첨자), 슬래시 항목(목차·정의 목록·주석·인용·글자색/배경색), 포트 `EditorPorts.citations`.
  - 렌더러: 새 마크·노드를 그리고, 옵션 `tagHref`·`citationLabel`·`citationHref`·`showComments`를 더한다.
  - 규칙은 `@gogum4/editor-schema/extras`(색·태그·인용·이모지 정리). 자세한 표기와 한계는 docs/MARKDOWN-DIALECT.md "추가 문법".

### Patch Changes

- Updated dependencies [77a3ff4]
  - @gogum4/editor-schema@0.4.0
  - @gogum4/editor-markdown@0.4.0

## 0.3.0

### Minor Changes

- 8ac3767: 콜아웃에 `title`(제목)과 `fold`(`+`/`-`, 접을 수 있음) 속성을 더하고, 임베드에 Bluesky 공급자를 더한다.
  
  - **콜아웃**: `> [!note]- 제목`의 제목은 이제 굵은 첫 문단이 아니라 `title` 속성으로, `+`/`-`는 `fold` 속성으로 읽고 그대로 내보낸다. 편집기 콜아웃 메뉴에서 제목과 접기를 정하고 제목 줄에서 접고 편다. 렌더러는 제목을 그리고 접을 수 있으면 `<details>`로 그린다. **이미 굵은 문단으로 저장된 글은 그대로 읽힌다.** 노드에 속성이 더해지므로 본문을 저장하는 소비자는 스키마 버전을 올린다(노트 앱은 콜아웃을 쓰므로 해당). 새 문구(`callout.titlePlaceholder` 등)가 문구 표에 더해졌다.
  - **Bluesky 임베드**: `![](https://bsky.app/profile/핸들 또는 DID/post/키)`. `embed.bsky.app`이 DID만 받아서 핸들 주소는 `embedSource`가 null(원본 링크만 보임)이다. `withBlueskyDid`·`blueskyProfile`, 편집기 포트 `resolveBlueskyHandle`, 렌더러 옵션 `blueskyDids`로 DID를 주면 그려진다.
- ec19b9d: Markdown 가져오기에 `ImportContext.profile`(방언 항목 덮어쓰기)과 `DialectProfile` 타입 내보내기를 더한다. `dialect: "obsidian"`에 `{ rawEmbeds: true, keepAnyHref: true, mdLinksToPages: false }`를 얹으면 콜아웃·수식·각주는 Obsidian대로 읽으면서 이미지·HTML·열 정렬 표는 원문으로 보존한다(블로그가 0.1의 `dialect: "blog"`를 대신해 쓴다). 쓰지 않으면 달라지는 것이 없다.

### Patch Changes

- Updated dependencies [8ac3767]
- Updated dependencies [ec19b9d]
  - @gogum4/editor-schema@0.3.0
  - @gogum4/editor-markdown@0.3.0

## 0.2.0

### Minor Changes

- 2f65502: **깨지는 변경(0.x라 minor)**: 블로그 방언을 없애고 Obsidian 호환 문법으로 일원화했다.
  
  - 제거: `dialect: "blog"`, `directive`·`softBreak` 노드, `ImportContext.rawDirectives`, `isContainerOpener`, `Directive`·`SoftBreak` 확장. `raw: true`는 `raw`·`rawInline`만 켠다(HTML 등 대응 노드 없는 조각용).
  - 콜아웃: 종류를 **아무 이름이나** 받는다(`> [!rocket]`). 기본 5종은 대문자(GitHub 알림), 그 밖은 소문자 그대로 쓰고, Obsidian 별칭을 5종으로 합치지 않는다. 아이콘 표 `EditorPorts.calloutIcons`·렌더러 `calloutIcons`, `calloutMeta()`.
  - 임베드(옵션 `embed: true`): `embed` 노드, `/임베드`, 주소로 공급자를 알아내는 `detectEmbed`(YouTube·X·Instagram·Pinterest·SoundCloud), Markdown은 `![](주소)`·`![|500x300](주소)`, 렌더러는 허용한 도메인의 iframe만 그린다. 소비자의 개체는 `EditorPorts.parseEmbedInput` + `reference` 노드(`![[슬러그]]`)로 잇는다.
  - 들여쓰기(옵션 `indent: true`): 문단·제목의 `indent`(1~8단계), Tab/Shift+Tab, Markdown은 줄 맨 앞 `&emsp;` × (단계×2), 렌더러는 2em 왼쪽 여백.
  - `renderMarkdown`에 `embeds`·`indent` 옵션(기본 켜짐).
  - **타입 이행**: `CalloutType`은 `string`이고 `CALLOUT_META`는 기본 5종만 키로 가진다 — 임의 이름의 모양은 `CALLOUT_META[type]` 대신 `calloutMeta(type, icons?)`로 읽는다(`CALLOUT_META[type].icon` → `calloutMeta(type).icon`). `calloutTypeFromName`은 별칭을 합치지 않고 이름을 그대로 돌려준다(이름으로 쓸 수 없는 글자면 null).
  - 노트 앱처럼 위 옵션을 켜지 않는 소비자는 스키마가 같다. 켜는 소비자는 본문 스키마 버전을 올린다.

### Patch Changes

- Updated dependencies [2f65502]
  - @gogum4/editor-schema@0.2.0
  - @gogum4/editor-markdown@0.2.0

## 0.1.0

### Minor Changes

- 3a5ab80: 첫 버전(0.1.0). 노트 앱·블로그(시각 모드)·캘린더(임베드 번들)가 쓰는 에디터 패키지: 스키마 규칙, Markdown 변환(Obsidian·블로그 방언), 읽기 전용 렌더러, TipTap 코어(포트·참조 노드·원문 보존 노드), React 화면과 다크 모드.
- 12bedd7: 일반 GFM 문서용 방언 `gfm`(위키 링크만 읽고 콜아웃·수식·각주·`^id`·HTML 변환 없음)과 방언 플래그 묶음(`DialectProfile`), `[[대상|표시]]`의 표시 글자를 `pageLink.label`로 보존, `gfm` 방언의 최소 이스케이프(`_`·`~`·`*`·`<`를 서식이 될 수 있는 자리만)와 글머리·할 일이 섞인 목록의 보존, 열자마자 문서 정리를 끝내는 옵션 `createCoreExtensions({ settle: true })`(원자 노드를 처음 누를 때 나는 "Selection passed to setSelection" 오류 방지), `gfm`에서 물결표 하나(`10~30`)를 취소선으로 읽지 않기·상대 경로 링크 보존, **이어지는 같은 서식의 글자 노드를 한 쌍의 기호로 묶는 내보내기**(굵은 글씨 안의 코드 조각 등 모든 방언), 참조 노드의 선택 속성 `props`(`{{table:이름 rows=5}}` 같은 설정; 해석기 `resolve`·`open`의 둘째 인자, `renderReference`의 `props`).

### Patch Changes

- Updated dependencies [3a5ab80]
- Updated dependencies [12bedd7]
  - @gogum4/editor-schema@0.1.0
  - @gogum4/editor-markdown@0.1.0
