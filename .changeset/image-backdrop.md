---
"@gogum4/editor-core": minor
"@gogum4/editor-react": minor
---

투명한 래스터 이미지(PNG·WebP·GIF·AVIF)에 **필요할 때만 바탕을 까는** 옵션 — 흰 바탕용으로 그린 검은 선은 어두운 스킨에서, 어두운 바탕용으로 그린 흰 선은 밝은 스킨에서 안 보이던 것을 이미지의 색은 건드리지 않고 풀어 준다.

- `editor-core`: `imageBackdrop.ts` — `measureImagePixels`(투명 비율·불투명 부분의 평균 밝기), `backdropFor`(판단), `imageBackdropFromStyle`·`imageBackdropKey`(CSS 변수 읽기), 타입 `Backdrop`·`ImageBackdropMode`·`ImageStats`. `AssetCache.analyze(hash, mime)`가 이미지를 96px 너비로 줄여 한 번만 읽는다(알파 없는 형식·SVG·해독 실패는 null).
- `editor-react`: `AssetImage`가 `--md-image-backdrop`을 읽는다 — `off`(기본, 변수가 없으면 끔) · `auto`(투명 15% 이상이고 불투명 부분의 평균 밝기가 스킨 바탕과 비슷해 안 읽힐 때만: 어두운 스킨에서 평균 0.35 미만이면 밝은 바탕, 밝은 스킨에서 0.65 초과면 어두운 바탕, 가운데 밝기(색이 섞인 로고·사진 컷아웃)는 그대로) · `always`(투명한 이미지 전부, 잉크와 대비가 큰 쪽). 이미지를 보이기 전에 분석을 마쳐 바탕이 나중에 생기는 깜빡임이 없다. 바탕 색은 `--md-image-backdrop-light`·`-dark`(기본 #f4f4f5·#27272a), 여백·모서리는 `editor.css`의 `img[data-md-image-backdrop]`.
- JPEG 등 알파가 없는 이미지와 투명하지 않은(자체 배경이 있는) 이미지는 어느 모드에서도 건드리지 않는다. 저장된 이미지·본문 스키마·Markdown은 그대로다(보일 때만 바꾼다).
