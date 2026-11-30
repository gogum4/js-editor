/**
 * 테마가 바뀌었을지 모르는 때를 알린다: `<html>`·`<body>`의 속성(`data-md-theme`·`.dark`·인라인 변수), `<head>`의 스타일 추가·변경,
 * OS의 밝음/어두움 전환. 듣는 쪽(SVG 이미지)은 알림을 받으면 CSS 변수를 다시 읽고, 값이 같으면 아무것도 하지 않는다.
 * 관찰자는 문서마다 하나만 두고 듣는 쪽이 없으면 거둔다.
 */
const listeners = new Set<() => void>();
let stop: (() => void) | null = null;
let scheduled = false;

function notify() {
  // 한 번의 테마 전환은 속성·스타일을 여러 번 바꾼다 — 다음 프레임에 한 번만 알린다.
  if (scheduled) return;
  scheduled = true;
  const run = () => {
    scheduled = false;
    for (const listener of Array.from(listeners)) listener();
  };
  if (typeof requestAnimationFrame === "function") requestAnimationFrame(run);
  else setTimeout(run, 0);
}

function start(): () => void {
  if (typeof document === "undefined" || typeof MutationObserver === "undefined") return () => {};
  const observer = new MutationObserver(notify);
  observer.observe(document.documentElement, { attributes: true });
  if (document.body) observer.observe(document.body, { attributes: true });
  if (document.head) observer.observe(document.head, { childList: true, subtree: true, characterData: true });
  const media = typeof matchMedia === "function" ? matchMedia("(prefers-color-scheme: dark)") : null;
  media?.addEventListener("change", notify);
  return () => {
    observer.disconnect();
    media?.removeEventListener("change", notify);
  };
}

/** 테마가 바뀌었을지 모를 때 `listener`를 부른다. 해제 함수를 돌려준다. */
export function onThemeChange(listener: () => void): () => void {
  listeners.add(listener);
  stop ??= start();
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      stop?.();
      stop = null;
    }
  };
}
