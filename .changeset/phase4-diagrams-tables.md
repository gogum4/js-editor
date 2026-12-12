---
"@gogum4/editor-core": minor
"@gogum4/editor-react": minor
"@gogum4/editor-render": minor
---

UI 개편 4(docs/JS-EDITOR-UI.md): 다이어그램·그래프·표·토글을 손보고 렌더러의 시각 언어를 에디터와 맞춘다. 저장 형식·Markdown 표기는 그대로다.

- **다이어그램(mermaid)·수식 그래프(plot)**: 그림에 마우스를 올리면 오른쪽 위에 동작 알약이 뜬다 — 크게 보기 · SVG 복사 · (mermaid) 코드 접기/보기 · (3D plot) 시점 초기화. 3D 그래프에는 "드래그로 회전" 배지가 붙는다.
- **크게 보기 창**: 배경을 어둡게·밝게·투명(체크무늬)으로 바꾸고, SVG·PNG(2배)로 저장하고, 방향키(Shift는 크게)로 옮기고, Tab이 창 안에서만 돈다. plot도 같은 창을 쓴다. (PNG는 `data:` 주소로 그려서 mermaid의 HTML 라벨이 든 그림도 내보낼 수 있다.)
- **표**: 표에 마우스를 올리면 아래 가장자리에 `+ 행`, 오른쪽 가장자리에 `+ 열` 단추가 떠서 끝에 한 줄·한 열을 더한다(`TableToolbar`가 함께 그린다). 열 너비 가이드선은 둥근 끝과 번짐으로 더 잘 보인다.
- **토글**: 열린 본문 왼쪽에 2px 세로 가이드선, 닫히면 숨은 블록 개수 배지(`블록 n개`), 화살표를 제목 첫 줄 가운데로 맞춘다(H1~H3 제목 포함).
- **editor-render**: 토글(`<details>`)·체크 상자와 상태 색(18×18px)·`h4`~`h6`를 에디터와 같은 모양으로 맞춘다(`--md-slate-accent` 추가).
- 새 문구: `mermaid.viewer.{bg*,save*}`, `mermaid.preview.*`, `plot.{rotateBadge,actions,resetView,enlarge,copySvg,copied,copyFailed}`, `toggle.hiddenCount`, `table.edge.*`.
