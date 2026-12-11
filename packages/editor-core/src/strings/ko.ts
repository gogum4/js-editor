import type { EditorStrings } from "./types";

export const koStrings: EditorStrings = {
  placeholder: { heading: "제목", empty: "'/'를 눌러 명령을 입력하세요" },
  slash: {
    menuLabel: "명령 메뉴",
    noMatch: "일치하는 항목이 없어요",
    items: {},
    categories: { basic: "기본 블록", structure: "구조·미디어", math: "수식·다이어그램", format: "서식·색상", other: "기타" },
    colorGroup: (count) => `글자색·배경색 (${count}종)`,
  },
  completion: {
    label: "자동완성",
    kinds: { keyword: "예약어", literal: "상수", builtin: "내장", type: "타입", word: "코드 안", diagram: "다이어그램" },
  },
  callout: {
    changeLabel: (current) => `콜아웃 종류 변경 (지금: ${current})`,
    changeTitle: "종류 변경",
    types: { note: "정보", tip: "팁", important: "중요", warning: "경고", caution: "주의" },
    titlePlaceholder: "제목 (비우면 기본 제목)",
    addTitle: "제목 넣기",
    removeTitle: "제목 빼기",
    foldNone: "접지 않음",
    foldOpen: "접을 수 있음 (펼친 채로)",
    foldClosed: "접을 수 있음 (접힌 채로)",
    toggleFold: "접기/펴기",
    picker: {
      label: "콜아웃 꾸미기",
      presets: "종류",
      color: "색",
      icon: "아이콘",
      options: "제목·접기",
      colorDefault: "기본 색",
      iconDefault: "기본 아이콘",
      colors: { blue: "파랑", green: "초록", purple: "보라", amber: "호박", red: "빨강", cyan: "청록", gray: "회색" },
      iconNames: { info: "정보", lightbulb: "전구", alert: "경고", ban: "금지", check: "완료", help: "도움말", bug: "버그", rocket: "로켓", star: "별", bookmark: "책갈피" },
      emojiPlaceholder: "이모지 입력",
      emojiLabel: "이모지로 아이콘 정하기",
      emojiInvalid: "이모지 한 개만 넣을 수 있어요",
      quickEmoji: ["🚀", "📌", "⭐", "🔥", "✅", "❓", "📝", "🎯"],
    },
  },
  codeBlock: { show: "코드 보기", hide: "코드 접기", copy: "복사", copied: "복사됨", copyFailed: "복사 실패", metaPlaceholder: "제목 · 강조 줄  예) title=\"a.ts\" {2,4}", metaLabel: "코드 블록 정보" },
  plot: {
    syntaxError: "그래프 식을 확인해 주세요",
    empty: "식을 입력하면 그래프가 표시됩니다. 예: y = sin(x)",
    dragHint: "끌어서 돌리고, 더블클릭하면 처음 시점으로",
    error: ({ code, line, name }) => {
      const where = line > 0 ? `${line}번째 줄: ` : "";
      switch (code) {
        case "empty_plot":
          return "그릴 식이 없어요. 예: y = sin(x)";
        case "empty":
          return `${where}식이 비어 있어요`;
        case "unknown_name":
          return `${where}'${name ?? ""}'을(를) 알 수 없어요 (쓸 수 있는 변수: x, y, t · 함수: sin, cos, sqrt …)`;
        case "bad_args":
          return `${where}${name ?? "함수"}의 인자 개수가 맞지 않아요`;
        case "unbalanced":
          return `${where}괄호가 맞지 않아요`;
        case "bad_range":
          return `${where}범위는 'a..b' 모양이고 a가 b보다 작아야 해요 (예: x: -2pi..2pi)`;
        case "bad_option":
          return `${where}알 수 없는 설정이에요${name ? ` (${name})` : ""}. title·x·y·z·grid·aspect를 쓸 수 있어요`;
        case "bad_line":
          return `${where}이해하지 못한 줄이에요. 예: (cos(t), sin(t)), t = 0..2pi`;
        case "mixed_dims":
          return "2D와 3D 식을 한 그림에 섞을 수 없어요 (y를 쓰는 식은 3D 곡면이에요)";
        case "too_many":
          return "줄이 너무 많아요 (2D 식 8개·3D 곡면 3개·40줄까지)";
        case "too_long":
          return `${where}식이 너무 길어요`;
        case "too_deep":
          return `${where}괄호가 너무 깊어요`;
        default:
          return `${where}식을 이해하지 못했어요`;
      }
    },
  },
  extras: {
    toc: { title: "목차", empty: "제목이 없어요", jump: "이 제목으로 이동" },
    bibliography: { title: "참고문헌", empty: "인용한 문헌이 없어요" },
    comment: { placeholder: "주석 (글에는 안 보여요)", label: "주석", edit: "주석 고치기" },
    citation: { placeholder: "@citekey (여러 개는 ; 로 구분)", invalid: "@로 시작하는 인용 키가 필요해요", open: "원본 열기", edit: "인용 고치기" },
    definition: { termPlaceholder: "용어", detailPlaceholder: "설명" },
    emojiMenu: { label: "이모지 후보", recent: "최근에 쓴 이모지", suggested: "이모지 제안" },
    items: {
      toc: { label: "목차", description: "문서의 제목들로 만든 목차" },
      definitionList: { label: "정의 목록", description: "용어와 설명 (용어 다음 줄 `: 설명`)" },
      comment: { label: "주석", description: "글에는 안 보이는 메모 (%%…%%)" },
      citation: { label: "인용", description: "참고 문헌 인용 ([@citekey])" },
      bibliography: { label: "참고문헌", description: "인용한 문헌의 목록 ([bibliography])" },
      highlight: { label: "하이라이트", description: "형광펜 (Ctrl+Shift+H, ==글==)" },
      superscript: { label: "위첨자", description: "x² 처럼 올려 쓰기 (Ctrl+., ^글^)" },
      subscript: { label: "아래첨자", description: "H₂O 처럼 내려 쓰기 (Ctrl+,)" },
      insert: { label: "삽입", description: "추가된 글 표시 (++글++)" },
      kbd: { label: "키보드 키", description: "Ctrl 처럼 키를 표시 (<kbd>)" },
      abbr: { label: "약어", description: "마우스를 올리면 뜻이 보이는 낱말" },
      "color-reset": { label: "색 지우기", description: "글자색과 배경색을 없애기" },
      "color-red": { label: "글자색 · 빨강", description: "이어서 쓰는 글(또는 선택한 글)을 빨강으로" },
      "color-orange": { label: "글자색 · 주황", description: "글자색을 주황으로" },
      "color-yellow": { label: "글자색 · 노랑", description: "글자색을 노랑으로" },
      "color-green": { label: "글자색 · 초록", description: "글자색을 초록으로" },
      "color-blue": { label: "글자색 · 파랑", description: "글자색을 파랑으로" },
      "color-purple": { label: "글자색 · 보라", description: "글자색을 보라로" },
      "color-pink": { label: "글자색 · 분홍", description: "글자색을 분홍으로" },
      "color-gray": { label: "글자색 · 회색", description: "글자색을 회색으로" },
      "bg-red": { label: "배경색 · 빨강", description: "배경색을 빨강으로" },
      "bg-orange": { label: "배경색 · 주황", description: "배경색을 주황으로" },
      "bg-yellow": { label: "배경색 · 노랑", description: "배경색을 노랑으로" },
      "bg-green": { label: "배경색 · 초록", description: "배경색을 초록으로" },
      "bg-blue": { label: "배경색 · 파랑", description: "배경색을 파랑으로" },
      "bg-purple": { label: "배경색 · 보라", description: "배경색을 보라로" },
      "bg-pink": { label: "배경색 · 분홍", description: "배경색을 분홍으로" },
      "bg-gray": { label: "배경색 · 회색", description: "배경색을 회색으로" },
    },
  },
  embed: {
    slashLabel: "임베드",
    slashDescription: "주소를 붙여 영상·게시물을 끼워 넣기",
    placeholder: "주소를 붙여 넣고 Enter (YouTube, X, Instagram, Pinterest, SoundCloud …)",
    invalid: "지원하지 않는 주소예요",
    edit: "주소 바꾸기",
    open: "원본 열기",
    frameTitle: (provider) => `${provider} 임베드`,
  },
  reference: {
    loading: "불러오는 중…",
    missing: "삭제됐거나 찾을 수 없는 항목이에요",
    unresolved: "불러오지 못했어요",
    unknownKind: (kind) => `알 수 없는 참조(${kind})`,
    openLabel: (title) => `${title} 열기`,
  },
  raw: { blockLabel: "원문 (편집기가 모르는 문법)", sourceLabel: "원문 편집", inlineTitle: "더블클릭하여 원문 편집" },
  languagePicker: {
    title: "언어 선택",
    plainText: "일반 텍스트",
    searchPlaceholder: "언어 검색 (이름이나 별칭: rust, ts, py …)",
    searchLabel: "언어 검색",
    empty: "일치하는 언어가 없어요",
    listLabel: "언어 목록",
    matches: (count) => `${count}개 일치`,
    total: (count) => `전체 ${count}개 언어`,
  },
  mermaid: {
    syntaxError: "다이어그램 문법을 확인해 주세요",
    enlargeTitle: "눌러서 크게 보기",
    enlargeLabel: "다이어그램 크게 보기",
    emptyError: "그림을 그리지 못했어요",
    empty: "코드를 입력하면 표시됩니다.",
    loading: "그림을 불러오는 중…",
    viewer: {
      fitShort: "맞춤",
      label: "다이어그램 크게 보기",
      hint: "드래그로 이동 · 휠로 확대·축소 · 더블클릭으로 맞춤/원래 크기 · Esc로 닫기",
      zoomOut: "축소",
      zoomIn: "확대",
      fit: "창에 맞춤",
      actualSize: "원래 크기",
      close: "닫기",
      diagram: "다이어그램",
    },
  },
  footnote: {
    heading: "각주",
    empty: "(내용 없음)",
    refEmptyTitle: "각주 (내용 없음)",
    editorLabel: (number) => `각주 ${number}`,
    editorPlaceholder: "각주 내용",
    editorHint: "Enter 저장 · Shift+Enter 줄바꿈 · Esc 취소",
    delete: "삭제",
  },
  image: {
    alt: "이미지",
    captionPlaceholder: "설명을 입력하세요",
    loading: "이미지를 불러오는 중…",
    failed: "이미지를 불러오지 못했어요",
    toolbarLabel: "이미지 정렬과 크기",
    align: {
      left: { label: "왼쪽", title: "왼쪽 정렬 (Ctrl+Shift+L)" },
      center: { label: "가운데", title: "가운데 정렬 (Ctrl+Shift+E)" },
      right: { label: "오른쪽", title: "오른쪽 정렬 (Ctrl+Shift+R)" },
    },
    widthFull: "칸 너비에 꽉 채움 (작은 이미지도 늘어남)",
    widthPercent: (percent) => `칸 너비의 ${percent}%`,
    originalSize: "원본 크기 (칸보다 크면 칸에 맞춤)",
    originalShort: "원본",
    resizeLeft: "왼쪽 모서리로 크기 조절",
    resizeRight: "오른쪽 모서리로 크기 조절",
    retry: "다시 시도",
    actions: { zoom: "크게 보기 (더블클릭)", editAlt: "대체 텍스트(Alt) 편집", copy: "이미지 복사", save: "이미지 저장", remove: "이미지 삭제" },
    lightbox: "이미지 크게 보기",
    closeLightbox: "닫기 (Esc)",
    altLabel: "대체 텍스트",
    altPlaceholder: "이미지를 볼 수 없을 때 읽어 줄 설명",
    altSave: "저장",
    copied: "이미지를 복사했어요",
    copyFailed: "이미지를 복사하지 못했어요",
    saveFailed: "이미지를 저장하지 못했어요",
    rejected: (fileName, reason) => `"${fileName}": ${reason}`,
    fallbackName: "이미지",
    unsupportedType: "이미지는 PNG·JPEG·GIF·WebP만 붙일 수 있어요.",
    emptyFile: "빈 파일은 붙일 수 없어요.",
    tooLarge: (megabytes) => `이미지는 ${megabytes}MB까지 붙일 수 있어요.`,
  },
  math: {
    latexCompletionLabel: "LaTeX 명령 자동완성",
    latexCompletionHint: "↑↓ 이동 · Enter/Tab 선택 · Esc 닫기",
    latexInsertedTitle: "고르면 들어가는 글자 (▮는 커서 자리)",
    blockLabel: "블록 수식",
    inlineLabel: "인라인 수식",
    blockTitle: "블록 수식 (LaTeX)",
    inlineTitle: "인라인 수식 (LaTeX)",
    preview: "미리보기",
    saveHintBlock: "Ctrl+Enter 저장 · Esc 취소",
    saveHintInline: "Enter 저장 · Shift+Enter 줄바꿈 · Esc 취소",
    completionHint: "명령 자동완성 (Ctrl+Space)",
    placeholder: "수식 입력",
    libraryError: "수식 라이브러리를 불러오지 못했어요",
    delete: "삭제",
  },
  selection: {
    toolbar: "서식",
    marks: { bold: "굵게", italic: "기울임", strike: "취소선", underline: "밑줄", code: "코드", highlight: "하이라이트", superscript: "위첨자", subscript: "아래첨자", insert: "삽입" },
    textColor: "글자색",
    backgroundColor: "배경색",
    clearColor: "색 지우기",
    colors: { red: "빨강", orange: "주황", yellow: "노랑", green: "초록", blue: "파랑", purple: "보라", pink: "분홍", gray: "회색" },
    abbr: "약어",
    abbrPlaceholder: "뜻 (예: Hyper Text Markup Language)",
    link: "링크",
    linkPlaceholder: "주소 (비우면 링크 해제)",
    apply: "적용",
    remove: "해제",
    clearFormatting: "서식 지우기",
    openLink: "링크 열기",
    linkInvalid: "올바른 주소가 아니에요 (예: https://example.com)",
  },
  fixed: { toolbar: "서식 막대", undo: "실행 취소", redo: "다시 실행", blockType: "블록 종류", insert: "삽입", insertMenu: "삽입할 블록", filterLabel: "삽입 항목 찾기", filterPlaceholder: "찾기…", noMatch: "일치하는 항목이 없어요", align: "정렬" },
  table: {
    toolbar: "표 편집",
    actions: {
      addRowBefore: { label: "↑ 행", title: "위에 행 추가" },
      addRowAfter: { label: "↓ 행", title: "아래에 행 추가" },
      addColumnBefore: { label: "← 열", title: "왼쪽에 열 추가" },
      addColumnAfter: { label: "→ 열", title: "오른쪽에 열 추가" },
      deleteRow: { label: "행 삭제", title: "이 행 삭제" },
      deleteColumn: { label: "열 삭제", title: "이 열 삭제" },
      mergeCells: { label: "셀 병합", title: "선택한 셀들을 하나로 (셀을 끌어서 여러 개 선택)" },
      splitCell: { label: "셀 분할", title: "병합한 셀을 나누기" },
      toggleHeaderRow: { label: "머리글 행", title: "맨 윗줄을 머리글로 바꾸거나 해제" },
      deleteTable: { label: "표 삭제", title: "표 전체 삭제" },
      alignColumnLeft: { label: "⇤", title: "이 열을 왼쪽 정렬" },
      alignColumnCenter: { label: "↔", title: "이 열을 가운데 정렬" },
      alignColumnRight: { label: "⇥", title: "이 열을 오른쪽 정렬" },
      caption: { label: "표 설명", title: "표 아래에 설명 달기" },
    },
    captionPlaceholder: "표 설명 추가…",
    groups: { rows: "행", columns: "열", cells: "셀", align: "열 정렬", table: "표" },
    confirmDelete: "정말 삭제?",
  },
  blockHandle: {
    label: "끌어서 블록 옮기기 · 누르면 블록 메뉴 (Alt+Shift+↑/↓로도 이동)",
    add: "아래에 블록 추가",
    menu: { label: "블록 메뉴", duplicate: "복제", turnInto: "블록 종류 바꾸기", moveUp: "위로 이동", moveDown: "아래로 이동", delete: "삭제", back: "뒤로" },
  },
  toggle: { expandLabel: "토글 펼치기", collapseLabel: "토글 접기", expandTitle: "펼치기", collapseTitle: "접기" },
};
