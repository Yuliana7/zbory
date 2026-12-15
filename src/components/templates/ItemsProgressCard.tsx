import { forwardRef, type CSSProperties, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Aggregates, CollectItem, CollectItemKind, ItemsLayout } from '../../types';
import { DEFAULT_PALETTE, type Palette } from '../../utils/palettes';
import { rem } from '../../utils/units';
import { CONTENT_WIDTH, GAP_X, GAP_Y, ITEM_ART, OTHER_ART, defaultItemsLayout, itemBoxes, itemName, lineLayout, listName, unitFills, type ItemProgress } from '../../utils/collectItems';
import { CardHeader, CardShell, GlowBlob, NoWrap, UAFlagBar } from './shared';
import { ItemDrawing } from './ItemDrawing';
import { itemColors } from '../../utils/itemColors';

interface ItemsProgressCardProps {
  aggregates: Aggregates;
  goal?: number;
  items?: CollectItem[];
  /** the lines to draw (see CardState.itemIds) */
  itemIds?: string[];
  layout?: ItemsLayout;
  format?: 'post' | 'post-4-5' | 'story';
  palette?: Palette;
  textOverrides?: Record<string, string>;
  fontScale?: number;
  bgOverride?: string;
  safeZonePad?: boolean;
  hidden?: Set<string>;
}

const fmt = (n: number) => new Intl.NumberFormat('uk-UA').format(Math.round(n));
/** A full-width box draws a line's units one by one up to this many; past it, one picture with «× N». */
const MAX_UNITS_IN_LINE = 30;
/** Room under a box for its caption: up to two lines of name and one of status, px at text size 1. */
const CAPTION_ROOM = 3 * 24 * 1.3 + 12;
const COL_GAP = 40;
/** «Інше» lists this many lines by name, then «…». */
const MAX_REST_NAMES = 4;

