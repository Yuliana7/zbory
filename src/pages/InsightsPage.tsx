import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '../context/AppContext';
import { InsightsPanel } from '../components/insights/InsightsPanel';
import { MergeBanner } from '../components/insights/MergeBanner';
import { RenewReportCard } from '../components/insights/RenewReportCard';
import { RenewTokenSheet } from '../components/insights/RenewTokenSheet';
import { useRenewAll } from '../hooks/useRenewAll';
import { CrossCampaignSection } from '../components/insights/CrossCampaignSection';
import { normalizeDonations } from '../utils/csvParser';
import { aggregateWithDays } from '../utils/dataAggregator';
import { generateInsights } from '../utils/insightGenerator';
import { analyzeComments, attachCampaignCounts } from '../utils/commentAnalyzer';
import { rawDonationsToManualRows } from '../utils/csvExporter';
import { FriendsPage } from '../components/insights/FriendsPage';
import { DailyPage } from '../components/insights/DailyPage';
import { ArrowLeftIcon, ArrowRightIcon } from '../icons';
import { GoalReachedCard } from '../components/archive/GoalReachedCard';
import { CloseProjectSheet } from '../components/archive/CloseProjectSheet';
import { YearMonthsChart } from '../components/insights/YearMonthsChart';
import { useOwnNamesVersion } from '../hooks/useOwnNamesVersion';
import { isFriendlyDataset } from '../utils/ownJars';
import { yearMonths, type YearJar } from '../utils/yearMonths';

