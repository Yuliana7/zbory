import { forwardRef } from 'react';
import { useTranslation } from 'react-i18next';
import { median, paceOf, type PaceGroup, type PaceRow } from '../../utils/jarPace';
import { DEFAULT_PALETTE, type Palette } from '../../utils/palettes';
import { rem } from '../../utils/units';
import { CardBody, CardHeader, CardShell, GlowBlob, NoWrap, UAFlagBar } from './shared';

interface YearPaceCardProps {
  year: number;
  rows: PaceRow[];
  group: PaceGroup;
  format?: 'post' | 'post-4-5' | 'story';
  palette?: Palette;
  textOverrides?: Record<string, string>;
  fontScale?: number;
  bgOverride?: string;
  safeZonePad?: boolean;
  hidden?: Set<string>;
}

const fmt = (n: number) => new Intl.NumberFormat('uk-UA').format(Math.round(n));

/** «Темп зборів»: a year's jars, fastest first by ₴ a day, with how long each ran, and the year's typical
 * pace and length. Main and friendly jars are compared within their own group, or all together. */
export const YearPaceCard = forwardRef<HTMLDivElement, YearPaceCardProps>(
  ({ year, rows, group, format = 'story', palette = DEFAULT_PALETTE, textOverrides = {}, fontScale = 1, bgOverride, safeZonePad, hidden = new Set() }, ref) => {
    const { t } = useTranslation('templates');
    const tx = (key: string) => textOverrides[key] ?? t(`year-pace.${key}`);
    const p = palette;
    const fz = (n: number) => rem(n * fontScale);
    const isStory = format === 'story';
    const isPost = format === 'post';

    const all = paceOf(rows, group);
    // the palette's own chart colours: a main jar filled, a friendly one outlined, so it reads in black and white too
    const kindStyle = {
      main: { background: p.chartArea, color: p.primary, border: '2px solid transparent' },
      friendly: { background: 'transparent', color: p.secondary, border: `2px solid ${p.cardBorder}` },
    };
    const shown = all.slice(0, isStory ? 6 : isPost ? 4 : 5);
    const perDay = (n: number) => (
      <NoWrap>
        {fmt(n)} <span style={{ fontSize: fz(22), color: p.secondary, fontWeight: 600 }}>{tx('perDayUnit')}</span>
      </NoWrap>
    );
    const tiles = [
      { label: tx('typicalPaceLabel'), value: perDay(median(all.map((r) => r.c.avgPerDay))) },
      { label: tx('typicalLengthLabel'), value: <NoWrap>{t('year-pace.days', { count: Math.round(median(all.map((r) => r.c.days))) })}</NoWrap> },
    ];

    return (
      <CardShell ref={ref} format={format} palette={p} bgOverride={bgOverride} safeZonePad={safeZonePad}>
        {!hidden.has('glow') && (
          <div data-element="glow">
            <GlowBlob palette={p} fade={65} style={{ top: -260, right: -260, width: 900, height: 900 }} />
          </div>
        )}

        {!hidden.has('header') && <CardHeader palette={p} fz={fz} title={tx('title')} right={`${year} · ${tx(`group_${group}`)}`} />}

        <CardBody gap={isStory ? 48 : isPost ? 26 : 36}>
          {!hidden.has('typical') && (
            <div data-element="typical" style={{ display: 'flex', gap: 16 }}>
              {tiles.map((tile) => (
                <div
                  key={tile.label}
                  style={{ flex: 1, background: p.cardBg, border: `1px solid ${p.cardBorder}`, borderRadius: 22, padding: isStory ? '26px 28px' : '18px 24px' }}
                >
                  <div style={{ fontSize: fz(22), color: p.secondary }}>{tile.label}</div>
                  <div style={{ fontSize: fz(isStory ? 46 : 38), fontWeight: 800, marginTop: 6 }}>{tile.value}</div>
                </div>
              ))}
            </div>
          )}

          {!hidden.has('list') && (
            <div data-element="list">
              {shown.map(({ c, kind }, i) => (
                <div
                  key={c.meta.id}
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: 24,
                    padding: isStory ? '30px 30px' : '16px 24px',
                    borderRadius: 20,
                    background: i % 2 ? 'transparent' : p.cardBg,
                  }}
                >
                  <div style={{ width: 36, fontSize: fz(26), color: p.secondary }}>{i + 1}</div>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div style={{ fontSize: fz(isStory ? 30 : 27), fontWeight: 700, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>{c.meta.name}</div>
                    <div style={{ fontSize: fz(21), color: p.secondary, marginTop: 6 }}>
                      <NoWrap>{fmt(c.totalAmount)} ₴</NoWrap>
                      {c.donationCount > 0 && ` · ${t('year-pace.donations', { count: c.donationCount })}`}
                      {group === 'all' && (
                        <span
                          style={{ marginLeft: 12, fontSize: fz(18), fontWeight: 600, padding: '0 12px', borderRadius: 999, whiteSpace: 'nowrap', ...kindStyle[kind] }}
                        >
                          {tx(`kind_${kind}`)}
                        </span>
                      )}
                    </div>
                  </div>
                  <div style={{ textAlign: 'right', flexShrink: 0 }}>
                    <div style={{ fontSize: fz(isStory ? 40 : 34), fontWeight: 800 }}>{perDay(c.avgPerDay)}</div>
                    <div
                      style={{ display: 'inline-block', marginTop: 6, fontSize: fz(20), fontWeight: 600, padding: '4px 14px', borderRadius: 999, background: p.chartArea, color: p.primary, whiteSpace: 'nowrap' }}
                    >
                      {t('year-pace.days', { count: c.days })}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardBody>

        <UAFlagBar show={!hidden.has('uaflag')} />
      </CardShell>
    );
  },
);
