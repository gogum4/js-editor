---
"@gogum4/editor-schema": minor
"@gogum4/editor-markdown": minor
"@gogum4/editor-render": minor
"@gogum4/editor-core": minor
"@gogum4/editor-react": minor
---

표와 블록 편집을 다듬는다.

- **표 열 정렬**: 표 편집 막대에 열 정렬 단추(왼쪽·가운데·오른쪽)가 생기고, 누르면 그 열의 모든 칸을 정렬한다(칸 안 문단의 `textAlign`이라 새 속성 없음). 행을 더하면 위·아래 행의 열 정렬을 물려받는다(도구 막대와 표 끝의 Tab 모두). Markdown은 GFM 구분선(`:---:`·`---:`)으로 내보내고 읽는다 — 예전에는 정렬이 든 표를 원문으로만 보존하거나 정렬을 버렸다.
- **표 설명(캡션)**: 표 노드에 `caption` 속성(문자열, 없으면 null)을 더한다. 표 아래에 작은 글씨로 보이고 그 자리에서 고친다(표 편집 막대의 "표 설명"으로 칸을 연다). HTML은 `<caption>`, 읽기 전용 렌더러도 `<caption>`, Markdown은 표 아래 `Table: 설명` 한 줄이다. **본문 스키마가 바뀐다** — 소비자는 이 버전으로 올릴 때 자기 본문 스키마 버전을 올려 구버전이 새 표를 열지 못하게 한다.
- **블록 끌기 핸들**: 블록 왼쪽에 마우스를 올리면 뜨는 핸들을 끌어 바깥쪽 블록의 순서를 바꾼다(누르면 블록 선택). `Alt+Shift+↑/↓`로도 옮긴다(`moveBlock`). 블록 id는 그대로 따라간다. `createCoreExtensions({ blockHandle: false })`로 끈다.
- **다듬기**: 표(머리글 구분·줄무늬·행 강조·여유 있는 칸), 인용(옅은 바탕), 목록 항목 간격, 구분선 여백, 제목 자간.
