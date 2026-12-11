---
"@gogum4/editor-schema": minor
"@gogum4/editor-core": minor
"@gogum4/editor-react": minor
"@gogum4/editor-render": minor
---

docs/JS-EDITOR-UI.md 갱신에 맞춘 규격 정렬(아직 게시 전인 콜아웃 속성의 이름을 바로잡는다).

- **콜아웃 색 키**: `green`→`emerald`, `red`→`rose`, `gray`→`slate`. 라이트·다크 값은 문서의 7종 팔레트표 그대로이고, 새 `palette.css`(`--md-note-*`·`--md-tip-*`·`--md-imp-*`·`--md-warn-*`·`--md-err-*`·`--md-cyan-*`·`--md-slate-*`의 `-bg`/`-bd`/`-fg`)가 편집기 본문·자동완성 배지·`render.css`의 기준이다.
- **콜아웃 내장 아이콘 10종**: `info`·`tip`·`important`·`warn`·`caution`·`star`·`bookmark`·`checkCirc`·`bolt`·`term`. 기본 아이콘은 이모지 대신 종류의 내장 SVG이고(개별 `icon` > `calloutIcons[type]` > 내장 SVG, 모르는 이름은 `info`), `calloutMeta(type)`이 종류의 기본 `color`·`svg`도 돌려준다.
- **Obsidian 프리셋 10종**에 기본 색과 SVG를 정했다(`success`→`emerald`/`checkCirc`, `danger`→`rose`/`bolt` …). 편집기와 렌더러 모두 같은 표를 따른다.
- **자동완성 배지**: `Keyword`(파랑)·`Function`(보라)·`Word`(중립)·`Type`(초록)·`Literal`(호박)·`Diagram`(청록)으로 종류마다 색이 다르다.
- **슬래시 항목 `category?: string`**: 소비자가 더한 항목이 구역을 직접 정할 수 있다. 기본 분류 뒤에 소비자가 정한 이름의 구역이 생기고, 분류 없는 항목은 맨 끝이다(`slashItemCategory`·`slashCategoriesOf`). 지정하지 않으면 예전과 같다.
- 임베드 입력의 적용 단추 문구를 `끼워 넣기`로 바꿨다.