export function InsightsPage() {
  const { t } = useTranslation('insights');
  const { t: tC } = useTranslation('campaigns');
  const { t: tU } = useTranslation('upload');
  const { t: tA } = useTranslation('archive');
  const { state, dispatch, handleReset } = useAppContext();
  const { app } = state;
  // lives here so a renew carries on, and reports, across the analytics' pages
  const renew = useRenewAll();
  const [closing, setClosing] = useState(false);
  // «Закрити збір» from the project list lands here
  const closeRequested = !!app.closeRequested;
  useEffect(() => {
    if (!closeRequested) return;
    dispatch({ type: 'CLOSE_REQUESTED', payload: false });
    setClosing(true);
  }, [closeRequested, dispatch]);

  // Multi mode: «Разом» (the global merged pipeline) or one jar, recomputed locally
  const datasets = app.campaignDatasets;
  // donors are read with the user's own names: what is worked out from the jars here follows them
  const namesVersion = useOwnNamesVersion();
  const [viewId, setViewId] = useState<string>('merged');
  const perJar = useMemo(() => {
    // a year of the archive is read as one: always all its jars
    if (!datasets || viewId === 'merged' || app.yearRecap) return null;
    const ds = datasets.find((d) => d.id === viewId);
    if (!ds) return null;
    const { donations, withdrawals, currentBalance } = normalizeDonations(ds.rawData);
    const aggregates = aggregateWithDays(donations, withdrawals, currentBalance, ds.days);
    return { dataset: ds, aggregates, donations, withdrawals, insights: generateInsights(aggregates, t), commentInsights: analyzeComments(donations) };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- namesVersion: see above
  }, [datasets, viewId, t, app.yearRecap, namesVersion]);

  const isMerged = !perJar;
  // a year of the archive: its friendly jars with no statement, day by day from the app's own readings
  const yearExtra = useMemo(() => app.yearRecap?.unstated.flatMap((j) => j.days) ?? [], [app.yearRecap]);
  // the same for friendly jars compared with others, except those already in the jar they feed
  const counted = useMemo(() => datasets?.filter((d) => !d.feeds) ?? [], [datasets]);
  const comparedExtra = useMemo(() => counted.flatMap((d) => d.days ?? []), [counted]);
  const untold = perJar ? perJar.dataset.days : app.yearRecap ? yearExtra : comparedExtra;
  // money without donations behind it says nothing about a typical donation or the best day
  const hasUntold = perJar ? !!perJar.dataset.days : comparedExtra.length > 0;
  // a year of the archive by month: main and friendly jars apart, the friendly jars with no statement by day
  const yearByMonth = useMemo(() => {
    const recap = app.yearRecap;
    if (!recap) return null;
    const jars: YearJar[] = counted.length
      ? counted.map((d) => ({ id: d.id, kind: isFriendlyDataset(d) ? 'friendly' : 'main', donations: normalizeDonations(d.rawData).donations, days: d.days }))
      : // one jar with a statement: a saved project, or one of the user's friendly jars
        [{ id: 'one', kind: app.activeCampaignId ? 'main' : 'friendly', donations: app.donations ?? [] }];
    recap.unstated.forEach((j, i) => jars.push({ id: `unstated:${i}`, kind: 'friendly', donations: [], days: j.days }));
    return yearMonths(recap.year, jars);
  }, [app.yearRecap, counted, app.activeCampaignId, app.donations]);
  // «День за днем» opened on a month of the year's chart
  const [dailyRange, setDailyRange] = useState<{ from: string; to: string } | undefined>(undefined);
  const inDaily = app.insightsView === 'daily';
  useEffect(() => {
    if (!inDaily) setDailyRange(undefined);
  }, [inDaily]);
  const openMonth = (key: string) => {
    const [y, m] = key.split('-').map(Number);
    const lastDay = new Date(y, m, 0).getDate();
    setDailyRange({ from: `${key}-01`, to: `${key}-${String(lastDay).padStart(2, '0')}` });
    dispatch({ type: 'INSIGHTS_VIEW', payload: 'daily' });
  };
  const onlyAmounts = datasets?.filter((d) => d.days && d.rawData.length === 0) ?? [];
  const feeding = datasets?.filter((d) => d.feeds) ?? [];

  // Merged multi-jar view: enrich the repeat/top-donor lists with how many
  // of the loaded statements each identity actually donated in — lost once
  // statements are merged into one flat dataset, so it's re-derived here.
  const mergedCommentInsights = useMemo(() => {
    if (!isMerged || !datasets || datasets.length < 2 || !app.commentInsights) return app.commentInsights;
    return {
      ...app.commentInsights,
      repeatDonors: attachCampaignCounts(app.commentInsights.repeatDonors, counted),
      topDonorsBySum: attachCampaignCounts(app.commentInsights.topDonorsBySum, counted),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- namesVersion: see above
  }, [isMerged, datasets, counted, app.commentInsights, namesVersion]);

  const invalidRows = useMemo(
    () =>
      rawDonationsToManualRows(app.rawData ?? []).filter((row) => {
        const amount = parseFloat(row.amount);
        return !row.date || !row.amount || isNaN(amount) || amount <= 0;
      }).length,
    [app.rawData],
  );

  if (!app.aggregates || !app.insights) return null;
  // a year of the archive: read-only, back to the archive, and its own jars with no statement noted
  const year = app.yearRecap;
  const unstatedTotal = year?.unstated.reduce((s, j) => s + j.amount, 0) ?? 0;

  const tokenSheet = renew.askToken && (
    <RenewTokenSheet
      error={renew.error === 'invalid-token' ? tU('monobank.errors.invalid-token') : null}
      onSubmit={renew.submitToken}
      onClose={renew.closeTokenSheet}
    />
  );

  if (app.insightsView === 'friends') {
    return (
      <>
        <FriendsPage friends={app.friends ?? []} totalAmount={app.aggregates.totalAmount} renew={renew} />
        {tokenSheet}
      </>
    );
  }
  if (app.insightsView === 'daily') {
    return (
      <DailyPage
        aggregates={perJar?.aggregates ?? app.aggregates}
        donations={perJar?.donations ?? app.donations ?? []}
        withdrawals={perJar?.withdrawals ?? app.withdrawals ?? []}
        extra={untold}
        initialRange={dailyRange}
      />
    );
  }

  return (
    <div>
      <div className="mb-6 flex justify-between">
        <h2 className="text-2xl font-bold text-gray-900">{year ? tA('yearInsights.title', { year: year.year }) : t('title')}</h2>
        <div className="flex items-center gap-2">
          <button
            onClick={year ? () => dispatch({ type: 'ARCHIVE_VIEW', payload: null }) : handleReset}
            className="flex shrink-0 items-center gap-2 whitespace-nowrap text-sm font-medium text-gray-500 hover:text-gray-800
                       bg-white border border-gray-200 rounded-lg px-3 py-2 shadow-sm
                       hover:border-gray-300 transition-all"
          >
            <ArrowLeftIcon className="w-4 h-4" />
            {year ? tA('yearInsights.back') : t('backButton')}
          </button>
          <button
            onClick={() => dispatch({ type: 'GO_TO_STEP', payload: 'gallery' })}
            className="flex items-center gap-2 text-sm font-semibold text-white
                       bg-indigo-600 hover:bg-indigo-700 rounded-lg px-4 py-2 shadow-sm transition-all"
          >
            {t('nextButton')}
            <ArrowRightIcon className="w-4 h-4" />
          </button>
        </div>
      </div>
      
      {/* Multi mode: merged vs per-jar view (not in a year of the archive, which is all its jars) */}
      {datasets && datasets.length >= 2 && !year && (
        <div className="mb-6 flex flex-wrap gap-1 p-1 bg-gray-50 border border-gray-200 rounded-xl w-fit">
          {[{ id: 'merged', name: tC('viewMerged') }, ...datasets].map((v) => (
            <button
              key={v.id}
              onClick={() => setViewId(v.id)}
              className={`px-4 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                viewId === v.id ? 'bg-white text-indigo-700 shadow-sm border border-gray-200' : 'text-gray-500 hover:text-gray-700'
              }`}
            >
              {v.name}
            </button>
          ))}
        </div>
      )}

      {year && year.unstated.length > 0 && (
        <p role="status" className="mb-4 rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm text-indigo-900">
          {tA('yearInsights.unstated', { count: year.unstated.length, amount: new Intl.NumberFormat('uk-UA').format(Math.round(unstatedTotal)) })}
        </p>
      )}
      {!year && isMerged && onlyAmounts.length + feeding.length > 0 && (
        <div role="status" className="mb-4 space-y-1 rounded-xl border border-indigo-100 bg-indigo-50 px-4 py-3 text-sm text-indigo-900">
          {onlyAmounts.length > 0 && <p>{tC('compare.onlyAmounts', { names: onlyAmounts.map((d) => `«${d.name}»`).join(', ') })}</p>}
          {feeding.length > 0 && <p>{tC('compare.feeds', { names: feeding.map((d) => `«${d.name}»`).join(', ') })}</p>}
        </div>
      )}
      {app.lastMerge && <MergeBanner merge={app.lastMerge} />}
      <RenewReportCard renew={renew} />
      {/* one saved project that reached its goal: offer to close it */}
      {!datasets && !year && !app.archivedCards && app.activeCampaignId && !!app.goal && app.aggregates.totalAmount >= app.goal && !closing && (
        <GoalReachedCard key={app.activeCampaignId} projectId={app.activeCampaignId} onClose={() => setClosing(true)} />
      )}
      {invalidRows > 0 && (
        <p role="status" className="mb-4 px-4 py-3 bg-amber-50 border border-amber-200 rounded-xl text-sm text-amber-800">
          {tU('preview.invalidRows', { count: invalidRows })}
        </p>
      )}

      {/* Cross-campaign analytics — only in multi mode, on the merged view */}
      {/* a year has it under its total and months (see yearChart) */}
      {isMerged && !year && datasets && datasets.length >= 2 && (
        <div className="mt-6 mb-6">
          <CrossCampaignSection datasets={datasets} />
        </div>
      )}

      <InsightsPanel
        insights={perJar?.insights ?? app.insights}
        aggregates={perJar?.aggregates ?? app.aggregates}
        commentInsights={perJar?.commentInsights ?? mergedCommentInsights}
        campaignDatasets={isMerged ? datasets : null}
        friends={isMerged && !year ? (app.friends ?? []) : undefined}
        renew={renew}
        untold={untold}
        goal={perJar ? perJar.dataset.goal : app.goal}
        hideInsightCards={(!!year && isMerged) || hasUntold}
        archiveYear={!!year}
        yearChart={
          yearByMonth ? (
            <>
              <YearMonthsChart months={yearByMonth.months} quarters={yearByMonth.quarters} onMonth={openMonth} />
              {datasets && datasets.length >= 2 && <CrossCampaignSection datasets={datasets} />}
            </>
          ) : undefined
        }
      />
      {tokenSheet}
      {closing && <CloseProjectSheet renew={renew} onCancel={() => setClosing(false)} />}
    </div>
  );
}
