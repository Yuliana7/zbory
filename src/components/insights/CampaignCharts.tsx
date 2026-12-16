import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { Aggregates } from '../../types';
import { formatUkrainianDate } from '../../utils/dataAggregator';
import type { DayAmount } from '../../utils/dailyBreakdown';

interface CampaignChartsProps {
  aggregates: Aggregates;
  /** of the money in `aggregates`, what has no donations behind it, by day: its bars are grey */
  untold?: DayAmount[];
  /** opens the day-by-day page */
  onExpand?: () => void;
}

// ─── helpers ─────────────────────────────────────────────────────────────────

function fmtFull(n: number) {
  return new Intl.NumberFormat('uk-UA').format(Math.round(n));
}

function shortDate(s: string) {
  const d = new Date(s);
  return `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, '0')}`;
}

function dateKeyFromDate(d: Date) {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

const NO_DAYS: DayAmount[] = [];

// ─── Component ───────────────────────────────────────────────────────────────

export function CampaignCharts({ aggregates, untold = NO_DAYS, onExpand }: CampaignChartsProps) {
  const { t } = useTranslation(['insights', 'export']);

  const {
    totalRaised,
    totalWithdrawn,
    currentBalance,
    impliedRefunds,
    withdrawals,
    byDate,
    lastDate,
  } = aggregates;

  const hasWithdrawals = totalWithdrawn > 0;
  const hasRefunds = impliedRefunds > 500;
  // «На рахунку» only says something when money left the jar (or came back as refunds);
  // otherwise it equals the total shown above
  const showStats = hasWithdrawals || hasRefunds;

  // ── Day columns: up to the last 30 days, donations up + withdrawals down ─
  // A campaign can run for months, but the daily chart stays a rolling window ending on the
  // last activity, capped at 30 days. A younger campaign gets only the days it has had.
  const msPerDay = 24 * 60 * 60 * 1000;
  const startDay = new Date(aggregates.firstDate.getFullYear(), aggregates.firstDate.getMonth(), aggregates.firstDate.getDate());
  const endDay = new Date(lastDate.getFullYear(), lastDate.getMonth(), lastDate.getDate());
  const campaignDays = Math.round((endDay.getTime() - startDay.getTime()) / msPerDay) + 1;
  const windowDays = Math.min(30, campaignDays);

  const dayColumns = useMemo(() => {
    const wByDay = new Map<string, number>();
    for (const w of withdrawals) {
      const key = dateKeyFromDate(w.timestamp);
      wByDay.set(key, (wByDay.get(key) || 0) + w.amount);
    }

    const end = new Date(lastDate.getFullYear(), lastDate.getMonth(), lastDate.getDate());
    const days = [];
    for (let i = windowDays - 1; i >= 0; i--) {
      const d = new Date(end);
      d.setDate(d.getDate() - i);
      const key = dateKeyFromDate(d);
      days.push({
        dateKey: key,
        label: shortDate(key),
        donations: byDate.get(key)?.amount ?? 0,
        withdrawn: wByDay.get(key) ?? 0,
        untold: untold.reduce((sum, u) => (u.date === key ? sum + u.amount : sum), 0),
      });
    }
    return days;
  }, [byDate, withdrawals, untold, lastDate, windowDays]);

  // ── Withdrawal events (sorted oldest → newest) ────────────────────────────

  const withdrawalEvents = useMemo(
    () => [...withdrawals].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime()),
    [withdrawals],
  );
  const [historyOpen, setHistoryOpen] = useState(false);

  return (
    <div className="space-y-4 mb-2">

      {/* ── Summary stat row ─────────────────────────────────────────── */}
      {showStats && (
      <div className={`grid gap-3 ${hasWithdrawals ? 'grid-cols-2 sm:grid-cols-4' : 'grid-cols-2'}`}>
        {hasRefunds && <StatCard label={t('charts.raised')}    value={fmtFull(totalRaised) + ' ₴'}    color="indigo" />}
        {hasWithdrawals && (
          <StatCard label={t('charts.withdrawn')} value={fmtFull(totalWithdrawn) + ' ₴'} color="amber" />
        )}
        <StatCard label={t('charts.balance')}   value={fmtFull(currentBalance) + ' ₴'} color="green" />
        {hasRefunds && (
          <StatCard label={t('charts.refunds')}  value={fmtFull(impliedRefunds) + ' ₴'} color="purple" />
        )}
      </div>
      )}

      {/* ── Refunds disclaimer ───────────────────────────────────────── */}
      {hasRefunds && (
        <div className="bg-purple-50 border border-purple-200 rounded-xl p-4 space-y-1.5">
          <div className="flex items-start gap-2">
            <span className="text-base leading-none mt-0.5">↩️</span>
            <p className="text-sm font-semibold text-purple-900">{t('export:refundsPanel.title')}</p>
          </div>
          <p className="text-xs text-purple-700 leading-relaxed pl-6">
            {t('export:refundsPanel.description', { amount: fmtFull(impliedRefunds) })}
          </p>
          <p className="text-xs text-purple-500 italic pl-6">{t('export:refundsPanel.note')}</p>
        </div>
      )}

      {/* ── Diverging bar chart: donations up / withdrawals down ──────── */}
      {(windowDays > 1 || untold.length > 0) && (() => {
        const maxDonation = Math.max(...dayColumns.map((c) => c.donations), 1);
        const maxWithdrawn = Math.max(...dayColumns.map((c) => c.withdrawn), 1);
        const anyUntold = dayColumns.some((c) => c.untold > 0);
        // the best day is of donations: an amount read from Monobank can cover many days at once
        const best = Math.max(...dayColumns.map((c) => c.donations - c.untold));
        const anyWithdrawal = dayColumns.some((c) => c.withdrawn > 0);

        return (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
            <div className="flex items-center justify-between gap-3 mb-4">
              <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
                {windowDays >= 30 ? t('charts.dailyLabel') : t('charts.dailyLabelShort', { count: windowDays })}
              </p>
              {onExpand && (
                <button onClick={onExpand} className="shrink-0 text-xs font-medium text-indigo-600 hover:text-indigo-800 transition-colors">
                  {t('charts.showMore')}
                </button>
              )}
            </div>

            {/* Donation bars — grow upward */}
            <div className="flex items-end gap-px h-32">
              {dayColumns.map((col) => {
                const h = Math.max(2, (col.donations / maxDonation) * 100);
                const told = col.donations - col.untold;
                const isBest = told > 0 && told === best;
                return (
                  <div
                    key={col.dateKey}
                    className="flex min-w-0 flex-1 flex-col overflow-hidden rounded-t"
                    style={{ height: `${h}%` }}
                    title={`${col.label}: ${fmtFull(col.donations)} ₴`}
                  >
                    {col.untold > 0 && <div className="bg-gray-300" style={{ height: `${(col.untold / col.donations) * 100}%` }} />}
                    <div className={`flex-1 transition-colors ${isBest ? 'bg-green-500' : 'bg-indigo-400 hover:bg-indigo-500'}`} />
                  </div>
                );
              })}
            </div>

            {/* Baseline */}
            <div className="h-px bg-gray-300" />

            {/* Withdrawal bars — grow downward (only rendered when there are withdrawals) */}
            {anyWithdrawal && (
              <div className="flex items-start gap-px h-14">
                {dayColumns.map((col) => {
                  const h = col.withdrawn > 0
                    ? Math.max(10, (col.withdrawn / maxWithdrawn) * 100)
                    : 0;
                  return h > 0 ? (
                    <div
                      key={col.dateKey}
                      className="flex-1 min-w-0 rounded-b bg-amber-400 hover:bg-amber-500 transition-colors"
                      style={{ height: `${h}%` }}
                      title={`${col.label}: −${fmtFull(col.withdrawn)} ₴`}
                    />
                  ) : (
                    <div key={col.dateKey} className="flex-1 min-w-0" />
                  );
                })}
              </div>
            )}

            {/* Date labels */}
            {dayColumns.length > 1 && (
              <div className="flex justify-between mt-1.5 text-xs text-gray-400">
                <span>{dayColumns[0].label}</span>
                <span>{dayColumns[dayColumns.length - 1].label}</span>
              </div>
            )}

            <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1">
              {(best > 0 || !anyUntold) && <Legend color="bg-indigo-400" label={t('charts.donationsBar')} />}
              {(best > 0 || !anyUntold) && <Legend color="bg-green-500" label={t('charts.bestDay')} />}
              {anyUntold && <Legend color="bg-gray-300" label={t('daily.untracked')} />}
              {anyWithdrawal && <Legend color="bg-amber-400" label={t('charts.withdrawalDay')} />}
            </div>
          </div>
        );
      })()}

      {/* ── Withdrawal events list (collapsible) ──────────────────────── */}
      {hasWithdrawals && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
          <button
            onClick={() => setHistoryOpen((o) => !o)}
            className="w-full flex items-center justify-between text-left"
          >
            <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">
              {t('charts.withdrawalsLabel')}
            </p>
            <svg
              className={`w-4 h-4 text-gray-400 transition-transform ${historyOpen ? 'rotate-180' : ''}`}
              fill="none" viewBox="0 0 24 24" stroke="currentColor"
            >
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          {historyOpen && (
          <div className="space-y-3 mt-4">
            {withdrawalEvents.map((w, i) => (
              <div key={i} className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <span className="flex-shrink-0 w-7 h-7 rounded-full bg-amber-100 text-amber-700 text-xs font-bold flex items-center justify-center">
                    {i + 1}
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-gray-900">
                      {formatUkrainianDate(w.timestamp)}
                    </p>
                    {w.destination && (
                      <p className="text-xs text-gray-400 truncate">{w.destination}</p>
                    )}
                  </div>
                </div>
                <span className="flex-shrink-0 text-sm font-semibold text-amber-700">
                  −{fmtFull(w.amount)} ₴
                </span>
              </div>
            ))}
          </div>
          )}

          <div className="mt-4 pt-3 border-t border-gray-100 flex justify-between text-sm">
            <span className="text-gray-500">{t('charts.totalWithdrawn')}</span>
            <span className="font-semibold text-amber-700">{fmtFull(totalWithdrawn)} ₴</span>
          </div>
        </div>
      )}
    </div>
  );
}

// ─── sub-components ───────────────────────────────────────────────────────────

const COLOR_MAP = {
  indigo: { bg: 'bg-indigo-50', text: 'text-indigo-700', label: 'text-indigo-500' },
  amber:  { bg: 'bg-amber-50',  text: 'text-amber-700',  label: 'text-amber-500'  },
  green:  { bg: 'bg-green-50',  text: 'text-green-700',  label: 'text-green-500'  },
  purple: { bg: 'bg-purple-50', text: 'text-purple-700', label: 'text-purple-500' },
} as const;

function StatCard({ label, value, color }: { label: string; value: string; color: keyof typeof COLOR_MAP }) {
  const c = COLOR_MAP[color];
  return (
    <div className={`${c.bg} rounded-xl p-4`}>
      <p className={`text-xs font-medium ${c.label} mb-1`}>{label}</p>
      <p className={`text-lg font-bold ${c.text} leading-tight`}>{value}</p>
    </div>
  );
}

function Legend({ color, label }: { color: string; label: string }) {
  return (
    <div className="flex items-center gap-1.5 text-xs text-gray-400">
      <span className={`inline-block w-3 h-3 rounded-sm ${color}`} />
      {label}
    </div>
  );
}
