/**
 * 한 줄 입력칸의 `size`(글자 칸 수)를 글자의 **보이는 폭**으로 계산한다(순수 로직).
 * `value.length`로 재면 한글·한자·전각 기호가 영문 두 칸 폭인데 한 칸으로 세어져서 끝이 잘린다.
 */

/** 칸 폭이 두 배로 그려지는 글자(한글 자모·음절, CJK, 전각 형태, 일부 기호·이모지)인가. */
function isWide(code: number): boolean {
  return (
    (code >= 0x1100 && code <= 0x115f) || // 한글 자모
    (code >= 0x2e80 && code <= 0xa4cf) || // CJK 부수·기호·가나·한자·이 문자
    (code >= 0xac00 && code <= 0xd7a3) || // 한글 음절
    (code >= 0xf900 && code <= 0xfaff) || // CJK 호환 한자
    (code >= 0xfe30 && code <= 0xfe6f) || // CJK 호환 형태
    (code >= 0xff00 && code <= 0xff60) || // 전각 형태
    (code >= 0xffe0 && code <= 0xffe6) || // 전각 기호
    (code >= 0x1f300 && code <= 0x1faff) || // 이모지
    (code >= 0x20000 && code <= 0x3fffd) // CJK 확장
  );
}

/** 글자가 차지하는 칸 수(전각은 2칸, 나머지는 1칸). */
export function displayCells(text: string): number {
  let cells = 0;
  for (const char of text) cells += isWide(char.codePointAt(0) ?? 0) ? 2 : 1;
  return cells;
}

/** 입력칸의 `size`. `min` 이상, 글자 폭에 `slack`칸의 여유를 더한다(커서·조합 중 글자가 가려지지 않게). */
export function inputSizeFor(text: string, min: number, slack = 2): number {
  return Math.max(min, displayCells(text) + slack);
}
