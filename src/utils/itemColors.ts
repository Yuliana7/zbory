import type { Palette } from './palettes';

export interface ItemColors {
  /** the outline and the lines inside */
  line: string;
  /** what the money fills the drawing with */
  fill: string;
  /** the part not paid for yet */
  empty: string;
  /** lines drawn over the fill: dark on a light fill, light on a dark one */
  ink: string;
  /** glass, crosses and hatches */
  mark: string;
}

const firstHex = (css: string) => css.match(/#[0-9a-f]{6}\b/i)?.[0];
const withAlpha = (hex: string, a: number) => {
  const n = parseInt(hex.slice(1), 16);
  return `rgba(${(n >> 16) & 255},${(n >> 8) & 255},${n & 255},${a})`;
};

/** A drawing's colours from the card's palette. On a photo (`sticker`), the unpaid part is a solid dark
 * shape instead of see-through, so the item stays readable whatever the picture behind it. */
export function itemColors(p: Palette, sticker = false): ItemColors {
  const dark = firstHex(p.background) ?? (p.isDark ? '#0f172a' : '#1e1b4b');
  const ink = p.isDark ? dark : '#ffffff';
  return {
    line: p.primary,
    fill: p.accent,
    empty: sticker ? withAlpha(p.isDark ? dark : '#1e1b4b', 0.72) : p.progressTrack,
    ink,
    mark: p.isDark ? 'rgba(0,0,0,0.28)' : 'rgba(255,255,255,0.55)',
  };
}
