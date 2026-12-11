/** 코드 블록에서 최근 고른 언어(최대 5개). 브라우저 저장소에 남겨 다음에 열 때 맨 위 칩으로 보인다. 저장소를 못 쓰면 이번 탭 안에서만 기억한다. */
const KEY = "md-editor:recent-languages";
const MAX_RECENT = 5;

let memory: string[] = [];

function load(): string[] {
  try {
    const raw = window.localStorage.getItem(KEY);
    const parsed: unknown = raw ? JSON.parse(raw) : [];
    if (Array.isArray(parsed)) return parsed.filter((name): name is string => typeof name === "string").slice(0, MAX_RECENT);
  } catch {
    // 저장소가 막혔거나 값이 깨졌다 — 메모리 값으로 대신한다.
  }
  return memory;
}

export function recentLanguages(): string[] {
  return load();
}

/** `name`을 맨 앞으로 올려 기억한다(이미 있으면 위치만 옮긴다). */
export function rememberLanguage(name: string): string[] {
  const next = [name, ...load().filter((item) => item !== name)].slice(0, MAX_RECENT);
  memory = next;
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    // 못 쓰면 메모리에만 둔다.
  }
  return next;
}
