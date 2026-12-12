import { type RefObject, useEffect, useState } from "react";

import { onThemeChange } from "./themeWatch";

/** `element`가 어두운 테마 안에 있는가(`data-md-theme="dark"`나 `.dark`를 단 조상 아래). */
export function isDarkThemeAt(element: Element | null): boolean {
  return element?.closest('[data-md-theme="dark"], .dark') != null;
}

/** 이 요소가 어두운 테마 안에 있는지 따라간다. 테마가 바뀌면 다시 읽는다. */
export function useDarkTheme(ref: RefObject<Element | null>): boolean {
  const [dark, setDark] = useState(false);
  useEffect(() => {
    const read = () => setDark(isDarkThemeAt(ref.current));
    read();
    return onThemeChange(read);
  }, [ref]);
  return dark;
}
