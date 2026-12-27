import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { CampaignDataset } from '../../types';
import { analyzeCampaigns, datasetsToItems, type CampaignAnalysis } from '../../utils/campaignAnalytics';
import { formatCurrency } from '../../utils/dataAggregator';
import { CAMPAIGN_COLORS } from '../../utils/campaignColors';
import { isFriendlyDataset } from '../../utils/ownJars';

const formatIsoDate = (iso: string) => {
  const [y, m, d] = iso.split('-');
  return y && m && d ? `${d}.${m}.${y.slice(2)}` : iso;
};

const PAGE_SIZE = 5;
const plain = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 0 });

type Kind = 'main' | 'friendly';
type Group = Kind | 'all';
const SORTS = ['perDay', 'days', 'total', 'median', 'donations', 'newest'] as const;
type Sort = (typeof SORTS)[number];

const sortValue: Record<Sort, (c: CampaignAnalysis) => number | string> = {
  perDay: (c) => c.avgPerDay,
  days: (c) => c.days,
  total: (c) => c.totalAmount,
  median: (c) => c.medianDonation,
  donations: (c) => c.donationCount,
  newest: (c) => c.meta.summary.firstDate,
};

const median = (values: number[]) => {
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

// a main jar is indigo and a friendly one amber, as when jars are added (MonobankAddJars)
const KIND_PILL: Record<Kind, string> = { main: 'bg-indigo-100 text-indigo-800', friendly: 'bg-amber-100 text-amber-800' };

/**
 * The jars side by side, as a list that fits a phone: ₴/day leads each row, the length next to it, and the
 * amount, donations and median below. Main and friendly jars are compared within their own group (a friendly
 * jar is usually a fraction of a main one), or all together on request.
 */
export function CrossCampaignSection({ datasets }: { datasets: CampaignDataset[] }) {
  const { t } = useTranslation('campaigns');
  const rows = useMemo(() => {
    const friendly = new Set(datasets.filter(isFriendlyDataset).map((d) => d.id));
    return analyzeCampaigns(datasetsToItems(datasets)).campaigns.map((c) => ({ c, kind: (friendly.has(c.meta.id) ? 'friendly' : 'main') as Kind }));
  }, [datasets]);
  const colorOf = (id: string) => CAMPAIGN_COLORS[datasets.findIndex((d) => d.id === id) % CAMPAIGN_COLORS.length];

  const counts: Record<Group, number> = {
    main: rows.filter((r) => r.kind === 'main').length,
    friendly: rows.filter((r) => r.kind === 'friendly').length,
    all: rows.length,
  };
  const split = counts.main > 0 && counts.friendly > 0;
  const [chosen, setChosen] = useState<Group>('main');
  const group: Group = split ? chosen : 'all';
  const [sort, setSort] = useState<Sort>('perDay');
  const [page, setPage] = useState(0);

  const shown = useMemo(() => {
    const value = sortValue[sort];
    return rows
      .filter((r) => group === 'all' || r.kind === group)
      .sort((a, b) => {
        const va = value(a.c);
        const vb = value(b.c);
        return typeof va === 'string' ? String(vb).localeCompare(va) : Number(vb) - va;
      });
  }, [rows, group, sort]);

  if (rows.length < 2) return null;

  const totalPages = Math.max(1, Math.ceil(shown.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const first = safePage * PAGE_SIZE;
  const pageRows = shown.slice(first, first + PAGE_SIZE);

  return (
    <div className="bg-white border border-gray-200 rounded-2xl p-4 sm:p-5 shadow-sm space-y-3">
      <h3 className="text-sm font-semibold text-gray-900">{t('compare.tableTitle')}</h3>

      {split && (
        <div role="tablist" aria-label={t('compare.list.groups')} className="grid grid-cols-3 gap-1 p-1 bg-gray-50 border border-gray-200 rounded-xl">
          {(['main', 'friendly', 'all'] as const).map((g) => (
            <button
              key={g}
              role="tab"
              aria-selected={group === g}
              onClick={() => {
                setChosen(g);
                setPage(0);
              }}
              className={`rounded-lg px-2 py-1.5 text-sm font-medium transition-colors ${
                group === g ? 'bg-white text-indigo-700 shadow-sm border border-gray-200' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {t(`compare.list.group.${g}`)} · {counts[g]}
            </button>
          ))}
        </div>
      )}

      {shown.length >= 2 && (
        <div className="grid grid-cols-2 gap-2">
          <div className="rounded-xl border border-gray-200 px-3 py-2.5">
            <p className="text-xs text-gray-500">{t('compare.list.typicalPace')}</p>
            <p className="text-base font-bold text-gray-900">
              {t('compare.list.perDayValue', { amount: formatCurrency(Math.round(median(shown.map((r) => r.c.avgPerDay)))) })}
            </p>
          </div>
          <div className="rounded-xl border border-gray-200 px-3 py-2.5">
            <p className="text-xs text-gray-500">{t('compare.list.typicalLength')}</p>
            <p className="text-base font-bold text-gray-900">{t('compare.list.days', { count: Math.round(median(shown.map((r) => r.c.days))) })}</p>
          </div>
        </div>
      )}

      <label className="flex items-center justify-end gap-2 text-xs text-gray-500">
        {t('compare.list.sortBy')}
        {/* 16 px on a phone, or iOS zooms in on it */}
        <select
          value={sort}
          onChange={(e) => {
            setSort(e.target.value as Sort);
            setPage(0);
          }}
          className="rounded-lg border border-gray-200 bg-white px-2 py-1 text-base sm:text-sm font-semibold text-gray-900"
        >
          {SORTS.map((s) => (
            <option key={s} value={s}>
              {t(`compare.list.sort.${s}`)}
            </option>
          ))}
        </select>
      </label>

      {/* zebra rows: on a phone the rows' edges are otherwise hard to tell */}
      <ul className="-mx-2">
        {pageRows.map(({ c, kind }, i) => (
          <li key={c.meta.id} className={`rounded-xl px-2 py-2.5 ${i % 2 ? '' : 'bg-gray-100'}`}>
            <div className="flex items-start gap-3">
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold text-gray-900 [overflow-wrap:anywhere]">
                  <span aria-hidden className="mr-1.5 inline-block h-2.5 w-2.5 rounded-full align-middle" style={{ backgroundColor: colorOf(c.meta.id) }} />
                  {c.meta.name}
                  {group === 'all' && split && (
                    <span className={`ml-1.5 inline-block whitespace-nowrap rounded-full px-2 py-0.5 align-middle text-[11px] font-semibold ${KIND_PILL[kind]}`}>
                      {t(`compare.list.kind.${kind}`)}
                    </span>
                  )}
                </p>
                <p className="text-xs text-gray-500">
                  {formatIsoDate(c.meta.summary.firstDate)} – {formatIsoDate(c.meta.summary.lastDate)}
                </p>
              </div>
              <div className="shrink-0 text-right">
                <p className="text-xl font-extrabold leading-tight text-indigo-700 whitespace-nowrap">{plain.format(Math.round(c.avgPerDay))}</p>
                <p className="text-xs text-gray-500">{t('compare.list.perDay')}</p>
              </div>
            </div>
            <div className="mt-1.5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
              <span className="rounded-md bg-indigo-100 px-2 py-0.5 font-bold text-indigo-800">{t('compare.list.days', { count: c.days })}</span>
              <span className="text-gray-500">
                {formatCurrency(c.totalAmount)}
                {c.donationCount > 0 && (
                  <>
                    {' · '}
                    {t('compare.list.donations', { count: c.donationCount })}
                    {' · '}
                    {t('compare.list.median', { amount: formatCurrency(Math.round(c.medianDonation)) })}
                  </>
                )}
              </span>
            </div>
          </li>
        ))}
      </ul>

      {totalPages > 1 && (
        <div className="flex items-center justify-between gap-2 border-t border-gray-100 pt-3">
          <button
            onClick={() => setPage(safePage - 1)}
            disabled={safePage === 0}
            aria-label={t('compare.list.prevPage')}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gray-200 text-lg text-gray-700 disabled:opacity-30"
          >
            ‹
          </button>
          <p className="text-center text-xs text-gray-500" aria-live="polite">
            <span className="font-semibold text-gray-700">{t('compare.list.range', { from: first + 1, to: first + pageRows.length, total: shown.length })}</span>
            {' · '}
            {t('compare.list.pageOf', { current: safePage + 1, total: totalPages })}
          </p>
          <button
            onClick={() => setPage(safePage + 1)}
            disabled={safePage === totalPages - 1}
            aria-label={t('compare.list.nextPage')}
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full border border-gray-200 text-lg text-gray-700 disabled:opacity-30"
          >
            ›
          </button>
        </div>
      )}
    </div>
  );
}
