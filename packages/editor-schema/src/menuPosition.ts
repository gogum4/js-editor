export interface AnchorRect {
  left: number;
  top: number;
  bottom: number;
}

export interface Size {
  width: number;
  height: number;
}

export interface MenuPosition {
  left: number;
  top: number;
  placement: "below" | "above";
}

const EDGE = 8;

/**
 * 커서(앵커) 근처에 띄우는 메뉴의 위치를 정한다. 기본은 커서 아래이고,
 * 아래에 다 안 들어가는데 위에는 들어가면 위에 띄운다. 어느 쪽도 안 들어가면 아래에 두되 화면 안으로 끌어올린다.
 */
export function computeMenuPosition(
  anchor: AnchorRect,
  menu: Size,
  viewport: Size,
  gap = 6,
): MenuPosition {
  const maxLeft = Math.max(EDGE, viewport.width - menu.width - EDGE);
  const left = Math.min(Math.max(anchor.left, EDGE), maxLeft);

  const below = anchor.bottom + gap;
  const above = anchor.top - gap - menu.height;
  const fitsBelow = below + menu.height <= viewport.height - EDGE;
  const fitsAbove = above >= EDGE;

  if (fitsBelow || !fitsAbove) {
    const maxTop = Math.max(EDGE, viewport.height - menu.height - EDGE);
    return { left, top: Math.min(Math.max(below, EDGE), maxTop), placement: "below" };
  }
  return { left, top: above, placement: "above" };
}

/** 가로 가운데 기준으로 띄우는 막대(선택한 글 위의 서식 막대 등)의 앵커: 가운데 x와 위·아래 y. */
export interface CenteredAnchor {
  center: number;
  top: number;
  bottom: number;
}

/**
 * 앵커 **위**에 띄우는 막대의 위치를 정한다. 가로는 앵커 가운데에 맞추고 화면 안으로 끌어오며,
 * 세로는 위에 들어가면 위, 아니면 아래에 두고 화면 안으로 끌어올린다.
 * `size`는 그려진 뒤의 실제 크기다(고정 값으로 어림하면 내용이 달라질 때 화면 밖으로 잘린다).
 * 막대 아래로 패널이 펼쳐져 키가 커지는 경우에는 `anchorHeight`(접힌 상태의 키)로 위/아래를 정해서, 패널을 열고 닫아도 막대가 위아래로 튀지 않게 한다.
 * 펼쳐진 전체(`size.height`)가 화면 아래로 잘리면 그만큼만 끌어올린다.
 */
export function computeFloatingPosition(
  anchor: CenteredAnchor,
  size: Size,
  viewport: Size,
  options: { gap?: number; anchorHeight?: number } = {},
): MenuPosition {
  const gap = options.gap ?? 8;
  const baseHeight = Math.min(options.anchorHeight ?? size.height, size.height);
  const maxLeft = Math.max(EDGE, viewport.width - size.width - EDGE);
  const left = Math.min(Math.max(anchor.center - size.width / 2, EDGE), maxLeft);

  const above = anchor.top - gap - baseHeight;
  const maxTop = Math.max(EDGE, viewport.height - size.height - EDGE);
  if (above >= EDGE) return { left, top: Math.min(above, maxTop), placement: "above" };
  return { left, top: Math.min(Math.max(anchor.bottom + gap, EDGE), maxTop), placement: "below" };
}
