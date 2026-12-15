import { forwardRef, useMemo, type CSSProperties } from 'react';
import { useTranslation } from 'react-i18next';
import type { CollectItemKind, OwnJar } from '../../types';
import { DEFAULT_PALETTE, type Palette } from '../../utils/palettes';
import { rem } from '../../utils/units';
import { ownJarLink } from '../../utils/ownJars';
import { ITEM_ART, cleanItems, itemName, listName, mainHasOther, minePiece, ownJarPart, puzzleFor, puzzleSize, type InsideTest } from '../../utils/collectItems';
import { CardHeader, CardShell, GlowBlob, NoWrap, UAFlagBar } from './shared';
import { ItemDrawing } from './ItemDrawing';
import { itemColors } from '../../utils/itemColors';

interface ItemsPuzzleCardProps {
  jar: OwnJar;
  /** the card's goal: the jar's own unless changed in the editor */
  goal?: number;
  format?: 'post' | 'post-4-5' | 'story';
  palette?: Palette;
  textOverrides?: Record<string, string>;
  fontScale?: number;
  bgOverride?: string;
  safeZonePad?: boolean;
  hidden?: Set<string>;
}

const fmt = (n: number) => new Intl.NumberFormat('uk-UA').format(Math.round(n));
/** At most `n` lines, then «…». */
const clamp = (n: number): CSSProperties => ({ display: '-webkit-box', WebkitLineClamp: n, WebkitBoxOrient: 'vertical', overflow: 'hidden' });

/** Whether a point lies on the drawing, asked of the browser's own path geometry. */
function insideTest(kind: CollectItemKind): InsideTest | null {
  if (typeof document === 'undefined' || typeof Path2D === 'undefined') return null;
  const ctx = document.createElement('canvas').getContext('2d');
  if (!ctx) return null;
  const paths = ITEM_ART[kind].shapes.map((s) => {
    const path = new Path2D(s.d);
    if (s.c) path.arc(s.c[0], s.c[1], s.c[2], 0, Math.PI * 2);
    return path;
  });
  return (x, y) => paths.some((path) => ctx.isPointInPath(path, x, y));
}

/** A friendly jar as one piece of a puzzle. The card lists what the main fundraiser buys, then draws the one
 * line this jar helps pay for, cut into as many pieces as it takes jars like this one to pay for it. This
 * jar's piece stands out, and is shown again large, filling as its money comes in, next to the figures:
 * the whole fundraiser's goal, what the line costs, and what share of that this jar's goal is. */
