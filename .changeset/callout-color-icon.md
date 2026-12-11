---
"@gogum4/editor-react": minor
"@gogum4/editor-schema": minor
"@gogum4/editor-markdown": minor
"@gogum4/editor-render": minor
"@gogum4/editor-core": minor
---

UI 개편 3a(docs/JS-EDITOR-UI.md): 콜아웃의 색·아이콘 꾸미기. **본문 스키마가 더해진다**(속성 추가뿐이라 minor).

- **새 속성** `callout.color`(`blue`·`emerald`·`purple`·`amber`·`rose`·`cyan`·`slate`)·`callout.icon`(`svg:<내장 이름>` 또는 이모지 한 개). 둘 다 선택이고 기본은 `null`(종류의 기본 색·아이콘). **이 버전을 모르는 옛 버전은 다시 저장할 때 두 속성을 잃는다** — 본문을 저장하는 소비자는 켤 때 자기 스키마 버전을 올린다. HTML은 `data-callout-color`·`data-callout-icon`(기본값이면 내보내지 않음).
- **Markdown**: 값이 있을 때만 머리글 바로 아래에 `> <!-- callout: color=cyan icon=🚀 -->` 한 줄을 쓴다(기본값이면 출력은 그대로). 가져올 때 같은 줄을 읽고, 모르는 키·값은 무시한다. 명세는 `docs/MARKDOWN-DIALECT.md`.
- **편집기 화면**: 아이콘 배지(28×28, 색 틴트)를 누르면 꾸미기 패널이 열린다 — 종류 프리셋(색·아이콘을 기본으로 되돌림)·색 7종·내장 벡터 아이콘 10종·빠른 이모지·이모지 직접 입력·제목 넣기/빼기·접기 설정. 제목 줄은 `[제목] … [접기 ▾]`이고 오른쪽의 종류 이름 라벨은 없다. 제목을 넣으면 입력칸에 바로 포커스가 간다. 왼쪽에 4px 강조 바가 생기고 색은 `color`가 종류보다 우선한다. 기존 `.callout-menu` 마크업은 없어지고 `.callout-picker`가 대신한다.
- **렌더러**: `data-callout-color`·`data-callout-icon`을 내보내고 벡터 아이콘은 `<svg><path>`로 그린다. `render.css`에 `cyan`·`slate` 변수(밝은/어두운)와 `--callout-accent`가 더해진다.
- **스키마 헬퍼**(`@gogum4/editor-schema/callout`): `CALLOUT_COLORS`·`normalizeCalloutColor`·`CALLOUT_SVG_ICONS`·`CALLOUT_SVG_ICON_NAMES`·`normalizeCalloutIcon`·`resolveCalloutIcon`·`calloutMetaComment`·`parseCalloutMetaComment`.
- **글**(`strings.callout.picker`): 꾸미기 패널의 라벨·색 이름·아이콘 이름·이모지 안내가 더해졌다(ko/en 둘 다).
- 아이콘이 `null`이면 지금처럼 종류의 이모지(`EditorPorts.calloutIcons`)를 쓴다.
