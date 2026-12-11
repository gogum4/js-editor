---
"@gogum4/editor-schema": minor
"@gogum4/editor-core": minor
"@gogum4/editor-react": minor
---

UI 개편 3e(docs/JS-EDITOR-UI.md): 코드 블록 막대·실시간 줄 번호/강조 줄과 할 일 상태 색·빠른 선택을 더한다. 저장 형식·Markdown 표기는 그대로다.

- **코드 블록**: 막대에 배경 단차·하단 구분선을 두고 제목(파일명) 배지·"강조 n줄" 배지를 보인다. `meta`의 줄 번호(`showLineNumbers`)와 강조 줄(`{2,4}`)을 **편집 중에도 실시간으로** 그린다(글이 늘면 번호도 늘고, 강조 띠는 글 뒤에 깔린다). 막대의 단추 3개: 줄 번호(메타의 `showLineNumbers`를 켜고 끈다 — `withLineNumbers`), 들여쓰기 가이드(탭 칸마다 세로선), 줄바꿈. 복사하면 ✓와 초록 "복사됨"이 뜬다.
- **줄바꿈 기본값 변경**: 코드는 이제 기본이 `white-space: pre`(줄바꿈 없음, 가로 스크롤)다. 이전에는 `NodeViewContent`의 기본 인라인 스타일 때문에 항상 줄바꿈됐다. 줄바꿈 단추를 켜면 예전처럼 접고, 이때는 줄 높이가 달라져 **줄 번호·강조 띠를 숨긴다**(보기 전용 설정이라 문서·저장에 영향 없음).
- **할 일(`taskStatus` extras)**: 체크 상자를 일반·상태 모두 같은 18×18px 둥근 컨트롤로 통일하고, 상태별 색(진행=파랑, 중요=앰버, 질문=보라, 미룸=슬레이트, 취소=회색+취소선)을 입힌다. 항목에 마우스를 올리면 오른쪽에 **상태 단추**가 뜨고 누르면 6가지 선택 목록이 열린다(Alt+클릭·단축키도 그대로).
- 새 문구: `codeBlock.{lineNumbers,wrap,tabGuide,wrapNote,titleLabel,highlighted}`, `taskStatus.*`. 새 CSS 토큰 `--md-c-64748b`(다크 값 포함), 아이콘 `wrap`·`tabGuide`.
