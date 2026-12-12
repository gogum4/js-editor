---
"@gogum4/editor-core": minor
"@gogum4/editor-react": minor
---

수식·각주 카드를 다듬는다.

- 수식·각주 편집 카드: 입력칸 `blur` 저장을 **카드 바깥 누름 저장**으로 바꿔 카드 안을 누르거나 스크롤해도 닫히지 않게 하고, 아래 줄을 `[삭제] … [취소] [저장]`으로, 머리줄에 닫기(×)를 둔다. 폭은 `min(420px, 100vw - 16px)`.
- 수식 카드: 인라인 ↔ 블록 한 번에 전환(`convertMath`·`canConvertMath`), 자주 쓰는 식 칩(`MATH_SNIPPETS`: 분수·제곱근·합·적분·행렬), 입력칸 자동 높이.
- 인라인 수식의 LaTeX 오류를 본문에서 점선 밑줄 + 올리면 메시지로 보인다.
- 각주: 번호에 마우스를 올리면 지연 없는 미리보기 팝오버가 뜨고(브라우저 `title` 대체), 아래 각주 목록 항목마다 `↩ 본문` 단추가 그 각주 자리로 돌아간다(`jumpToFootnote`).
- 새 문구: `math.{cancel,save,close,kindLabel,toInline,toBlock,snippetsLabel,snippets,errorPrefix}`, `footnote.{cancel,save,close,backToText,backToTextTitle,previewHint}`. DOM 변화: 각주 번호의 `title`이 `aria-label`로, 각주 목록 항목이 `span.footnote-text` + `button.footnote-back` 구조로 바뀐다.
