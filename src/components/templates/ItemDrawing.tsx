import { useId, type CSSProperties, type ReactNode } from 'react';
import type { CollectItemKind } from '../../types';
import { ITEM_ART, OTHER_ART, type Box, type ItemShape } from '../../utils/collectItems';
import type { ItemColors } from '../../utils/itemColors';

interface ItemDrawingProps {
  /** an item of the library, or «other»: the boxes that stand for everything else */
  kind: CollectItemKind | 'other';
  /** how much is paid for, 0…1 */
  fill: number;
  colors: ItemColors;
  /** replaces the plain fill: e.g. the pieces of a puzzle */
  layer?: ReactNode;
  /** drawn on top of everything */
  over?: ReactNode;
  /** show only this piece of the drawing (a closed path in its coordinates), filled within `pieceBox` */
  piece?: { d: string; box: Box };
  /** a multiplier for the lines' width */
  pen?: number;
  /** turns the outline down: for the units still waiting in a row of them */
  faint?: boolean;
  style?: CSSProperties;
}

const shapeEl = (s: ItemShape, key: number | string, props: Record<string, unknown> = {}) =>
  s.d ? <path key={key} d={s.d} {...props} /> : <circle key={key} cx={s.c![0]} cy={s.c![1]} r={s.c![2]} {...props} />;

/** One item of the library as line art, filled up to `fill` from the left (vehicles) or from the bottom. */
export function ItemDrawing({ kind, fill, colors, layer, over, piece, pen = 1, faint, style }: ItemDrawingProps) {
  const art = kind === 'other' ? OTHER_ART : ITEM_ART[kind];
  const id = `it${useId().replace(/[^a-zA-Z0-9]/g, '')}`;
  const [x0, y0, w, h] = art.vb;
  const [bx, by, bw, bh] = piece?.box ?? art.box;
  const p = Math.max(0, Math.min(1, fill));
  const sw = art.pen * pen;

  // the paid-for part, as a rectangle over the area that fills
  const paid =
    art.dir === 'y'
      ? { x: x0 - 10, y: by + bh * (1 - p), width: w + 20, height: bh * p + 10 }
      : { x: x0 - 10, y: y0 - 10, width: bx - x0 + 10 + bw * p, height: h + 20 };

  const lines = (color: string, plainMarks: boolean) => (
    <>
      {art.marks.map((d, i) => (
        <path key={`m${i}`} d={d} fill={plainMarks ? 'none' : colors.mark} stroke={color} strokeWidth={sw * 0.8} strokeLinejoin="round" />
      ))}
      {art.details.map((d, i) => (
        <path key={`d${i}`} d={d} fill="none" stroke={color} strokeWidth={sw * 0.75} strokeLinecap="round" strokeLinejoin="round" />
      ))}
      {art.circles.map(([cx, cy, r], i) => (
        <circle key={`c${i}`} cx={cx} cy={cy} r={r} fill="none" stroke={color} strokeWidth={sw * 0.75} />
      ))}
      {art.shapes.map((s, i) => shapeEl(s, `s${i}`, { fill: 'none', stroke: color, strokeWidth: sw, strokeLinejoin: 'round' }))}
    </>
  );

  const pad = sw * 2;
  const view = piece
    ? `${bx - bw * 0.35} ${by - bh * 0.35} ${bw * 1.7} ${bh * 1.7}`
    : `${x0 - pad} ${y0 - pad} ${w + pad * 2} ${h + pad * 2}`;

  return (
    <svg viewBox={view} xmlns="http://www.w3.org/2000/svg" style={{ display: 'block', width: '100%', height: 'auto', overflow: 'visible', ...style }}>
      <defs>
        <clipPath id={`${id}s`}>{art.shapes.map((s, i) => shapeEl(s, i))}</clipPath>
        <clipPath id={`${id}p`}>
          <rect {...paid} />
        </clipPath>
        {piece && (
          <clipPath id={`${id}q`}>
            <path d={piece.d} />
          </clipPath>
        )}
      </defs>
      <g clipPath={piece ? `url(#${id}q)` : undefined}>
        <g clipPath={`url(#${id}s)`}>
          {layer ?? (
            <>
              <rect x={x0 - 10} y={y0 - 10} width={w + 20} height={h + 20} fill={colors.empty} />
              <rect {...paid} fill={colors.fill} />
            </>
          )}
        </g>
        <g opacity={faint ? 0.5 : 1}>{lines(colors.line, false)}</g>
        {/* where the drawing is filled its lines turn to ink, so the doors and windows stay visible */}
        {!layer && (
          <g clipPath={`url(#${id}s)`}>
            <g clipPath={`url(#${id}p)`}>{lines(colors.ink, true)}</g>
          </g>
        )}
      </g>
      {piece && <path d={piece.d} fill="none" stroke={colors.line} strokeWidth={sw * 1.1} strokeLinejoin="round" />}
      {over}
    </svg>
  );
}
