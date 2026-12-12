---
"@gogum4/editor-react": minor
"@gogum4/editor-core": minor
---

UI 개편 3c(docs/JS-EDITOR-UI.md): 이미지 블록의 확대·편집·복사·저장·삭제와 크기 손잡이·상태 표시를 개편한다. 저장 형식·Markdown 표기는 그대로다.

- **막대**: 정렬은 아이콘 단추가 되고, 너비 프리셋 뒤에 **확대**·**Alt 편집**·**복사**·**저장**·**삭제**가 붙는다. 위쪽 자리가 모자라 막대가 잘릴 때(이미지가 스크롤 칸 위쪽에 가까울 때)는 이미지 안쪽 위(`data-placement="inside"`)로 옮겨 간다.
- **확대(라이트박스)**: 막대의 확대 단추나 이미지 더블클릭으로 연다. Esc·바깥(어두운 바탕)·닫기 단추로 닫고, 닫으면 포커스가 원래 자리로 돌아간다(`role="dialog"`, `aria-modal`).
- **Alt 편집**: 막대의 `Alt` 단추가 입력 창을 띄우고 Enter/저장으로 `alt`를 바꾼다(Esc 취소).
- **복사·저장**: 복사는 PNG로 클립보드에(PNG가 아니면 캔버스로 바꿔서), 저장은 `image-<해시 8자>.<확장자>`로 내려받는다. 성공·실패는 `notifier.notice`로 알린다.
- **크기 손잡이**: 양쪽 가장자리 세로 가운데의 알약 모양이 되고(`aria-orientation="vertical"`), 끄는 동안 이미지 위에 `px` 배지(`.image-size-badge`)가 실시간으로 보인다. 막대 안의 `px` 표시(`.image-toolbar-size`)는 없어졌다.
- **읽는 중·오류**: `AssetImage`가 읽는 동안 반짝이는 뼈대(스켈레톤, `prefers-reduced-motion`이면 정지)를 보이고, 읽지 못하면 아이콘·안내와 **다시 시도** 단추(`data-image-retry`)를 보인다. 오류 상태의 `role`은 `img`에서 `group`으로 바뀐다. 버전 비교 화면도 같은 부품을 쓴다.
- **글**(`strings.image`): `retry`·`actions`·`lightbox`·`closeLightbox`·`altLabel`·`altPlaceholder`·`altSave`·`copied`·`copyFailed`·`saveFailed`가 더해졌다(ko/en). 아이콘 `zoom`·`download`·`refresh`·`imageOff`가 더해졌다.
- **DOM이 바뀐다**: 정렬 단추는 글자 대신 아이콘이고(`aria-label`에 이름), 읽는 중 자리표시는 `<span class="image-skeleton-label">`을 담는다.
