import { forwardRef } from 'react';
import type { Aggregates } from '../../types';
import { findBestDay, formatCurrency, formatUkrainianDate } from '../../utils/dataAggregator';
import { DEFAULT_PALETTE, type Palette } from '../../utils/palettes';
import { rem } from '../../utils/units';
import { useTranslation } from 'react-i18next';
import { CardHeader, NoWrap, UAFlagBar, CardShell, GlowBlob, CardBody } from './shared';

interface DailyActivityCardProps {
  aggregates: Aggregates;
  format?: 'post' | 'post-4-5' | 'story';
  palette?: Palette;
  textOverrides?: Record<string, string>;
  fontScale?: number;
  bgOverride?: string;
  safeZonePad?: boolean;
  hidden?: Set<string>;
}

export const DailyActivityCard = forwardRef<HTMLDivElement, DailyActivityCardProps>(
  ({ aggregates, format = 'story', palette = DEFAULT_PALETTE, textOverrides = {}, fontScale = 1, bgOverride, safeZonePad, hidden = new Set() }, ref) => {
    const { t } = useTranslation('templates');
    const isPost = format !== 'story';
    const p = palette;
    const fz = (n: number) => rem(n * fontScale);
    const tx = (key: string, fallback?: string) => textOverrides[key] ?? fallback ?? t(`daily-activity.${key}`);

    const bestDay = findBestDay(aggregates);

    const cumulative = aggregates.cumulative;
    const step = Math.max(1, Math.floor(cumulative.length / 30));
    const chartPoints = cumulative.filter((_, i) => i % step === 0 || i === cumulative.length - 1);

    const svgW = 870;
    // the square post has room for the total, the chart, the best day and the footer only with a lower chart
    const svgH = format === 'post' ? 190 : isPost ? 300 : 520;
    const padX = 40;
    const padY = 40;

    const maxVal = chartPoints[chartPoints.length - 1]?.total || 1;

    // chartPoints.length - 1 is 0 for a single-day campaign (only one point) —
    // guard against dividing by zero, which produced NaN coordinates.
    const toSvgX = (i: number) =>
      padX + (i / Math.max(1, chartPoints.length - 1)) * (svgW - padX * 2);
    const toSvgY = (val: number) =>
      padY + (1 - val / maxVal) * (svgH - padY * 2);

    const linePath = chartPoints
      .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${toSvgX(i)} ${toSvgY(pt.total)}`)
      .join(' ');

    const areaPath =
      linePath +
      ` L ${toSvgX(chartPoints.length - 1)} ${svgH - padY} L ${toSvgX(0)} ${svgH - padY} Z`;

    // Deduped — a single-day campaign has one chart point, so all three
    // positions (start/middle/end) would otherwise collapse onto the same index.
    const labelIndices = [...new Set([0, Math.floor(chartPoints.length / 2), chartPoints.length - 1])];
    const formatShort = (dateStr: string) => {
      const d = new Date(dateStr);
      return `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, '0')}`;
    };

    const dayEntries = Array.from(aggregates.byDate.entries())
      .sort(([a], [b]) => a.localeCompare(b))
      .slice(-14);
    const maxDayAmount = Math.max(...dayEntries.map(([, v]) => v.amount), 1);

    const gradId = `areaGrad-${p.id}`;

    return (
      <CardShell ref={ref} format={format} palette={p} bgOverride={bgOverride} safeZonePad={safeZonePad} storyPadding="80px">
        {!hidden.has('glow') && (
          <div data-element="glow">
            <GlowBlob palette={p} fade={65} style={{ top: -300, right: -300, width: 900, height: 900 }} />
          </div>
        )}

        {/* Header */}
        {!hidden.has('header') && <CardHeader palette={p} fz={fz} title={tx('title')} marginBottom={60} />}

        <CardBody gap={isPost ? 28 : 40}>
        {/* Total */}
        {!hidden.has('total') && (
        <div data-element="total">
          <div style={{ fontSize: fz(26), color: p.secondary, marginBottom: 8 }}>
            {tx('totalLabel')}
          </div>
          <div
            style={{
              fontSize: fz(96),
              fontWeight: 800,
              letterSpacing: '-2px',
              lineHeight: 1,
              background: `${p.accentGradient} text`,
              WebkitTextFillColor: 'transparent',
            }}
          >
            <NoWrap>{new Intl.NumberFormat('uk-UA').format(Math.round(aggregates.totalAmount))} ₴</NoWrap>
          </div>
        </div>
        )}

        {/* Cumulative chart */}
        {!hidden.has('chart') && (
        <div
          data-element="chart"
          style={{
            background: p.cardBg,
            borderRadius: 24,
            padding: isPost ? '24px' : '32px',
          }}
        >
          <div style={{ fontSize: fz(24), color: p.secondary, marginBottom: 16 }}>
            {tx('chartLabel')}
          </div>
          <svg
            width={svgW}
            height={svgH}
            viewBox={`0 0 ${svgW} ${svgH}`}
            style={{ display: 'block', overflow: 'visible' }}
          >
            <defs>
              <linearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor={p.chartLine} stopOpacity="0.35" />
                <stop offset="100%" stopColor={p.chartLine} stopOpacity="0" />
              </linearGradient>
            </defs>
            <path d={areaPath} fill={`url(#${gradId})`} />
            <path d={linePath} fill="none" stroke={p.chartLine} strokeWidth="4" strokeLinecap="round" />
            {chartPoints.length > 0 && (
              <circle
                cx={toSvgX(chartPoints.length - 1)}
                cy={toSvgY(chartPoints[chartPoints.length - 1].total)}
                r="8"
                fill={p.accent}
              />
            )}
            {labelIndices.map((idx) => {
              if (idx >= chartPoints.length) return null;
              return (
                <text
                  key={idx}
                  x={toSvgX(idx)}
                  y={svgH - 4}
                  textAnchor="middle"
                  fontSize="20"
                  fill={p.secondary}
                >
                  {formatShort(chartPoints[idx].date)}
                </text>
              );
            })}
          </svg>
        </div>
        )}

        {/* Daily bars — story only */}
        {!hidden.has('bars') && !isPost && (
          <div
            data-element="bars"
            style={{
              background: p.cardBg,
              borderRadius: 24,
              padding: '32px',
            }}
          >
            <div style={{ fontSize: fz(24), color: p.secondary, marginBottom: 24 }}>
              {tx('barsLabel')}
            </div>
            <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, height: 120 }}>
              {dayEntries.map(([date, val]) => {
                const barH = Math.max(8, (val.amount / maxDayAmount) * 100);
                const isMax = val.amount === maxDayAmount;
                return (
                  <div
                    key={date}
                    style={{
                      flex: 1,
                      display: 'flex',
                      flexDirection: 'column',
                      alignItems: 'center',
                      justifyContent: 'flex-end',
                      height: '100%',
                    }}
                  >
                    <div
                      style={{
                        width: '100%',
                        height: `${barH}%`,
                        background: isMax
                          ? 'linear-gradient(180deg, #fbbf24, #f59e0b)'
                          : p.chartArea,
                        borderRadius: '4px 4px 0 0',
                      }}
                    />
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* Best day callout */}
        {!hidden.has('bestDay') && bestDay && (
          <div
            data-element="bestDay"
            style={{
              background: 'linear-gradient(135deg, rgba(251,191,36,0.15), rgba(245,158,11,0.08))',
              border: '1px solid rgba(251,191,36,0.3)',
              borderRadius: 24,
              padding: isPost ? '24px 32px' : '36px',
              display: 'flex',
              alignItems: 'center',
              gap: 28,
            }}
          >
            <span style={{ fontSize: fz(56) }}>🔥</span>
            <div>
              <div style={{ fontSize: fz(24), color: p.secondary }}>{tx('bestDayLabel')}</div>
              <div style={{ fontSize: fz(40), fontWeight: 700, marginTop: 4, color: p.primary }}>
                {formatUkrainianDate(new Date(bestDay.date))}
              </div>
              <div style={{ fontSize: fz(28), color: '#fbbf24', marginTop: 4 }}>
                {formatCurrency(bestDay.amount)}
              </div>
            </div>
          </div>
        )}

        </CardBody>

        {/* Footer stats */}
        {!hidden.has('footer') && (
        <div
          data-element="footer"
          style={{
            display: 'flex',
            justifyContent: 'space-between',
            paddingTop: 40,
            borderTop: `1px solid ${p.cardBorder}`,
          }}
        >
          {[
            { label: tx('statDonations'), value: String(aggregates.donationCount) },
            {
              label: tx('statAverage'),
              value: new Intl.NumberFormat('uk-UA').format(Math.round(aggregates.avgDonation)) + ' ₴',
            },
          ].map((stat) => (
            <div key={stat.label} style={{ textAlign: 'center' }}>
              <div style={{ fontSize: fz(44), fontWeight: 700 }}><NoWrap>{stat.value}</NoWrap></div>
              <div style={{ fontSize: fz(24), color: p.secondary, marginTop: 4 }}>{stat.label}</div>
            </div>
          ))}
        </div>
        )}

        <UAFlagBar show={!hidden.has('uaflag')} height={10} />
      </CardShell>
    );
  }
);
