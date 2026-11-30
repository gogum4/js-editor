---
"@gogum4/editor-core": minor
"@gogum4/editor-react": minor
---

SVG 이미지의 색 맞춤이 **밝은 바탕**에서도 일한다 — 어두운 바탕에 맞춰 그린 SVG(투명 바탕에 흰 글자)가 밝은 스킨에서 보이지 않던 문제.

- `editor-core`: `svgThemeFromStyle`가 바탕이 글자보다 밝으면 `recolor.to: "light"`인 테마를 만든다. `themeSvgText`는 이때 **어두운 바탕용으로 그린 SVG만** 알아내(`looksDrawnForDark`: 스스로 칠한 바탕이 없고, 글자 — 글자가 없으면 도형의 선·칠 — 의 60% 이상이 거의 흰색) 어두운 바탕 쪽과 같은 방식으로(`recolorForLightTheme`, 색조·채도는 지키고 밝기만 뒤집는다. 잉크였던 색은 밝은 바탕에서 읽히도록 밝기 상한을 둔다) 바꾼다. 흰 바탕용 SVG, 화면을 덮는 불투명 바탕이 있는 SVG, 스스로 `prefers-color-scheme`를 다루는 SVG는 그대로다. `<style>`의 클래스·상속으로 칠한 색도 읽는다. `svgThemeKey`에 방향이 들어간다.
- `--md-svg-recolor: off`면 어느 쪽이든 색은 건드리지 않는다.
- 밝은 스킨에서는 이제 모든 SVG가 테마 사본 경로를 지난다(알아내지 못한 SVG는 원본 글 그대로의 사본). 글꼴 설정이 없던 밝은 테마에서도 SVG를 한 번 읽어 판단한다.