export const ItemsPuzzleCard = forwardRef<HTMLDivElement, ItemsPuzzleCardProps>(
  ({ jar, goal, format = 'story', palette = DEFAULT_PALETTE, textOverrides = {}, fontScale = 1, bgOverride, safeZonePad, hidden = new Set() }, ref) => {
    const { t } = useTranslation('templates');
    const { t: tItems } = useTranslation('items');
    const p = palette;
    const fz = (n: number) => rem(n * fontScale);
    const tx = (key: string, fallback?: string) => textOverrides[key] ?? fallback ?? t(`items-puzzle.${key}`);
    const isStory = format === 'story';
    const colors = itemColors(p, bgOverride === 'transparent');

    const part = ownJarPart(jar, goal);
    const kind = part?.item.kind ?? 'pickup';
    const art = ITEM_ART[kind];
    const kindName = (k: CollectItemKind) => tItems(`kinds.${k}`);
    // as many pieces as it takes jars like this one to pay for the line
    const wanted = puzzleSize(part?.cost, goal);
    const pieces = useMemo(() => puzzleFor(art, wanted, insideTest(kind)), [art, wanted, kind]);
    const count = pieces.length;
    const mine = minePiece(pieces, art);
    const piece = pieces[mine];
    const myFill = goal && goal > 0 ? jar.raised / goal : 0;
    const pct = goal && goal > 0 ? Math.floor((jar.raised / goal) * 100) : null;
    const left = goal ? Math.max(0, goal - jar.raised) : 0;
    const link = (textOverrides.linkUrl ?? (jar.shortId ? ownJarLink(jar.shortId) : '')).trim();
    const main = jar.main;
    const list = cleanItems(jar.mainItems ?? []).map((i) => listName(i, kindName));
    const listText = list.length ? list.join(', ') + (mainHasOther(jar) ? ` ${tx('andOtherLabel')}` : '') : '';
    const partName = part ? itemName(part.item, kindName) + (part.item.qty > 1 ? ` × ${part.item.qty}` : '') : '';
    // «<1%» rather than rounding a tiny share up to a whole per cent; never more than all of it
    const sharePct = part?.share != null ? (part.share < 0.005 ? '<1%' : `${Math.min(100, Math.round(part.share * 100))}%`) : null;
    const fig = { color: p.primary, fontWeight: 700 } as const;

    const layer = (
      <>
        <rect x={art.vb[0] - 10} y={art.vb[1] - 10} width={art.vb[2] + 20} height={art.vb[3] + 20} fill={colors.empty} />
        {pieces.map((pc, i) => (
          <path key={i} d={pc.d} fill={i === mine ? colors.fill : 'transparent'} stroke={colors.ink} strokeOpacity={0.55} strokeWidth={art.pen * 0.5} />
        ))}
      </>
    );
    // the piece again, large: as thick a pen as the whole drawing has, at its larger size
    const piecePen = piece ? (piece.w * 1.7 * 2.4) / art.vb[2] : 1;

    return (
      <CardShell ref={ref} format={format} palette={p} bgOverride={bgOverride} safeZonePad={safeZonePad}>
        {!hidden.has('glow') && (
          <div data-element="glow">
            <GlowBlob palette={p} style={{ top: -220, right: -220, width: 720, height: 720 }} />
            <GlowBlob palette={p} style={{ bottom: -160, left: -160, width: 520, height: 520 }} />
          </div>
        )}

        {!hidden.has('header') && <CardHeader palette={p} fz={fz} title={tx('title', jar.name || undefined)} />}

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
                {fmt(jar.raised)} ₴
              </NoWrap>
              {goal ? (
                <span style={{ fontSize: fz(36), color: p.secondary, fontWeight: 600 }}>
                  {tx('ofLabel')} <NoWrap>{fmt(goal)} ₴</NoWrap>
                  {pct !== null && <span style={{ color: p.accent, fontWeight: 800 }}> · {pct}%</span>}
                </span>
              ) : null}
            </div>
          </div>
        )}

        {!hidden.has('list') && listText && (
          // three lines at most: a long list mustn't squeeze the drawing out of the card
          <div data-element="list" style={{ ...clamp(3), marginTop: isStory ? 40 : 24, fontSize: fz(26), lineHeight: 1.35, color: p.secondary }}>
            {tx('listLabel')} <span style={{ color: p.primary, fontWeight: 700 }}>{listText}</span>
          </div>
        )}

        <div style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: isStory ? 56 : 28 }}>
          {!hidden.has('art') && count > 0 && (
            // takes the height the rest leaves, so a square card never runs into the amount
            <div data-element="art" style={{ flex: '1 1 0', minHeight: 0, display: 'flex', justifyContent: 'center', alignItems: 'center' }}>
              <ItemDrawing
                kind={kind}
                fill={0}
                colors={colors}
                layer={layer}
                // the element's size (elements editor) scales it down from the room it has
                style={{ height: `calc(100% * min(1, var(--el-scale, 1)))`, width: 'auto', maxWidth: art.dir === 'x' ? '100%' : isStory ? '70%' : '60%' }}
                over={piece && <path d={piece.d} fill="none" stroke={colors.line} strokeWidth={art.pen * 1.6} strokeLinejoin="round" />}
              />
            </div>
          )}

          {!hidden.has('piece') && piece && (
            <div data-element="piece" style={{ display: 'flex', alignItems: 'center', gap: 48 }}>
              <div style={{ width: `calc(${isStory ? 340 : 220}px * var(--el-scale, 1))`, flexShrink: 0 }}>
                <ItemDrawing kind={kind} fill={myFill} colors={colors} piece={{ d: piece.d, box: [piece.x, piece.y, piece.w, piece.h] }} pen={piecePen} />
              </div>
              <div style={{ minWidth: 0, fontSize: fz(26), lineHeight: 1.45, color: p.secondary }}>
                <div style={{ ...fig, ...clamp(2), fontSize: fz(28), marginBottom: 4 }}>
                  {tx('pieceOfLabel')} «{partName}»
                </div>
                {part?.mainGoal && (
                  <div>
                    {tx('totalLabel')} <NoWrap style={fig}>{fmt(part.mainGoal)} ₴</NoWrap>
                    {main?.raised ? (
                      <>
                        {' '}
                        · {tx('raisedWord')} <NoWrap>{fmt(main.raised)} ₴</NoWrap>
                      </>
                    ) : null}
                  </div>
                )}
                {part && (
                  // one line: a long name gives way to «…», the cost always shows
                  <div style={{ display: 'flex', minWidth: 0 }}>
                    <span style={{ minWidth: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{partName}</span>
                    <span style={{ flexShrink: 0, whiteSpace: 'pre' }}>
                      {': '}
                      <span style={fig}>{fmt(part.cost)} ₴</span>
                    </span>
                  </div>
                )}
                {goal ? (
                  <div>
                    {tx('myGoalLabel')} <NoWrap style={fig}>{fmt(goal)} ₴</NoWrap>
                    {sharePct !== null && (
                      <>
                        {' — '}
                        <NoWrap style={{ color: p.accent, fontWeight: 800 }}>{sharePct}</NoWrap> {tx('shareLabel')}
                      </>
                    )}
                  </div>
                ) : null}
              </div>
            </div>
          )}

          {!hidden.has('linkBox') && link && (
            <div data-element="linkBox" style={{ textAlign: 'center', fontSize: fz(30), fontWeight: 700, color: p.primary, overflowWrap: 'anywhere' }}>
              🔗 {link}
            </div>
          )}
        </div>

        {!hidden.has('ask') && goal ? (
          <div data-element="ask" style={{ textAlign: 'center', fontSize: fz(30), color: p.secondary, paddingTop: isStory ? 40 : 24, borderTop: `1px solid ${p.cardBorder}` }}>
            {left > 0 ? (
              <>
                {tx('leftLabel')} <NoWrap style={{ color: p.primary, fontWeight: 800 }}>{fmt(left)} ₴</NoWrap>
              </>
            ) : (
              <span style={{ color: p.primary, fontWeight: 700 }}>{tx('reachedLabel')}</span>
            )}
          </div>
        ) : null}

        <UAFlagBar show={!hidden.has('uaflag')} />
      </CardShell>
    );
  },
);
