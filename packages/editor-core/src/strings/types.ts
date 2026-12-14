import type { CalloutType } from "@gogum4/editor-schema/callout";
import type { WordKind } from "../completion/words";
import type { SlashCategory } from "../lib/slashItems";
import type { CalloutColor, CalloutSvgIcon } from "@gogum4/editor-schema/callout";

/**
 * 에디터 화면의 글(메뉴·툴팁·안내). 기본은 한국어(`koStrings`)이고 영어(`enStrings`)도 있다.
 * 다른 언어는 `EditorStrings`를 채워 `createCoreExtensions({ strings })`와 `EditorPortsProvider`에 준다.
 * 개발자용 콘솔 경고(`console.warn`)와 위키 계층(페이지 링크·페이지 블록)의 글은 여기에 없다.
 */
export interface EditorStrings {
  placeholder: { heading: string; empty: string };
  slash: {
    menuLabel: string;
    noMatch: string;
    /** 항목 id → 이름·설명. 없는 항목은 기본(한국어) 글을 쓴다. */
    items: Readonly<Record<string, { label: string; description: string }>>;
    /** 분류 제목(빈 검색어의 메뉴와 삽입 목록의 구역 머리글). */
    categories: Readonly<Record<SlashCategory, string>>;
    /** 접힌 색상 그룹 줄의 글(글자색·배경색 항목의 수). */
    colorGroup: (count: number) => string;
  };
  completion: { label: string; kinds: Readonly<Record<WordKind, string>> };
  callout: {
    changeLabel: (current: string) => string;
    changeTitle: string;
    types: Readonly<Record<CalloutType, string>>;
    /** 제목 입력칸의 안내 글. */
    titlePlaceholder: string;
    /** 메뉴 항목: 제목 넣기/빼기, 접기 설정(없음·펼친 채로·접힌 채로). */
    addTitle: string;
    removeTitle: string;
    foldNone: string;
    foldOpen: string;
    foldClosed: string;
    /** 접는 단추의 이름. */
    toggleFold: string;
    /** 아이콘 배지를 누르면 뜨는 꾸미기 패널. */
    picker: {
      label: string;
      /** 구역 제목. */
      presets: string;
      color: string;
      icon: string;
      options: string;
      /** 색·아이콘을 종류의 기본으로 되돌리는 단추. */
      colorDefault: string;
      iconDefault: string;
      colors: Readonly<Record<CalloutColor, string>>;
      iconNames: Readonly<Record<CalloutSvgIcon, string>>;
      /** 이모지 직접 입력 칸. */
      emojiPlaceholder: string;
      emojiLabel: string;
      emojiInvalid: string;
      /** 자주 쓰는 이모지(눌러서 바로 쓴다). */
      quickEmoji: readonly string[];
    };
  };
  codeBlock: {
    show: string;
    hide: string;
    copy: string;
    copied: string;
    copyFailed: string;
    metaPlaceholder: string;
    metaLabel: string;
    /** 막대의 보기 전환 단추(눌린 상태가 켜짐). */
    lineNumbers: string;
    wrap: string;
    tabGuide: string;
    /** 줄바꿈을 켜면 줄 번호·강조 줄은 숨긴다는 안내(단추 설명). */
    wrapNote: string;
    /** 막대의 제목(파일명) 배지 앞에 붙는 접근성 글. */
    titleLabel: string;
    /** "강조 n줄" 배지. */
    highlighted: (count: number) => string;
  };
  /** 할 일 항목의 상태 빠른 선택. */
  taskStatus: {
    button: string;
    menuLabel: string;
    none: string;
    progress: string;
    deferred: string;
    question: string;
    important: string;
    cancelled: string;
  };
  /** 에디터가 모르는 문법을 원문 그대로 담는 상자(`raw`·`rawInline` 노드, 기본 꺼짐). */
  raw: { blockLabel: string; sourceLabel: string; inlineTitle: string; copy: string; copied: string; collapse: string; expand: string; remove: string };
  languagePicker: {
    title: string;
    plainText: string;
    /** 최근 고른 언어 칩 묶음의 이름. */
    recent: string;
    searchPlaceholder: string;
    searchLabel: string;
    empty: string;
    listLabel: string;
    matches: (count: number) => string;
    total: (count: number) => string;
  };
  mermaid: {
    syntaxError: string;
    enlargeTitle: string;
    enlargeLabel: string;
    emptyError: string;
    empty: string;
    loading: string;
    viewer: {
      fitShort: string;
      label: string;
      hint: string;
      zoomOut: string;
      zoomIn: string;
      fit: string;
      actualSize: string;
      close: string;
      diagram: string;
      /** 배경 전환(어두움·밝음·투명)과 내보내기. */
      bgLabel: string;
      bgDark: string;
      bgLight: string;
      bgTransparent: string;
      saveSvg: string;
      savePng: string;
      saveFailed: string;
    };
    /** 그림 위에 마우스를 올리면 뜨는 동작 알약. */
    preview: { actions: string; enlarge: string; copySvg: string; copied: string; copyFailed: string; hideCode: string; showCode: string };
  };
  /** 수식 그래프(` ```plot ` 코드 블록)의 화면 글. `error`는 식·줄 오류를 사람이 읽는 문장으로. */
  plot: {
    syntaxError: string;
    empty: string;
    dragHint: string;
    /** 3D 그래프의 안내 배지와 동작 알약. */
    rotateBadge: string;
    actions: string;
    resetView: string;
    enlarge: string;
    copySvg: string;
    copied: string;
    copyFailed: string;
    error: (error: { code: string; line: number; name?: string }) => string;
  };
  /** ABC 악보(` ```abc ` 코드 블록)의 화면 글과 재생 컨트롤. */
  abc: {
    syntaxError: string;
    empty: string;
    loading: string;
    noAudio: string;
    audioUnsupported: string;
    play: string;
    pause: string;
    stop: string;
    loop: string;
    rate: string;
    progress: string;
    clickHint: string;
    actions: string;
    enlarge: string;
    copySvg: string;
    copied: string;
    copyFailed: string;
    hideCode: string;
    showCode: string;
    /** 가상 피아노 건반 입력기. */
    keyboard: {
      toggle: string;
      label: string;
      single: string;
      chord: string;
      insertChord: string;
      previewChord: string;
      clearChord: string;
      rest: string;
      bar: string;
      undo: string;
      octaveDown: string;
      octaveUp: string;
      accidental: string;
      length: string;
    };
  };
  /** 추가 문법(`createCoreExtensions({ extras })`)의 화면 글. `items`는 슬래시 메뉴 항목의 이름·설명이다. */
  extras: {
    toc: { title: string; empty: string; jump: string; collapse: string; expand: string };
    bibliography: { title: string; empty: string; copy: string; copied: string; back: string };
    comment: { placeholder: string; label: string; edit: string };
    citation: { placeholder: string; invalid: string; open: string; edit: string };
    definition: { termPlaceholder: string; detailPlaceholder: string };
    /** 이모지 자동완성 메뉴(`:`). `recent`는 `:`만 쳤을 때 위에 붙는 제목이다. */
    emojiMenu: { label: string; recent: string; suggested: string };
    items: Readonly<Record<string, { label: string; description: string }>>;
  };
  /** 임베드 노드(주소로 끼워 넣는 영상·게시물, `createCoreExtensions({ embed: true })`). */
  embed: { slashLabel: string; slashDescription: string; placeholder: string; invalid: string; edit: string; open: string; frameTitle: (provider: string) => string; apply: string; cancel: string; supported: string; widthLabel: string; loading: string };
  /** 참조 노드(다른 개체를 가리키는 카드). */
  reference: { loading: string; missing: string; unresolved: string; unknownKind: (kind: string) => string; openLabel: (title: string) => string; retry: string; remove: string };
  footnote: {
    heading: string;
    empty: string;
    refEmptyTitle: string;
    editorLabel: (number: number) => string;
    editorPlaceholder: string;
    editorHint: string;
    delete: string;
    cancel: string;
    save: string;
    close: string;
    /** 목록 항목의 "본문으로 돌아가기" 단추. */
    backToText: string;
    backToTextTitle: string;
    /** 호버 미리보기 아래의 안내. */
    previewHint: string;
  };
  image: {
    alt: string;
    captionPlaceholder: string;
    loading: string;
    failed: string;
    toolbarLabel: string;
    align: { left: { label: string; title: string }; center: { label: string; title: string }; right: { label: string; title: string } };
    widthFull: string;
    widthPercent: (percent: number) => string;
    originalSize: string;
    originalShort: string;
    resizeLeft: string;
    resizeRight: string;
    /** 오류 안내의 "다시 시도" 단추. */
    retry: string;
    /** 막대의 동작 단추 이름. */
    actions: { zoom: string; editAlt: string; copy: string; save: string; remove: string };
    /** 확대 보기 창의 이름과 닫기 단추. */
    lightbox: string;
    closeLightbox: string;
    /** 대체 텍스트(Alt) 입력 창. */
    altLabel: string;
    altPlaceholder: string;
    altSave: string;
    copied: string;
    copyFailed: string;
    saveFailed: string;
    rejected: (fileName: string, reason: string) => string;
    /** 파일 이름이 없을 때 안내에 쓰는 말. */
    fallbackName: string;
    unsupportedType: string;
    emptyFile: string;
    tooLarge: (megabytes: number) => string;
  };
  math: {
    latexCompletionLabel: string;
    latexCompletionHint: string;
    latexInsertedTitle: string;
    blockLabel: string;
    inlineLabel: string;
    blockTitle: string;
    inlineTitle: string;
    preview: string;
    saveHintBlock: string;
    saveHintInline: string;
    completionHint: string;
    placeholder: string;
    libraryError: string;
    delete: string;
    cancel: string;
    save: string;
    close: string;
    /** 인라인 ↔ 블록 전환 단추. */
    kindLabel: string;
    toInline: string;
    toBlock: string;
    /** 자주 쓰는 식 조각 묶음의 이름과 조각 이름. */
    snippetsLabel: string;
    snippets: Readonly<Record<"frac" | "sqrt" | "sum" | "integral" | "matrix", string>>;
    /** 인라인 수식의 오류를 본문에서 보여 줄 때 앞에 붙는 글. */
    errorPrefix: string;
  };
  table: {
    toolbar: string;
    actions: Readonly<Record<"addRowBefore" | "addRowAfter" | "addColumnBefore" | "addColumnAfter" | "deleteRow" | "deleteColumn" | "mergeCells" | "splitCell" | "toggleHeaderRow" | "deleteTable" | "alignColumnLeft" | "alignColumnCenter" | "alignColumnRight" | "caption", { label: string; title: string }>>;
    /** 표 아래 설명(캡션) 입력 칸의 안내 글. */
    captionPlaceholder: string;
    /** 표 설명을 지우는 `×` 단추의 이름. */
    captionRemove: string;
    /** 막대의 묶음 이름(스크린 리더용). */
    groups: Readonly<Record<"rows" | "columns" | "cells" | "align" | "table", string>>;
    /** 표 삭제를 한 번 더 확인하는 단추의 글. */
    confirmDelete: string;
    /** 표 가장자리에 마우스를 올리면 뜨는 `+ 행`·`+ 열` 단추. */
    edge: { addRow: string; addColumn: string };
  };
  /** 블록 왼쪽에 뜨는 끌기 핸들. */
  blockHandle: {
    /** `⋮⋮`(끌기·누르면 동작 메뉴)의 이름. */
    label: string;
    /** `+`(아래에 새 블록)의 이름. */
    add: string;
    /** 동작 메뉴. */
    menu: {
      label: string;
      duplicate: string;
      turnInto: string;
      moveUp: string;
      moveDown: string;
      delete: string;
      back: string;
    };
  };
  /** 글을 선택하면 뜨는 서식 막대(`SelectionToolbar`). */
  selection: {
    toolbar: string;
    /** 서식 단추 이름. 스키마에 없는 서식의 단추는 보이지 않는다. */
    marks: Readonly<Record<"bold" | "italic" | "strike" | "underline" | "code" | "highlight" | "superscript" | "subscript" | "insert", string>>;
    textColor: string;
    backgroundColor: string;
    clearColor: string;
    colors: Readonly<Record<string, string>>;
    abbr: string;
    abbrPlaceholder: string;
    link: string;
    linkPlaceholder: string;
    apply: string;
    remove: string;
    /** 선택한 글의 서식(굵게·색·링크 …)을 모두 지우는 단추. */
    clearFormatting: string;
    /** 링크 주소를 새 탭에서 여는 단추. */
    openLink: string;
    /** 링크 주소가 쓸 수 없는 모양일 때의 안내. */
    linkInvalid: string;
    /** 지금 링크 주소를 클립보드에 복사하는 단추와 그 결과. */
    copyLink: string;
    linkCopied: string;
    linkCopyFailed: string;
  };
  /** 에디터 위에 늘 보이는 서식 막대(`FixedToolbar`). 단추 이름은 `selection.marks`·`slash.items`의 글을 다시 쓴다. */
  fixed: { toolbar: string; undo: string; redo: string; blockType: string; insert: string; insertMenu: string; filterLabel: string; filterPlaceholder: string; noMatch: string; align: string };
  toggle: { expandLabel: string; collapseLabel: string; expandTitle: string; collapseTitle: string; hiddenCount: (count: number) => string };
}
