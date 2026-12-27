import { useTranslation } from 'react-i18next';
import { formatCurrency } from '../../utils/dataAggregator';
import type { MonthBar, QuarterStat } from '../../utils/yearMonths';

// exact colours: the bars keep them in both themes, like the jar colours elsewhere on the page
const MAIN = '#6366f1';
const FRIENDLY = '#f59e0b';
const BAR_H = 128;

const dateOf = (key: string) => new Date(`${key}-15T12:00:00`);
const shortMonth = new Intl.DateTimeFormat('uk-UA', { month: 'short' });
const longMonth = new Intl.DateTimeFormat('uk-UA', { month: 'long', year: 'numeric' });

interface YearMonthsChartProps {
  months: MonthBar[];
  quarters: QuarterStat[];
  /** opens «День за днем» on the month (YYYY-MM) */
  onMonth: (key: string) => void;
}

/** A year of the archive: the money by month, main and friendly jars apart, on the year's quarters, and the quarters below. */
export function YearMonthsChart({ months, quarters, onMonth }: YearMonthsChartProps) {
  const { t } = useTranslation('campaigns');
  const max = Math.max(...months.map((m) => m.main + m.friendly), 1);
  const both = months.some((m) => m.main > 0) && months.some((m) => m.friendly > 0);

  // the months, a quarter at a time, so the quarters show as bands
  const bands: MonthBar[][] = [];
  for (const m of months) {
    const q = Math.floor((Number(m.key.slice(5)) - 1) / 3);
    const last = bands[bands.length - 1];
    const lastQ = last && Math.floor((Number(last[0].key.slice(5)) - 1) / 3);
    if (last && lastQ === q && last[0].key.slice(0, 4) === m.key.slice(0, 4)) last.push(m);
    else bands.push([m]);
  }
  const px = (v: number) => (v > 0 ? Math.max(3, Math.round((v / max) * BAR_H)) : 0);

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 sm:p-5">
      <h3 className="text-sm font-semibold text-gray-900 mb-3">{t('yearChart.title')}</h3>

      <div className="flex">
        {bands.map((band, b) => (
          <div key={band[0].key} className={`flex-1 rounded-lg px-0.5 pt-5 relative ${b % 2 ? '' : 'bg-gray-50'}`} style={{ flexGrow: band.length }}>
            <span className="absolute left-1.5 top-1 text-[10px] text-gray-400">
              {t('yearChart.quarter', { quarter: Math.floor((Number(band[0].key.slice(5)) - 1) / 3) + 1 })}
            </span>
            <div className="flex">
              {band.map((m) => {
                const total = m.main + m.friendly;
                const name = longMonth.format(dateOf(m.key));
                return (
                  <button
                    key={m.key}
                    onClick={() => onMonth(m.key)}
                    disabled={total === 0}
                    aria-label={total ? t('yearChart.monthLabel', { month: name, amount: formatCurrency(Math.round(total)) }) : name}
                    className="group flex-1 min-w-0 flex flex-col items-stretch px-[3px] disabled:cursor-default"
                  >
                    <span className="flex flex-col justify-end" style={{ height: BAR_H }}>
                      {total === 0 ? (
                        <span className="block h-[2px] rounded bg-gray-200" />
                      ) : (
                        <>
                          {m.friendly > 0 && <span className="block group-hover:opacity-80" style={{ height: px(m.friendly), background: FRIENDLY, borderRadius: m.main > 0 ? '3px 3px 0 0' : 3 }} />}
                          {m.main > 0 && <span className="block group-hover:opacity-80" style={{ height: px(m.main), background: MAIN, borderRadius: m.friendly > 0 ? '0 0 3px 3px' : 3 }} />}
                        </>
                      )}
                    </span>
                    <span className={`mt-1 mb-0.5 block overflow-hidden text-center text-[10px] ${total ? 'text-gray-600' : 'text-gray-400'}`} aria-hidden>
                      {shortMonth.format(dateOf(m.key)).slice(0, 3)}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
        {both && (
          <>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: MAIN }} />{t('yearChart.main')}</span>
            <span className="flex items-center gap-1.5"><span className="h-2.5 w-2.5 rounded-sm" style={{ background: FRIENDLY }} />{t('yearChart.friendly')}</span>
          </>
        )}
        <span className="ml-auto">{t('yearChart.tapHint')}</span>
      </div>

      {quarters.length > 0 && (
        <div className="mt-4 pt-4 border-t border-gray-100">
          <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide mb-2">{t('compare.quartersTitle')}</p>
          <ul className="grid grid-cols-2 gap-2">
            {quarters.map((q) => (
              <li key={`${q.year}-${q.quarter}`} className="rounded-xl bg-gray-50 px-3 py-2.5">
                <p className="text-xs text-gray-500">{t('compare.quarterLabel', { quarter: q.quarter, year: q.year })}</p>
                <p className="text-base font-bold text-gray-900 whitespace-nowrap">{formatCurrency(Math.round(q.amount))}</p>
                <p className="text-xs text-gray-500">
                  {q.donations > 0 && <>{t('donations', { count: q.donations })} · </>}
                  {t('compare.crossCampaigns', { count: q.jars })}
                </p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}
