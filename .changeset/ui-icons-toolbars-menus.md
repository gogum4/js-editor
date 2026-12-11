---
"@gogum4/editor-react": minor
"@gogum4/editor-schema": minor
"@gogum4/editor-markdown": minor
"@gogum4/editor-render": minor
"@gogum4/editor-core": minor
---

UI 개편 2단계(docs/JS-EDITOR-UI.md): 아이콘 체계와 막대·메뉴 개편. 저장 형식(ProseMirror JSON)·Markdown 표기는 그대로다.

- **내장 아이콘셋**: `Icon`·`ICON_NAMES`·`IconName`을 `@gogum4/editor-react`에서 내보낸다(24×24 선 아이콘, `currentColor`). 막대·메뉴의 글자·이모지 모양(`↶`·`•`·`🔗` …)이 SVG로 바뀐다.
- **FixedToolbar**: 실행 취소·다시 실행은 할 수 있을 때만 켜진다. 단추 이름에 플랫폼별 단축키가 붙는다(Ctrl/⌘). 블록 종류는 네이티브 `<select>` 대신 제목 크기를 미리 보여 주는 목록이다. 하이라이트·글자색·링크·문단 정렬 단추가 더해졌고, 좁으면 막대 끝에 그늘이 보인다. "삽입" 메뉴에 찾기 칸·분류 구역·키보드 탐색(↑↓ Home End Enter Esc)이 생겼다. **네이티브 `<select>`가 없어졌으므로 `[data-action="block-type"]`을 `select`로 읽던 시험은 단추로 바꾼다.**
- **SelectionToolbar**: 묶음 구분선, 서식 지우기, 링크 폼(해제·열기 단추, 주소 검증 — `javascript:` 등은 거절), 색상 칩(글자색 "A"·배경색 채운 원, 걸린 색 표시와 `aria-pressed`).
- **TableToolbar**: 14개 단추를 행·열·셀·열 정렬·표 묶음으로 나누고 아이콘으로 바꿨다. 실제 크기를 재어 놓고, 글을 선택한 동안에는 선택 서식 막대와 겹치지 않게 표 아래로 내려간다. 표 삭제는 3초 안에 한 번 더 눌러야 한다.
- **슬래시·자동완성·이모지 메뉴**: 활성 항목에 강조 바, Home·End 키. 슬래시는 아이콘 칸·분류 머리글·Markdown/단축키 표시·검색어 강조, 글자색·배경색 항목은 한 줄로 접힌다. 자동완성은 앞부분 굵게 + 종류 이름표. 이모지는 검색어가 없을 때 6열 격자와 `:이름:` 미리 보기.
- **글 사전(`EditorStrings`)에 항목이 더해진다**: `slash.categories`·`slash.colorGroup`, `selection.clearFormatting`·`openLink`·`linkInvalid`, `fixed.filterLabel`·`filterPlaceholder`·`noMatch`·`align`, `table.groups`·`confirmDelete`. 직접 사전을 만들어 넘기는 소비자는 이 키를 채워야 타입 검사가 통과한다.
- core가 `slashCategoryOf`·`isColorSlashItem`·`SLASH_CATEGORIES`·`SlashCategory`를 내보낸다.
