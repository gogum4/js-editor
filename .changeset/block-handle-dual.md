---
"@gogum4/editor-react": minor
"@gogum4/editor-core": minor
---

UI 개편 3b(docs/JS-EDITOR-UI.md): 블록 핸들을 `[+] [⋮⋮]` 듀얼 핸들로 바꾸고 동작 메뉴·드롭 가이드선을 더한다. 저장 형식·Markdown 표기는 그대로다.

- **`+`**: 블록 아래에 빈 문단을 만들고 `/` 명령 메뉴를 연다(그 블록이 이미 빈 문단이면 그 자리에서 연다).
- **`⋮⋮`**: 끌면 블록 이동, 누르면 블록을 선택하고 동작 메뉴가 열린다 — 복제 · 블록 종류 바꾸기(문단·제목만, `/` 메뉴와 같은 항목) · 위/아래로 이동 · 삭제, 그 사이에 소비자 동작. ↑↓ Home End Enter Esc로 고른다.
- **드롭 가이드선**: 끄는 동안 놓일 자리(바깥쪽 블록 사이)에 2px 강조선이 보이고, 놓기는 그 자리로 정확히 간다(`handleDrop` → `moveBlockTo`). 끄는 동안 ProseMirror 기본 드롭 커서는 숨긴다. 핸들은 블록이 스크롤 칸 밖이면 거두고, 왼쪽 여백이 좁으면 `⋮⋮`만 남긴다.
- **core**: `BlockHandle` 옵션에 `addLabel`·`menu`가 더해졌다. `EditorMenus.blockActions`(`BlockActionsRender`·`BlockActionsMenu`·`BlockActionsRequest`)로 동작 메뉴를 주입한다(없으면 `⋮⋮`은 블록 선택만 한다). 블록 단위 함수 `selectBlockAt`·`duplicateBlockAt`·`deleteBlockAt`·`moveBlockAt`·`moveBlockTo`·`addBlockBelow`를 내보낸다. 글: `strings.blockHandle`에 `add`·`menu`가 더해졌다(ko/en).
- **react**: `reactMenus.blockActions`가 기본으로 들어간다. 메뉴에 동작을 끼우려면(예: 블록 링크 복사) `createBlockActionsRender({ extraActions })`를 `menus.blockActions`로 넘긴다. 아이콘 `duplicate`·`arrowUp`·`arrowDown`·`chevronLeft`가 더해졌다.
- **DOM이 바뀐다**: `.md-block-handle`은 이제 `[data-block-add]`(`+`)와 `[data-block-grip]`(`⋮⋮`, 끌 수 있는 것은 이쪽) 두 단추를 담는다. 핸들 전체는 더 이상 `draggable`이 아니다.