/** At most two lines, then «…». */
const twoLines: CSSProperties = { display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' };

type Cell = { line: ItemProgress; units: boolean } | { other: true };

/** «Що збираємо»: the things the fundraiser buys, drawn as line art that fills with colour as money comes
 * in. At most three lines get a box of their own; the rest are listed in an «Інше» box that never fills. The
 * money fills the boxes in order, so «пікап куплено, дронів 11 з 20» reads at a glance. */
export const ItemsProgressCard = forwardRef<HTMLDivElement, ItemsProgressCardProps>(
  ({ aggregates, goal, items = [], itemIds, layout, format = 'story', palette = DEFAULT_PALETTE, textOverrides = {}, fontScale = 1, bgOverride, safeZonePad, hidden = new Set() }, ref) => {
    const { t } = useTranslation('templates');
    const { t: tItems } = useTranslation('items');
    const p = palette;
    const fz = (n: number) => rem(n * fontScale);
    const tx = (key: string) => textOverrides[key] ?? t(`items-progress.${key}`);
    const isStory = format === 'story';
    // on a photo the unpaid part is a solid shape, so the drawing doesn't melt into the picture
    const colors = itemColors(p, bgOverride === 'transparent');

    const raised = aggregates.totalAmount;
    const boxes = itemBoxes(items, goal, raised, itemIds);
    const plan = boxes?.plan;
    const total = plan ? plan.itemsTotal + plan.other : goal ?? 0;
    const pct = total > 0 ? Math.floor((raised / total) * 100) : null;
    const left = Math.max(0, total - raised);
    const typical = aggregates.donationCount > 0 ? Math.max(1, Math.round(aggregates.medianDonation)) : 0;
    const captionsShown = !hidden.has('captions');

    // ─── where each box goes ─────────────────────────────────────────────
    const shown = boxes?.shown ?? [];
    const rest = boxes?.rest ?? [];
    const n = shown.length + (rest.length ? 1 : 0);
    const mode = layout ?? defaultItemsLayout(shown[0]?.item.kind);
    /** Boxes that span the card: the only one; in «hero» the first (and both of two); in the grid, the first of three. */
    const fullWidth = (i: number) => n === 1 || (mode === 'hero' ? i === 0 || n === 2 : n === 3 && i === 0);
    const columns = n === 1 ? 1 : mode === 'hero' ? Math.max(1, n - 1) : 2;
    const cells: Cell[] = [
      ...shown.map((line, i) => ({ line, units: fullWidth(i) && line.item.qty <= MAX_UNITS_IN_LINE })),
      ...(rest.length ? [{ other: true as const }] : []),
    ];
    const widthOf = (i: number) => (fullWidth(i) ? CONTENT_WIDTH : (CONTENT_WIDTH - (columns - 1) * COL_GAP) / columns);
    /** A box's drawing at its natural size: what it would take with room to spare. */
    const natural = (cell: Cell, i: number) => {
      const w = widthOf(i);
      if (!('other' in cell) && cell.units) {
        const L = lineLayout(cell.line.item.kind, cell.line.item.qty);
        return { w: L.cellW, h: L.height };
      }
      const art = 'other' in cell ? OTHER_ART : ITEM_ART[cell.line.item.kind];
      const dw = art.dir === 'x' ? w : Math.min(w * 0.75, 400);
      return { w: dw, h: dw / (art.vb[2] / art.vb[3]) };
    };
    const sizes = cells.map(natural);
    // rows share the height in proportion to their tallest box, and never squeeze out the captions
    const rowsOf: number[][] = [];
    cells.forEach((_, i) => {
      const last = rowsOf[rowsOf.length - 1];
      if (!last || fullWidth(i) || fullWidth(last[0]) || last.length >= columns) rowsOf.push([i]);
      else last.push(i);
    });
    const room = captionsShown ? Math.round(CAPTION_ROOM * fontScale) : 0;
    const rowHeights = rowsOf.map((r) => Math.round(Math.max(...r.map((i) => sizes[i].h)) + room));
    const gridRows = rowHeights.map((h) => `minmax(${room}px, ${h}fr)`).join(' ');
    const rowGap = isStory ? 56 : 32;
    /** the grid at its natural size: it shrinks when the card is short, and stays centred when there is room */
    const gridHeight = rowHeights.reduce((a, b) => a + b, 0) + rowGap * (rowHeights.length - 1);

    const kindName = (k: CollectItemKind) => tItems(`kinds.${k}`);
    const restList =
      rest
        .slice(0, MAX_REST_NAMES)
        .map((l) => listName(l.item, kindName) + (l.item.qty > 1 ? ` × ${l.item.qty}` : ''))
        .join(', ') + (rest.length > MAX_REST_NAMES ? ', …' : '');
    /** «62%» for one unit, «3 з 10 готово» for several */
    const status = (line: ItemProgress) =>
      line.item.qty === 1 ? `${Math.floor(line.fraction * 100)}%` : `${line.done} ${tx('ofLabel')} ${line.item.qty} ${tx('doneLabel')}`;
    const unitStarts = new Map<string, number>();
    plan?.units.forEach((u, i) => { if (!unitStarts.has(u.itemId)) unitStarts.set(u.itemId, i); });
    const fills = plan ? unitFills(plan, raised) : [];

    // a drawing takes its natural width (scaled by the element size) and shrinks to its box, keeping its shape,
    // so it always sits right on its caption
    const drawingStyle = (w: number): CSSProperties => ({ width: `calc(${w}px * var(--el-scale, 1))`, height: 'auto', maxWidth: '100%', maxHeight: '100%', minWidth: 0, flex: '0 1 auto' });

    const renderCell = (cell: Cell, i: number) => {
      let art: ReactNode;
      let caption: ReactNode;
      if ('other' in cell) {
        art = <ItemDrawing kind="other" fill={0} colors={colors} pen={1.4} style={drawingStyle(sizes[i].w)} />;
        caption = (
          <>
            <div style={{ fontWeight: 700, color: p.primary }}>{tx('otherLabel')}</div>
            <div style={twoLines}>
              {restList}
              {plan && plan.other > 0 && (
                <>
                  {' '}
                  {tx('andMoreLabel')} <NoWrap>{fmt(plan.other)} ₴</NoWrap>
                </>
              )}
            </div>
          </>
        );
      } else {
        const { line } = cell;
        const kind = line.item.kind;
        if (cell.units) {
          const L = lineLayout(kind, line.item.qty);
          const start = unitStarts.get(line.item.id) ?? 0;
          const count = line.item.qty;
          art = Array.from({ length: L.rows }, (_, row) => (
            <div key={row} style={{ flex: '1 1 0', minHeight: 0, display: 'flex', justifyContent: 'center', alignItems: 'flex-end', gap: GAP_X }}>
              {Array.from({ length: Math.min(L.cols, count - row * L.cols) }, (_, c) => {
                const f = fills[start + row * L.cols + c] ?? 0;
                return (
                  <ItemDrawing
                    key={c}
                    kind={kind}
                    fill={f}
                    colors={colors}
                    faint={count > 1 && f === 0}
                    pen={count > 1 ? 1.4 : ITEM_ART[kind].dir === 'x' ? 1 : 1.2}
                    style={drawingStyle(L.cellW)}
                  />
                );
              })}
            </div>
          ));
        } else {
          art = (
            <ItemDrawing
              kind={kind}
              fill={line.fraction}
              colors={colors}
              faint={line.fraction === 0}
              pen={ITEM_ART[kind].dir === 'x' ? 1.2 : 1.4}
              style={drawingStyle(sizes[i].w)}
            />
          );
        }
        caption = (
          <>
            <div style={{ ...twoLines, fontWeight: 700, color: p.primary }}>
              {itemName(line.item, kindName)}
              {line.item.qty > 1 && <NoWrap>{` × ${line.item.qty}`}</NoWrap>}
            </div>
            <div>{status(line)}</div>
          </>
        );
      }
      const units = !('other' in cell) && cell.units;
      return (
        <div key={i} style={{ gridColumn: fullWidth(i) ? '1 / -1' : undefined, minWidth: 0, minHeight: 0, display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 10 }}>
          <div style={{ flex: '1 1 0', minHeight: 0, width: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: GAP_Y }}>
            {units ? art : <div style={{ flex: '1 1 0', minHeight: 0, display: 'flex', justifyContent: 'center', alignItems: 'flex-end' }}>{art}</div>}
          </div>
          {captionsShown && (
            <div data-element="captions" style={{ flexShrink: 0, textAlign: 'center', fontSize: fz(24), lineHeight: 1.3, color: p.secondary, maxWidth: '100%' }}>
              {caption}
            </div>
          )}
        </div>
      );
    };

    return (
      <CardShell ref={ref} format={format} palette={p} bgOverride={bgOverride} safeZonePad={safeZonePad}>
        {!hidden.has('glow') && (
          <div data-element="glow">
            <GlowBlob palette={p} style={{ top: -220, right: -220, width: 720, height: 720 }} />
            <GlowBlob palette={p} style={{ bottom: -160, left: -160, width: 520, height: 520 }} />
          </div>
        )}

        {!hidden.has('header') && <CardHeader palette={p} fz={fz} title={tx('title')} />}

        {!hidden.has('hero') && (
          <div data-element="hero" style={{ marginTop: isStory ? 56 : 32 }}>
            <div style={{ color: p.secondary, fontSize: fz(28), marginBottom: 12 }}>{tx('collectedLabel')}</div>
            <div style={{ display: 'flex', alignItems: 'baseline', flexWrap: 'wrap', columnGap: 20 }}>
              <NoWrap
                style={{
                  fontSize: fz(isStory ? 112 : 92),
                  fontWeight: 800,
                  letterSpacing: '-3px',
                  lineHeight: 1,
                  background: `${p.accentGradient} text`,
                  WebkitTextFillColor: 'transparent',
                }}
              >
                {fmt(raised)} ₴
              </NoWrap>
              {total > 0 && (
                <span style={{ fontSize: fz(36), color: p.secondary, fontWeight: 600 }}>
                  {tx('ofLabel')} <NoWrap>{fmt(total)} ₴</NoWrap>
                  {pct !== null && <span style={{ color: p.accent, fontWeight: 800 }}> · {pct}%</span>}
                </span>
              )}
            </div>
          </div>
        )}

        <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: isStory ? 40 : 24, padding: `${isStory ? 48 : 28}px 0` }}>
          {!hidden.has('art') && plan && (
            // The boxes share whatever height the card has left: each row in proportion to its tallest drawing,
            // so when space is short everything shrinks by the same factor and nothing runs into the text below.
            // A drawing never grows past its natural size, which the element's own size (--el-scale) scales.
            <div
              data-element="art"
              style={{ flex: `0 1 calc(${gridHeight}px * var(--el-scale, 1))`, minHeight: 0, display: 'grid', gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))`, gridTemplateRows: gridRows, columnGap: COL_GAP, rowGap }}
            >
              {cells.map(renderCell)}
            </div>
          )}
          {!hidden.has('captions') && plan && plan.other > 0 && rest.length === 0 && (
            <div data-element="captions" style={{ flexShrink: 0, textAlign: 'center', fontSize: fz(24), color: p.secondary }}>
              {tx('otherLabel')}: <NoWrap>{fmt(plan.other)} ₴</NoWrap>
            </div>
          )}
        </div>

        {!hidden.has('ask') && total > 0 && (
          <div data-element="ask" style={{ textAlign: 'center', fontSize: fz(30), color: p.secondary, paddingTop: isStory ? 40 : 24, borderTop: `1px solid ${p.cardBorder}` }}>
            {left > 0 ? (
              <>
                <div>
                  {tx('leftLabel')} <NoWrap style={{ color: p.primary, fontWeight: 800 }}>{fmt(left)} ₴</NoWrap>
                </div>
                {typical > 0 && left > typical && (
                  <div style={{ marginTop: 6, fontSize: fz(24) }}>
                    ≈ <NoWrap>{fmt(Math.ceil(left / typical))}</NoWrap> {tx('donationsWord')} <NoWrap>{fmt(typical)} ₴</NoWrap>
                  </div>
                )}
              </>
            ) : (
              <span style={{ color: p.primary, fontWeight: 700 }}>{tx('reachedLabel')}</span>
            )}
          </div>
        )}

        <UAFlagBar show={!hidden.has('uaflag')} />
      </CardShell>
    );
  },
);
