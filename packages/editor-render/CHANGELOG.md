# @gogum4/editor-render

## 0.15.0

### Patch Changes

- Updated dependencies [752025a]
  - @gogum4/editor-schema@0.15.0
  - @gogum4/editor-markdown@0.15.0

## 0.14.1

### Patch Changes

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

- @gogum4/editor-markdown@0.13.1
  - @gogum4/editor-schema@0.13.1

## 0.13.0

### Minor Changes

- 62c34ac: UI 개편 3a(docs/JS-EDITOR-UI.md): 콜아웃의 색·아이콘 꾸미기. **본문 스키마가 더해진다**(속성 추가뿐이라 minor).
  
  - **새 속성** `callout.color`(`blue`·`emerald`·`purple`·`amber`·`rose`·`cyan`·`slate`)·`callout.icon`(`svg:<내장 이름>` 또는 이모지 한 개). 둘 다 선택이고 기본은 `null`(종류의 기본 색·아이콘). **이 버전을 모르는 옛 버전은 다시 저장할 때 두 속성을 잃는다** — 본문을 저장하는 소비자는 켤 때 자기 스키마 버전을 올린다. HTML은 `data-callout-color`·`data-callout-icon`(기본값이면 내보내지 않음).
  - **Markdown**: 값이 있을 때만 머리글 바로 아래에 `> <!-- callout: color=cyan icon=🚀 -->` 한 줄을 쓴다(기본값이면 출력은 그대로). 가져올 때 같은 줄을 읽고, 모르는 키·값은 무시한다. 명세는 `docs/MARKDOWN-DIALECT.md`.
  - **편집기 화면**: 아이콘 배지(28×28, 색 틴트)를 누르면 꾸미기 패널이 열린다 — 종류 프리셋(색·아이콘을 기본으로 되돌림)·색 7종·내장 벡터 아이콘 10종·빠른 이모지·이모지 직접 입력·제목 넣기/빼기·접기 설정. 제목 줄은 `[제목] … [접기 ▾]`이고 오른쪽의 종류 이름 라벨은 없다. 제목을 넣으면 입력칸에 바로 포커스가 간다. 왼쪽에 4px 강조 바가 생기고 색은 `color`가 종류보다 우선한다. 기존 `.callout-menu` 마크업은 없어지고 `.callout-picker`가 대신한다.
  - **렌더러**: `data-callout-color`·`data-callout-icon`을 내보내고 벡터 아이콘은 `<svg><path>`로 그린다. `render.css`에 `cyan`·`slate` 변수(밝은/어두운)와 `--callout-accent`가 더해진다.
  - **스키마 헬퍼**(`@gogum4/editor-schema/callout`): `CALLOUT_COLORS`·`normalizeCalloutColor`·`CALLOUT_SVG_ICONS`·`CALLOUT_SVG_ICON_NAMES`·`normalizeCalloutIcon`·`resolveCalloutIcon`·`calloutMetaComment`·`parseCalloutMetaComment`.
  - **글**(`strings.callout.picker`): 꾸미기 패널의 라벨·색 이름·아이콘 이름·이모지 안내가 더해졌다(ko/en 둘 다).
  - 아이콘이 `null`이면 지금처럼 종류의 이모지(`EditorPorts.calloutIcons`)를 쓴다.
- 79f0600: docs/JS-EDITOR-UI.md 갱신에 맞춘 규격 정렬(아직 게시 전인 콜아웃 속성의 이름을 바로잡는다).
  
  - **콜아웃 색 키**: `green`→`emerald`, `red`→`rose`, `gray`→`slate`. 라이트·다크 값은 문서의 7종 팔레트표 그대로이고, 새 `palette.css`(`--md-note-*`·`--md-tip-*`·`--md-imp-*`·`--md-warn-*`·`--md-err-*`·`--md-cyan-*`·`--md-slate-*`의 `-bg`/`-bd`/`-fg`)가 편집기 본문·자동완성 배지·`render.css`의 기준이다.
  - **콜아웃 내장 아이콘 10종**: `info`·`tip`·`important`·`warn`·`caution`·`star`·`bookmark`·`checkCirc`·`bolt`·`term`. 기본 아이콘은 이모지 대신 종류의 내장 SVG이고(개별 `icon` > `calloutIcons[type]` > 내장 SVG, 모르는 이름은 `info`), `calloutMeta(type)`이 종류의 기본 `color`·`svg`도 돌려준다.
  - **Obsidian 프리셋 10종**에 기본 색과 SVG를 정했다(`success`→`emerald`/`checkCirc`, `danger`→`rose`/`bolt` …). 편집기와 렌더러 모두 같은 표를 따른다.
  - **자동완성 배지**: `Keyword`(파랑)·`Function`(보라)·`Word`(중립)·`Type`(초록)·`Literal`(호박)·`Diagram`(청록)으로 종류마다 색이 다르다.
  - **슬래시 항목 `category?: string`**: 소비자가 더한 항목이 구역을 직접 정할 수 있다. 기본 분류 뒤에 소비자가 정한 이름의 구역이 생기고, 분류 없는 항목은 맨 끝이다(`slashItemCategory`·`slashCategoriesOf`). 지정하지 않으면 예전과 같다.
  - 임베드 입력의 적용 단추 문구를 `끼워 넣기`로 바꿨다.
