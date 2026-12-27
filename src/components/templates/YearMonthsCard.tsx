import { forwardRef } from 'react';
import { useTranslation } from 'react-i18next';
import type { MonthBar, QuarterStat } from '../../utils/yearMonths';
import { DEFAULT_PALETTE, type Palette } from '../../utils/palettes';
import { rem } from '../../utils/units';
import { CardBody, CardHeader, CardShell, GlowBlob, NoWrap, UAFlagBar } from './shared';

interface YearMonthsCardProps {
  year: number;
  months: MonthBar[];
  quarters: QuarterStat[];
  format?: 'post' | 'post-4-5' | 'story';
  palette?: Palette;
  textOverrides?: Record<string, string>;
  fontScale?: number;
  bgOverride?: string;
  safeZonePad?: boolean;
  hidden?: Set<string>;
}

// both kinds of jar in the card's own chart colour: main jars solid, friendly jars a light tint of it, so the
// bars go with every palette and still tell apart in black and white
const FRIENDLY_OPACITY = 0.4;
const fmt = (n: number) => new Intl.NumberFormat('uk-UA').format(Math.round(n));
const monthLabel = (key: string) => {
  const [y, m] = key.split('-').map(Number);
  return new Date(y, m - 1, 15).toLocaleDateString('uk-UA', { month: 'short' }).replace('.', '').slice(0, 3);
};

/** «Як надходили гроші»: a year of the archive month by month, main and friendly jars stacked, and its quarters. */
export const YearMonthsCard = forwardRef<HTMLDivElement, YearMonthsCardProps>(
  ({ year, months, quarters, format = 'story', palette = DEFAULT_PALETTE, textOverrides = {}, fontScale = 1, bgOverride, safeZonePad, hidden = new Set() }, ref) => {
    const { t } = useTranslation('templates');
    const tx = (key: string) => textOverrides[key] ?? t(`year-months.${key}`);
    const p = palette;
    const fz = (n: number) => rem(n * fontScale);
    const isStory = format === 'story';
    const isPost = format === 'post';

    const sums = months.map((m) => m.main + m.friendly);
    const total = sums.reduce((s, v) => s + v, 0);
    const max = Math.max(1, ...sums);
    const busiest = total > 0 ? sums.indexOf(Math.max(...sums)) : -1;
    const both = months.some((m) => m.main > 0) && months.some((m) => m.friendly > 0);
    const barH = isStory ? 440 : isPost ? 150 : 260;
    const shown = quarters.filter((q) => q.amount > 0);
    const MAIN = p.chartLine;
    const tint = { background: p.chartLine, opacity: FRIENDLY_OPACITY };

    return (
      <CardShell ref={ref} format={format} palette={p} bgOverride={bgOverride} safeZonePad={safeZonePad}>
        {!hidden.has('glow') && (
          <div data-element="glow">
            <GlowBlob palette={p} fade={65} style={{ top: -260, right: -260, width: 900, height: 900 }} />
          </div>
        )}

        {!hidden.has('header') && <CardHeader palette={p} fz={fz} title={tx('title')} right={String(year)} />}

        <CardBody gap={isStory ? 56 : isPost ? 30 : 40}>
          {!hidden.has('hero') && (
            <div data-element="hero">
              <div
                style={{
                  fontSize: fz(isStory ? 128 : 96),
                  fontWeight: 900,
                  lineHeight: 1,
                  letterSpacing: '-4px',
                  background: `${p.accentGradient} text`,
                  WebkitTextFillColor: 'transparent',
                }}
              >
                <NoWrap>{fmt(total)} ₴</NoWrap>
              </div>
              <div style={{ fontSize: fz(30), fontWeight: 600, color: p.secondary, marginTop: 12 }}>{tx('totalLabel')}</div>
            </div>
          )}

          {!hidden.has('chart') && (
            <div data-element="chart" style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
              <div>
                <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: barH }}>
                  {months.map((m, i) => {
                    const f = (m.friendly / max) * barH;
                    const mm = (m.main / max) * barH;
                    return (
                      <div key={m.key} style={{ flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', height: '100%' }}>
                        {f > 0 && <div style={{ height: f, ...tint, borderRadius: mm > 0 ? '8px 8px 2px 2px' : '8px 8px 0 0', marginBottom: mm > 0 ? 3 : 0 }} />}
                        {mm > 0 && <div style={{ height: mm, background: MAIN, borderRadius: f > 0 ? '2px 2px 0 0' : '8px 8px 0 0' }} />}
                        {!sums[i] && <div style={{ height: 6, background: p.progressTrack, borderRadius: 3 }} />}
                      </div>
                    );
                  })}
                </div>
                <div style={{ display: 'flex', gap: 10, marginTop: 10 }}>
                  {months.map((m, i) => (
                    <div
                      key={m.key}
                      style={{ flex: 1, textAlign: 'center', fontSize: fz(20), color: i === busiest ? p.primary : p.secondary, fontWeight: i === busiest ? 700 : 400 }}
                    >
                      {monthLabel(m.key)}
                    </div>
                  ))}
                </div>
              </div>
              {both && (
                <div style={{ display: 'flex', gap: 28, fontSize: fz(22), color: p.secondary }}>
                  {[
                    { swatch: { background: MAIN }, label: tx('mainLabel') },
                    { swatch: tint, label: tx('friendlyLabel') },
                  ].map((l) => (
                    <span key={l.label} style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                      <span style={{ width: 18, height: 18, borderRadius: 5, ...l.swatch }} />
                      {l.label}
                    </span>
                  ))}
                </div>
              )}
            </div>
          )}

          {!hidden.has('quarters') && shown.length > 0 && (
            <div data-element="quarters" style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 16 }}>
              {shown.map((q) => (
                <div
                  key={q.quarter}
                  style={{ background: p.cardBg, border: `1px solid ${p.cardBorder}`, borderRadius: 22, padding: isStory ? '26px 28px' : '18px 24px' }}
                >
                  <div style={{ fontSize: fz(22), color: p.secondary, fontWeight: 600 }}>{t('year-months.quarter', { quarter: q.quarter })}</div>
                  <div style={{ fontSize: fz(isStory ? 44 : 36), fontWeight: 800, marginTop: 6 }}>
                    <NoWrap>{fmt(q.amount)} ₴</NoWrap>
                  </div>
                  <div style={{ fontSize: fz(21), color: p.secondary, marginTop: 6 }}>
                    {[q.donations > 0 ? t('year-months.donations', { count: q.donations }) : null, t('year-months.jars', { count: q.jars })].filter(Boolean).join(' · ')}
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
