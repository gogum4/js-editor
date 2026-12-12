---
"@gogum4/editor-react": minor
"@gogum4/editor-schema": minor
"@gogum4/editor-markdown": minor
"@gogum4/editor-render": minor
"@gogum4/editor-core": minor
---

UI 개편 1단계(docs/JS-EDITOR-UI.md): 색 토큰을 한 체계로 모으고 알려진 결함을 고친다. 저장 형식(ProseMirror JSON)·Markdown 표기는 그대로다.

- **시맨틱 토큰(`styles/tokens.css`, `styles.css`가 함께 가져온다)**: `--md-bg`·`--md-surface`·`--md-surface-2`·`--md-surface-hover`·`--md-border`(`-strong`)·`--md-fg`(`-muted`·`-faint`)·`--md-accent`(`-soft`·`-fg`)·`--md-danger`(`-soft`)·`--md-ring`·`--md-radius-*`·`--md-shadow-*`. 값은 기존 `--md-c-<값>` 토큰을 거쳐 정해지므로 **`--md-c-*`로 스킨을 입힌 소비자와 다크 모드는 고칠 것이 없다.** `:root`에서 정하니 `<html>`에 스킨 변수를 두는 현재 방식이 그대로 맞는다.
- **`ui.css`의 `--md-c-oklch-*` 토큰을 없앤다**(메뉴·편집 창이 시맨틱 토큰을 읽는다). 이 이름을 직접 덮어쓰던 소비자가 있다면 `--md-border`·`--md-fg` 등으로 옮긴다. 밝은 모드의 회색 값은 눈에 띄지 않을 만큼만 달라진다.
- **하드코딩 색 제거**: 정의되지 않은 `--md-border`·`--md-subtle` 참조, 어두운 모드에서 안 보이던 `rgba(0,0,0,.06)` 호버(→ 글자색 7%의 `--md-surface-hover`), 콜아웃 제목 초점·표 선택 칸·색 견본 테두리·그림자의 날 `rgb()`를 토큰으로 바꾼다. 날 `rgb()`·`rgba()`는 `check-css-tokens`가 막는다.
- **초점·모션**: 버튼·입력칸·링크에 통일된 `:focus-visible` 링(`--md-ring`), 마메이드 크게 보기 도구 단추의 초점 표시, `prefers-reduced-motion: reduce`에서 전환·애니메이션을 끈다.
- **제목 `h4`~`h6`** 크기·굵기를 복구한다(본문과 구분이 안 되던 것).
- **결함 수정**: LaTeX 자동완성·언어 선택에서 마우스를 올리기만 해도 목록이 스크롤되던 것(키보드로 옮길 때만 스크롤), 주석·인용·원문(인라인) 입력칸에서 한글 조합을 확정하는 Enter가 저장·닫기로 새던 것과 전각 글자에서 입력칸 폭이 모자라던 것, 같은 제목이 여럿일 때 목차가 늘 첫 제목으로 점프하던 것(순서 기준으로 이동), 정의 목록의 빈 용어·설명 줄에 안내 글이 안 보이던 것.
- **위치 계산**: `computeFloatingPosition`(`@gogum4/editor-schema/menuPosition`)을 더하고, 선택 서식 막대가 고정 좌표(`36`·`center - 160`·`innerWidth - 340`) 대신 실측 크기로 놓인다(패널을 열어도 화면 안에 있고 막대가 튀지 않는다). 고정 서식 막대의 삽입 메뉴도 실측 크기로 놓이고 아래에 자리가 없으면 위로 뒤집힌다.
