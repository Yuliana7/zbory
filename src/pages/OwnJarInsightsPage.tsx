import { useCallback, useMemo, useState, type ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { CollectItemKind, OwnJar } from '../types';
import { useAppContext } from '../context/AppContext';
import { useOwnJarsRenew, type OwnJarsRenew } from '../hooks/useOwnJarsRenew';
import { normalizeDonations } from '../utils/csvParser';
import { aggregateDonations, aggregateWithDays, getCampaignDuration } from '../utils/dataAggregator';
import { generateInsights } from '../utils/insightGenerator';
import { analyzeComments } from '../utils/commentAnalyzer';
import { useOwnNamesVersion } from '../hooks/useOwnNamesVersion';
import { fmtUah } from '../utils/friendJars';
import { formatWhen } from '../utils/friendsRefresh';
import { forecast, growth } from '../utils/friendInsights';
import { cleanItems, itemName, listName, mainHasOther, ownJarPart } from '../utils/collectItems';
import { goalPct, ownJarDonationCount, untoldAmount, untoldDays, withStatementHistory } from '../utils/ownJars';
import { InsightsPanel } from '../components/insights/InsightsPanel';
import { DailyPage } from '../components/insights/DailyPage';
import { JarChart } from '../components/insights/JarChart';
import { GoalOnBrand } from '../components/insights/TotalRaisedCard';
import { CopyJarLink } from '../components/insights/friendsShared';
import { OwnJarEditors, type OwnJarEditor } from '../components/ownJars/OwnJarEditors';
import { OwnJarsRenewStatus } from '../components/ownJars/OwnJarsRenewStatus';
import { ArrowLeftIcon, ArrowRightIcon, LinkIcon, RefreshIcon, SpinnerIcon } from '../icons';

const GROWTH_DAYS = 7;

/** Step 2 for one of the user's friendly jars, laid out like a main jar's. Monobank tells only its amount,
 * so without donations it is the total, how it grew and the fundraiser it feeds; with donations typed in
 * or from a statement it has the same charts, days and donors a main jar does. */
export function OwnJarInsightsPage({ jar }: { jar: OwnJar }) {
  const { t } = useTranslation('insights');
  const { t: tU } = useTranslation('upload');
  const { state, dispatch, handleReset } = useAppContext();
  const [editor, setEditor] = useState<OwnJarEditor | null>(null);
  const [now] = useState(() => Date.now());
  const update = useCallback((next: OwnJar) => dispatch({ type: 'OWN_JAR_UPDATED', payload: next }), [dispatch]);
  const jars = useMemo(() => [jar], [jar]);
  const onRead = useCallback((read: OwnJar[]) => read.forEach(update), [update]);
  const renew = useOwnJarsRenew(jars, onRead, { auto: true });

  // the donations' numbers, when there are any; read again when the user's own names change
  const namesVersion = useOwnNamesVersion();
  const told = useMemo(() => {
    if (ownJarDonationCount(jar) === 0) return null;
    const { donations, withdrawals, currentBalance } = normalizeDonations(jar.statement!);
    const aggregates = aggregateDonations(donations, withdrawals, currentBalance);
    // the rest of the money, on the days the app read it from Monobank
    const days = untoldDays(jar);
    return { donations, withdrawals, aggregates, days, all: aggregateWithDays(donations, withdrawals, currentBalance, days), insights: generateInsights(aggregates, t), comments: analyzeComments(donations) };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- namesVersion: the donors are read with the names
  }, [jar, t, namesVersion]);

  if (told && state.app.insightsView === 'daily') {
    return <DailyPage aggregates={told.all} donations={told.donations} withdrawals={told.withdrawals} extra={told.days} />;
  }

  const untold = told ? untoldAmount(jar) : 0;
  const hero = (
    <JarTotalCard
      jar={jar}
      now={now}
      renew={renew}
      donations={told && `${t('donationsCount', { count: told.aggregates.donationCount })} ${t('duration', { count: getCampaignDuration(told.aggregates) })}`}
    />
  );
  const done = jar.closed || (goalPct(jar.raised, jar.target) ?? 0) >= 100;
  const about = (
    <>
      <OwnJarsRenewStatus renew={renew} />
      {done && (
        <Card title={jar.closed ? tU('ownJars.doneClosed') : tU('ownJars.doneGoal')} action={tU('ownJars.toArchive')} onAction={() => setEditor('archive')}>
          <p className="text-sm text-gray-600">{tU('ownJars.doneText')}</p>
        </Card>
      )}
      <MainJarCard jar={jar} onEdit={() => setEditor('items')} />
    </>
  );

  return (
    <div>
      <div className="flex justify-between gap-3">
        <h2 className="text-2xl font-bold text-gray-900">{t('ownJar.title')}</h2>
        <div className="flex shrink-0 items-center gap-2">
          <button
            onClick={handleReset}
            className="flex shrink-0 items-center gap-2 whitespace-nowrap text-sm font-medium text-gray-500 hover:text-gray-800
                       bg-white border border-gray-200 rounded-lg px-3 py-2 shadow-sm
                       hover:border-gray-300 transition-all"
          >
            <ArrowLeftIcon className="w-4 h-4" />
            {t('backButton')}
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
      {/* on a line of its own: next to the buttons a phone has no room for a name */}
      <div className="mt-2 mb-6 flex flex-wrap items-center gap-x-2 gap-y-1">
        <p className="min-w-0 text-sm text-gray-600 [overflow-wrap:anywhere]">{jar.name || '—'}</p>
        {jar.shortId ? (
          <CopyJarLink shortId={jar.shortId} />
        ) : (
          <button onClick={() => setEditor('link')} className="inline-flex items-center gap-1 rounded-full px-2 py-1 text-xs font-medium text-indigo-600 hover:bg-indigo-50 transition-colors">
            <LinkIcon className="w-3.5 h-3.5" />
            {tU('ownJars.addLink')}
          </button>
        )}
      </div>

      {told ? (
        <InsightsPanel
          insights={told.insights}
          aggregates={told.all}
          untold={told.days}
          commentInsights={told.comments}
          hero={
            <>
              {hero}
              {about}
              {untold > 0 && (
                <Card title={t('ownJar.partTitle')} action={tU('ownJars.donationsEdit')} onAction={() => setEditor('donations')}>
                  <p className="text-sm text-gray-600">{t('ownJar.part', { told: fmtUah(jar.raised - untold), raised: fmtUah(jar.raised) })}</p>
                </Card>
              )}
              <Card title={t('jarChart.titleRaised')}>
                <JarChart friend={withStatementHistory(jar, now)} now={now} bars="none" />
              </Card>
            </>
          }
        />
      ) : (
        <div className="space-y-4 lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-6 lg:items-start">
          <div className="space-y-4">
            {hero}
            <Card title={t('jarChart.titleRaised')}>
              <JarChart friend={jar} now={now} bars="grey" />
            </Card>
          </div>
          <div className="space-y-4">
            {about}
            <Card title={t('ownJar.noDonationsTitle')} action={tU('ownJars.donations')} onAction={() => setEditor('donations')}>
              <p className="text-sm text-gray-600">{t('ownJar.noDonations')}</p>
            </Card>
          </div>
        </div>
      )}

      {editor && <OwnJarEditors jar={jar} editor={editor} onChange={update} onArchived={handleReset} onClose={() => setEditor(null)} />}
    </div>
  );
}

/** A white card with its title, and its one action on the same line. */
function Card({ title, action, onAction, children }: { title: string; action?: string; onAction?: () => void; children: ReactNode }) {
  return (
    <section className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h3 className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{title}</h3>
        {action && (
          <button onClick={onAction} className="shrink-0 text-xs font-medium text-indigo-600 hover:text-indigo-800 transition-colors">
            {action}
          </button>
        )}
      </div>
      {children}
    </section>
  );
}

/** The jar's amount against its goal, how fast it grows, and «Оновити». */
function JarTotalCard({ jar, now, renew, donations }: { jar: OwnJar; now: number; renew: OwnJarsRenew; donations: string | null }) {
  const { t } = useTranslation('insights');
  const { t: tU } = useTranslation('upload');
  const known = useMemo(() => withStatementHistory(jar, now), [jar, now]);
  const g = growth(known, GROWTH_DAYS, now);
  const eta = jar.closed ? null : forecast(known, now);
  const pace = [
    g && g.delta > 0 && tU('ownJars.growth', { amount: fmtUah(g.delta), when: new Date(g.since).toLocaleDateString('uk-UA', { day: '2-digit', month: '2-digit' }) }),
    eta && tU('ownJars.eta', { date: new Date(eta).toLocaleDateString('uk-UA') }),
  ].filter(Boolean);
  return (
    <div className="bg-brand rounded-2xl p-6 text-white">
      <div className="flex items-start justify-between gap-3 mb-1">
        <p className="text-indigo-200 text-sm font-medium">{t('totalAmount')}</p>
        {renew.available && (
          <button
            onClick={renew.renewing ? renew.stop : renew.renew}
            className="-mt-1 shrink-0 flex items-center gap-1.5 rounded-full bg-white/15 hover:bg-white/25 px-3 py-1.5 text-xs font-semibold transition-colors"
          >
            {renew.renewing ? <SpinnerIcon className="w-3.5 h-3.5 animate-spin" /> : <RefreshIcon className="w-3.5 h-3.5" />}
            {renew.renewing ? t('renew.stop') : t('renew.button')}
          </button>
        )}
      </div>
      <p className="text-4xl font-bold tracking-tight">{fmtUah(jar.raised)} ₴</p>
      {donations && <p className="mt-2 text-indigo-200 text-sm">{donations} 💙💛</p>}
      <GoalOnBrand raised={jar.raised} goal={jar.target} />
      {pace.length > 0 && <p className="mt-2 text-sm text-indigo-100">{pace.join(' · ')}</p>}
      {(jar.closed || jar.syncedAt) && (
        <p className="mt-3 pt-3 border-t border-white/15 text-xs text-indigo-100">
          {jar.closed ? tU('ownJars.doneClosed') : `🔄 ${t('renew.syncedAt', { when: formatWhen(jar.syncedAt!) })}`}
        </p>
      )}
    </div>
  );
}

/** The fundraiser this jar helps: what it has raised, what it buys, and which part of that is this jar's. */
function MainJarCard({ jar, onEdit }: { jar: OwnJar; onEdit: () => void }) {
  const { t } = useTranslation('upload');
  const { t: tItems } = useTranslation('items');
  const { main } = jar;
  const mainPct = main ? goalPct(main.raised ?? 0, main.goal) : null;
  const kindName = (k: CollectItemKind) => tItems(`kinds.${k}`);
  const list = cleanItems(jar.mainItems ?? []).map((i) => listName(i, kindName));
  const part = ownJarPart(jar, jar.target);
  return (
    <Card title={t('ownJars.mainCard')} action={list.length > 0 ? tItems('ownJar.edit') : `+ ${tItems('ownJar.add')}`} onAction={onEdit}>
      <div className="space-y-3 text-sm text-gray-600">
        {main &&
          (main.title ? (
            <div>
              <p className="font-semibold text-gray-900 [overflow-wrap:anywhere]">
                {main.title}
                {main.ownerName && <span className="font-normal text-gray-500"> · {main.ownerName}</span>}
              </p>
              {main.raised !== undefined && (
                <p className="mt-0.5">
                  {main.goal ? t('ownJars.mainRaisedOf', { raised: fmtUah(main.raised), goal: fmtUah(main.goal) }) : t('ownJars.mainRaised', { raised: fmtUah(main.raised) })}
                  {mainPct !== null && ` · ${mainPct}%`}
                  {main.closed && ` · ${t('ownJars.closed')}`}
                </p>
              )}
            </div>
          ) : (
            <p>{t('ownJars.mainUnknown')}</p>
          ))}
        {list.length > 0 ? (
          <dl className="space-y-1">
            <div>
              <dt className="inline">{tItems('ownJar.listLabel')}</dt>{' '}
              <dd className="inline font-semibold text-gray-900">
                {list.join(', ')}
                {mainHasOther(jar) && ` ${tItems('ownJar.andOther')}`}
              </dd>
            </div>
            {part && (
              <div>
                <dt className="inline">{tItems('ownJar.mineLabel')}</dt>{' '}
                <dd className="inline">
                  <span className="font-semibold text-gray-900">
                    {itemName(part.item, kindName)}
                    {part.item.qty > 1 && ` × ${part.item.qty}`}
                  </span>
                  {` · ${fmtUah(part.cost)} ₴`}
                  {part.share !== null && ` · ${part.share < 0.005 ? '<1' : Math.round(part.share * 100)}%`}
                </dd>
              </div>
            )}
          </dl>
        ) : (
          <p>{t('ownJars.itemsHint')}</p>
        )}
      </div>
    </Card>
  );
}