- e7775f8: UI 개편 4(docs/JS-EDITOR-UI.md): 다이어그램·그래프·표·토글을 손보고 렌더러의 시각 언어를 에디터와 맞춘다. 저장 형식·Markdown 표기는 그대로다.
  
  - **다이어그램(mermaid)·수식 그래프(plot)**: 그림에 마우스를 올리면 오른쪽 위에 동작 알약이 뜬다 — 크게 보기 · SVG 복사 · (mermaid) 코드 접기/보기 · (3D plot) 시점 초기화. 3D 그래프에는 "드래그로 회전" 배지가 붙는다.
  - **크게 보기 창**: 배경을 어둡게·밝게·투명(체크무늬)으로 바꾸고, SVG·PNG(2배)로 저장하고, 방향키(Shift는 크게)로 옮기고, Tab이 창 안에서만 돈다. plot도 같은 창을 쓴다. (PNG는 `data:` 주소로 그려서 mermaid의 HTML 라벨이 든 그림도 내보낼 수 있다.)
  - **표**: 표에 마우스를 올리면 아래 가장자리에 `+ 행`, 오른쪽 가장자리에 `+ 열` 단추가 떠서 끝에 한 줄·한 열을 더한다(`TableToolbar`가 함께 그린다). 열 너비 가이드선은 둥근 끝과 번짐으로 더 잘 보인다.
  - **토글**: 열린 본문 왼쪽에 2px 세로 가이드선, 닫히면 숨은 블록 개수 배지(`블록 n개`), 화살표를 제목 첫 줄 가운데로 맞춘다(H1~H3 제목 포함).
  - **editor-render**: 토글(`<details>`)·체크 상자와 상태 색(18×18px)·`h4`~`h6`를 에디터와 같은 모양으로 맞춘다(`--md-slate-accent` 추가).
  - 새 문구: `mermaid.viewer.{bg*,save*}`, `mermaid.preview.*`, `plot.{rotateBadge,actions,resetView,enlarge,copySvg,copied,copyFailed}`, `toggle.hiddenCount`, `table.edge.*`.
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

- cdd2d46: 가로·세로 배치 전수 점검 결과를 바로잡는다 — 저장 형식은 그대로다.
  
  - **읽기 전용 렌더러의 할 일 체크 상자**: 항목 줄 높이를 늘리던 문단 여백을 걷어 내고, 체크 상자를 첫 줄 한가운데에 둔다(전에는 글자보다 15px 가까이 위에 떠 있었다).
  - **태그·인용 칩**: 좁은 화면에서 칩 안에서 줄이 바뀌지 않고 칩째로 다음 줄로 넘어간다.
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

- @gogum4/editor-markdown@0.11.2
  - @gogum4/editor-schema@0.11.2

## 0.11.1

### Patch Changes

- @gogum4/editor-markdown@0.11.1
  - @gogum4/editor-schema@0.11.1

## 0.11.0

### Patch Changes

- @gogum4/editor-markdown@0.11.0
  - @gogum4/editor-schema@0.11.0

## 0.10.1

### Patch Changes

- @gogum4/editor-markdown@0.10.1
  - @gogum4/editor-schema@0.10.1

## 0.10.0

### Patch Changes

- @gogum4/editor-markdown@0.10.0
  - @gogum4/editor-schema@0.10.0

## 0.9.0

### Patch Changes

- @gogum4/editor-markdown@0.9.0
  - @gogum4/editor-schema@0.9.0

## 0.8.1

### Patch Changes

- @gogum4/editor-markdown@0.8.1
  - @gogum4/editor-schema@0.8.1

## 0.8.0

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
