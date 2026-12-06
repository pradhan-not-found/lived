import type { Mode } from './time';

/**
 * Where the live wallpaper puts its dots and caption, for a surface of any size.
 * Mirrors WallpaperLayout in modules/lived-wallpaper/.../Dots.kt: change both together.
 *
 * Sizes are in units of 1/360 of the short side, so the in-app preview is an exact
 * miniature of the real wallpaper. The top and bottom are kept clear for the Lock
 * Screen clock and shortcuts; Home and Lock Screens use the same composition.
 */
export const TOP_CLEAR = 0.3;
export const BOTTOM_CLEAR = 0.15;
const SIDE_MARGIN = 0.14;
const CAPTION_GAP = 22;
const CAPTION_SIZE = 13.5;

const maxPitch = (mode: Mode) => (mode === 'day' ? 46 : mode === 'month' ? 40 : 30);

function columns(mode: Mode, total: number): number[] {
  if (mode === 'day') return [6];
  if (mode === 'month') return [7];
  if (mode === 'life') return [12, 24, 36, 48];
  const out: number[] = [];
  for (let c = 10; c <= Math.min(total, 40); c++) out.push(c);
  return out;
}

export type WallpaperLayout = {
  cols: number;
  pitch: number;
  radius: number;
  originX: number;
  originY: number;
  gridHeight: number;
  /** caption baseline */
  captionY: number;
  textSize: number;
  unit: number;
};

export function wallpaperLayout(mode: Mode, total: number, w: number, h: number, snap = true): WallpaperLayout {
  const unit = Math.min(w, h) / 360;
  const textSize = CAPTION_SIZE * unit;
  const captionBlock = CAPTION_GAP * unit + textSize;
  const top = h * TOP_CLEAR;
  const bottom = h * (1 - BOTTOM_CLEAR);
  const boxW = w * (1 - SIDE_MARGIN * 2);
  const boxH = Math.max(1, bottom - top - captionBlock);

  let cols = 1;
  let pitch = 0;
  for (const c of columns(mode, total)) {
    const r = Math.ceil(total / c);
    const p = Math.min(boxW / c, boxH / r, maxPitch(mode) * unit);
    if (p > pitch + 0.01) {
      cols = c;
      pitch = p;
    }
  }
  // Native snaps to whole pixels; the preview passes snap=false, as it draws in points.
  if (snap && pitch >= 4) pitch = Math.floor(pitch);
  const rows = Math.ceil(total / cols);
  const gridHeight = rows * pitch;
  const blockH = gridHeight + captionBlock;
  const round = snap ? Math.round : (n: number) => n;
  const originX = round((w - cols * pitch) / 2);
  const originY = round(top + (bottom - top - blockH) / 2);
  const radius = pitch * (total <= 31 ? 0.34 : 0.31);
  return { cols, pitch, radius, originX, originY, gridHeight, captionY: originY + gridHeight + CAPTION_GAP * unit + textSize * 0.75, textSize, unit };
}
