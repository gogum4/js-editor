---
"@gogum4/editor-core": patch
"@gogum4/editor-react": patch
---

목차 항목을 누르면 그 제목으로 부드럽게 스크롤한다 — 저장 형식은 그대로다.

- 전에는 바로 뛰었다(`focus()`와 ProseMirror의 `scrollIntoView`가 즉시 이동). 이제 선택만 옮기고 스크롤은 `scrollIntoView({ behavior: "smooth" })`로 한다.
- 운영체제의 "움직임 줄이기"(`prefers-reduced-motion`)를 켠 사람에게는 이전처럼 바로 옮긴다.
- 제목에 `scroll-margin-top: 4.5rem`을 두어 위의 고정 도구 막대에 가리지 않는다.
