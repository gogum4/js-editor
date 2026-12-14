import type { ReactNode, SVGProps } from "react";

/**
 * 내장 아이콘셋: 외부 의존 없는 24×24 윤곽선(stroke) SVG를 16px로 그린다(`stroke-linecap`·`stroke-linejoin` 둥글게, 색은 `currentColor`).
 * 툴바·메뉴·콜아웃이 유니코드 문자·이모지 대신 이 아이콘을 쓴다. 새 아이콘은 `PATHS`에 이름과 `<path>` 조각만 더한다.
 */
const PATHS = {
  // 편집
  undo: <path d="M9 14 4 9l5-5M4 9h10.5a5.5 5.5 0 0 1 0 11H11" />,
  redo: <path d="m15 14 5-5-5-5M20 9H9.5a5.5 5.5 0 0 0 0 11H13" />,
  // 글자 서식
  bold: <path d="M7 5h6a3.5 3.5 0 0 1 0 7H7zM7 12h7a3.5 3.5 0 0 1 0 7H7z" />,
  italic: <path d="M19 4h-9M14 20H5M15 4 9 20" />,
  strike: <path d="M16 4H9.5a3.5 3.5 0 0 0-.9 6.9M4 12h16M8 20h6.5a3.5 3.5 0 0 0 1.9-6.4" />,
  underline: <path d="M6 4v7a6 6 0 0 0 12 0V4M4 21h16" />,
  code: <path d="m8 7-5 5 5 5M16 7l5 5-5 5" />,
  highlight: <path d="m9 11-6 6v3h9l3-3M22 12l-4.6 4.6a2 2 0 0 1-2.8 0l-5.2-5.2a2 2 0 0 1 0-2.8L14 4" />,
  superscript: <path d="m4 19 8-8M12 19 4 11M20 11h-4c0-1.5 3.5-2 3.5-4.2a1.8 1.8 0 0 0-3.2-1" />,
  subscript: <path d="m4 5 8 8M12 5l-8 8M20 21h-4c0-1.5 3.5-2 3.5-4.2a1.8 1.8 0 0 0-3.2-1" />,
  insert: <path d="M12 5v10M7 10h10M5 20h14" />,
  textColor: <path d="M5 20h14M8.5 15 12 5l3.5 10M9.7 12h4.6" />,
  clearFormat: <path d="M4 7V5h13v2M10.5 5 8 19M7 19h6M15 13l5 5M20 13l-5 5" />,
  // 블록
  paragraph: <path d="M13 4v16M17 4v16M13 4H9.5a4.5 4.5 0 0 0 0 9H13" />,
  heading1: <path d="M4 5v14M12 5v14M4 12h8M17 9l3-2v12" />,
  heading2: <path d="M4 5v14M12 5v14M4 12h8M16 10a2.2 2.2 0 0 1 4 1.3c0 2-4 3.2-4 6.7h4.2" />,
  heading3: <path d="M4 5v14M12 5v14M4 12h8M16 8h4l-2.5 3.5a2.4 2.4 0 1 1-1.8 4.1" />,
  heading: <path d="M4 5v14M12 5v14M4 12h8M17 10v9M17 6.5v.5" />,
  bulletList: <path d="M9 6h11M9 12h11M9 18h11M4.5 6h.01M4.5 12h.01M4.5 18h.01" />,
  orderedList: <path d="M10 6h10M10 12h10M10 18h10M4 5l1.5-1v5M4 14.5a1.5 1.5 0 0 1 3 0c0 1-3 2-3 3.5h3" />,
  taskList: <path d="m3.5 6 1.5 1.5L8 4.5M3.5 17.5 5 19l3-3M11 6h10M11 18h10M4 12.5h4M11 12h10" />,
  quote: <path d="M5 17.5V13a4 4 0 0 1 4-4M13 17.5V13a4 4 0 0 1 4-4M5 17.5h4V13H5zM13 17.5h4V13h-4z" />,
  codeBlock: <path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM9 10l-2.5 2L9 14M15 10l2.5 2L15 14" />,
  table: <path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM4 10h16M4 15h16M10 4v16" />,
  toggle: <path d="m9 6 6 6-6 6" />,
  horizontalRule: <path d="M4 12h16M8 7l4-3 4 3M8 17l4 3 4-3" />,
  image: <path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM8.5 10a1.5 1.5 0 1 0 0-3 1.5 1.5 0 0 0 0 3zM20 15l-4.5-4.5L6 20" />,
  embed: <path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM10 9l5 3-5 3z" />,
  math: <path d="M18 7V5H6l6 7-6 7h12v-2" />,
  footnote: <path d="M4 20h9M4 6h12M4 11h8M17 12v6M15 16l2 2 2-2" />,
  callout: <path d="M4 6a2 2 0 0 1 2-2h12a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-6l-4 4v-4H6a2 2 0 0 1-2-2zM12 8.5v3M12 14h.01" />,
  toc: <path d="M4 6h16M8 11h12M8 16h12M4 11h.01M4 16h.01" />,
  definition: <path d="M4 6h7M4 12h16M7 17h13M4 17h.01" />,
  comment: <path d="M21 12a8 8 0 0 1-11.7 7L4 20l1-4.6A8 8 0 1 1 21 12z" />,
  citation: <path d="M4 5a2 2 0 0 1 2-2h12v16H6a2 2 0 0 0-2 2zM8 7h6M8 11h6" />,
  kbd: <path d="M3 8a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM7 10h.01M11 10h.01M15 10h.01M8 14h8" />,
  bibliography: <path d="M5 4h4v16H5zM11 4h4v16h-4zM17.5 5.5l3.5 1-3.5 13-3.5-1z" />,
  color: <path d="M12 3a9 9 0 1 0 0 18c1.1 0 1.8-.8 1.8-1.7 0-.5-.2-.9-.5-1.2-.3-.3-.5-.7-.5-1.2 0-.9.8-1.7 1.7-1.7H17a4 4 0 0 0 4-4C21 6.7 16.9 3 12 3zM7.5 12h.01M9.5 7.5h.01M14.5 7.5h.01" />,
  emoji: <path d="M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM8.5 14a4.5 4.5 0 0 0 7 0M9 9.5h.01M15 9.5h.01" />,
  // 정렬
  alignLeft: <path d="M4 6h16M4 10h10M4 14h16M4 18h10" />,
  alignCenter: <path d="M4 6h16M7 10h10M4 14h16M7 18h10" />,
  alignRight: <path d="M4 6h16M10 10h10M4 14h16M10 18h10" />,
  alignJustify: <path d="M4 6h16M4 10h16M4 14h16M4 18h16" />,
  // 링크·동작
  link: <path d="M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-6.4-6.4l-1 1M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" />,
  linkOff: <path d="m4 4 16 16M10 14a4.5 4.5 0 0 0 6.4 0l3-3a4.5 4.5 0 0 0-1.5-7.4M14 10a4.5 4.5 0 0 0-6.4 0l-3 3a4.5 4.5 0 0 0 6.4 6.4l1-1" />,
  external: <path d="M14 4h6v6M20 4l-9 9M18 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4" />,
  plus: <path d="M12 5v14M5 12h14" />,
  check: <path d="m5 12.5 4.5 4.5L19 7.5" />,
  close: <path d="m6 6 12 12M18 6 6 18" />,
  trash: <path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3" />,
  chevronDown: <path d="m6 9 6 6 6-6" />,
  chevronRight: <path d="m9 6 6 6-6 6" />,
  chevronLeft: <path d="m15 6-6 6 6 6" />,
  arrowUp: <path d="M12 19V5M5 12l7-7 7 7" />,
  arrowDown: <path d="M12 5v14M19 12l-7 7-7-7" />,
  duplicate: <path d="M9 9h10v10H9zM5 15V5h10" />,
  copy: <path d="M10 8h9a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1h-9a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1zM5 16a1 1 0 0 1-1-1V5a1 1 0 0 1 1-1h9a1 1 0 0 1 1 1" />,
  zoom: <path d="M11 4a7 7 0 1 0 0 14 7 7 0 0 0 0-14zM21 21l-4.3-4.3M11 8v6M8 11h6" />,
  download: <path d="M12 4v11M7 11l5 5 5-5M5 20h14" />,
  refresh: <path d="M20 11a8 8 0 1 0-2.3 5.7M20 5v6h-6" />,
  imageOff: <path d="M3 3l18 18M10.5 5H18a3 3 0 0 1 3 3v7.5M19 19H6a3 3 0 0 1-3-3V8a3 3 0 0 1 1.5-2.6M8 14l3-3 2 2" />,
  search: <path d="M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM20 20l-4-4" />,
  more: <path d="M5 12h.01M12 12h.01M19 12h.01" />,
  // 표
  rowAddBefore: <path d="M4 19v-7h16v7a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM9 6.5h6M12 3.5v6" />,
  rowAddAfter: <path d="M4 5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v7H4zM9 17.5h6M12 14.5v6" />,
  colAddBefore: <path d="M12 4h7a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1h-7zM6.5 9v6M3.5 12h6" />,
  colAddAfter: <path d="M12 4H5a1 1 0 0 0-1 1v14a1 1 0 0 0 1 1h7zM17.5 9v6M14.5 12h6" />,
  rowDelete: <path d="M4 5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 9h16M4 15h16M9.5 12h5" />,
  colDelete: <path d="M4 5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM9 4v16M15 4v16M12 10v4" />,
  mergeCells: <path d="M4 5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 12h5M20 12h-5M10 9l-3 3 3 3M14 9l3 3-3 3" />,
  splitCell: <path d="M4 5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM12 4v16M8 9l-3 3 3 3M16 9l3 3-3 3" />,
  headerRow: <path d="M4 5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM4 10h16M4 7h16" />,
  caption: <path d="M4 5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v9H4zM7 18h10M9 21h6" />,
  tableDelete: <path d="M4 5a1 1 0 0 1 1-1h14a1 1 0 0 1 1 1v14a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1zM9 9l6 6M15 9l-6 6" />,
  // 코드 블록 막대
  wrap: <path d="M4 6h16M4 12h12.5a3 3 0 0 1 0 6H13M15.5 15.5 13 18l2.5 2.5M4 18h5" />,
  tabGuide: <path d="M5 4v16M9 12h11M16 8l4 4-4 4" />,
  // 블록 핸들(Phase 3 이후에 쓴다)
  drag: <path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" />,
  // 악보 재생
  play: <path d="M7 5.5v13l11-6.5z" />,
  pause: <path d="M7 5h3.5v14H7zM13.5 5H17v14h-3.5z" />,
  stop: <path d="M6.5 6.5h11v11h-11z" />,
  repeat: <path d="M17 3l4 4-4 4M3 11V9a4 4 0 0 1 4-4h14M7 21l-4-4 4-4M21 13v2a4 4 0 0 1-4 4H3" />,
  piano: <path d="M3 6a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2zM9 12v8M15 12v8M7.5 4v8h3V4M13.5 4v8h3V4" />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof PATHS;

export interface IconProps extends Omit<SVGProps<SVGSVGElement>, "name" | "children"> {
  name: IconName;
  /** 한 변의 길이(px). 기본 16. */
  size?: number;
}

/** 장식용이라 기본은 스크린 리더에서 숨긴다(`aria-hidden`). 이름이 필요하면 단추에 `aria-label`을 단다. */
export function Icon({ name, size = 16, className, ...rest }: IconProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 24 24"
      width={size}
      height={size}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      className={className ? `md-icon ${className}` : "md-icon"}
      {...rest}
    >
      {PATHS[name]}
    </svg>
  );
}

/** 아이콘 이름 목록(시험·소비자의 선택 UI용). */
export const ICON_NAMES = Object.keys(PATHS) as IconName[];
