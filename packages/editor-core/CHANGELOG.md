# @gogum4/editor-core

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
