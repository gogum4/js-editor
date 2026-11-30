---
"@gogum4/editor-core": minor
"@gogum4/editor-react": minor
---

SVG 이미지를 테마에 맞춰 보인다(저장된 바이트는 그대로, 보일 때만 고친 사본).

- `editor-core`: `themeSvgText`(색·글꼴을 바꾼 SVG 글), `svgThemeFromStyle`(CSS 변수 → 테마), `svgThemeKey`, `isEmptySvgTheme`, 형 `SvgDisplayTheme`를 더한다. `assetCacheFor(...).loadUrl(hash, mime, theme?)`가 SVG에 테마를 주면 맞춘 사본의 주소를 따로 만든다(원본 글을 기억해 테마가 바뀌어도 저장소를 다시 읽지 않는다).
  - 색: 바탕이 글자보다 어두우면(다크 모드·어두운 스킨) 흰 바탕·검은 선을 전제로 그린 색을 뒤집는다. 무채색은 테마의 글자색↔바탕색 사이로, 유채색은 OKLab에서 색조·채도를 지키고 밝기만 뒤집되 선·글자였던 색은 대비 하한을 둔다. 칠하지 않은 도형(기본 검정)도 글자색이 된다. 마스크·필터 안과 스스로 `prefers-color-scheme`를 다루는 SVG는 건드리지 않는다.
  - 글꼴: 고정폭 글자는 `--md-svg-font-mono`, 나머지는 `--md-svg-font`로 바꾼다(비우면 원본, 설치된 글꼴만).
- `editor-react`: `AssetImage`가 자리의 CSS 변수(`--md-svg-fg`·`--md-svg-bg`·`--md-svg-font`·`--md-svg-font-mono`·`--md-svg-recolor: off`)를 읽어 SVG를 맞추고, 테마가 바뀌면(`<html>`·`<body>` 속성, `<head>`의 스타일, OS 밝음/어두움) 자리표시 없이 바꿔 그린다. `editor.css`가 `.md-editor`에 `--md-svg-fg`·`--md-svg-bg`의 기본값(본문 글자색·바탕색 토큰)을 둔다 — 소비자가 다크 토큰을 쓰면 따로 할 일이 없다.
