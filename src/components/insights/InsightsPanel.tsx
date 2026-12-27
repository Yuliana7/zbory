import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import type { Insight, Aggregates, CommentInsights, RepeatDonor, CampaignDataset, FriendJar } from '../../types';
import { useAppContext } from '../../context/AppContext';
import type { RenewAll } from '../../hooks/useRenewAll';
import { formatCurrency } from '../../utils/dataAggregator';
import type { DayAmount } from '../../utils/dailyBreakdown';
import { CampaignCharts } from './CampaignCharts';
import { CumulativeChart } from './CumulativeChart';
import { FriendsChart } from './FriendsChart';
import { RafflesCard } from './RafflesCard';
import { ItemsCard } from './ItemsCard';
import { TotalRaisedCard } from './TotalRaisedCard';
import { OwnNameLine } from './OwnNameSheet';

interface InsightsPanelProps {
  insights: Insight[];
  aggregates: Aggregates;
  commentInsights: CommentInsights | null;
  // Multi-jar "Разом" view only — powers the always-visible chart (top of page)
  // and lets the donor lists below show "у N зборах" per identity.
  campaignDatasets?: CampaignDataset[] | null;
  // Helper jars of the main campaign — shown under the hero total; omit for a per-jar view
  friends?: FriendJar[];
  /** renews the open project; not needed with a `hero` of one's own */
  renew?: RenewAll;
  /** the goal the total is shown against */
  goal?: number;
  /** what stands in for the total card, and anything that goes right under it (a friendly jar's page) */
  hero?: ReactNode;
  /** money in the totals with no donations behind it, by day */
  untold?: DayAmount[];
  /** leave out the insight cards (typical donation, best day, time of day, duration): a year of the
   * archive, whose friendly jars may have no donations behind their money */
  hideInsightCards?: boolean;
  /** a year of the archive: «Витрачено» and «На рахунку» come only from the main jars' statements read with
   * the token, and its last 30 days say nothing about a year, so the money-out stats and the day chart go */
  archiveYear?: boolean;
  /** a year of the archive, all together: its money by month and quarter, in place of the jars' lines by campaign day */
  yearChart?: ReactNode;
}

export function InsightsPanel({ insights, aggregates, commentInsights, campaignDatasets, friends, renew, goal, hero, untold, hideInsightCards, archiveYear, yearChart }: InsightsPanelProps) {
  const { t } = useTranslation('insights');

  const msPerDay = 1000 * 60 * 60 * 24;
  const firstDay = new Date(
    aggregates.firstDate.getFullYear(),
    aggregates.firstDate.getMonth(),
    aggregates.firstDate.getDate(),
  );
  const lastDay = new Date(
    aggregates.lastDate.getFullYear(),
    aggregates.lastDate.getMonth(),
    aggregates.lastDate.getDate(),
  );
  const duration = Math.round((lastDay.getTime() - firstDay.getTime()) / msPerDay) + 1;

  const { state, handleTemplateSelect, dispatch } = useAppContext();
  const hasAudience = !!commentInsights && (commentInsights.hasEnoughComments || commentInsights.topDonorsBySum.length > 0);
  // How much of the jar the loyal and the biggest donors carry: the people behind the total
  const sumOf = (list: RepeatDonor[]) => list.reduce((sum, d) => sum + d.totalAmount, 0);
  const pctOfTotal = (amount: number) => (aggregates.totalAmount > 0 ? Math.round((amount / aggregates.totalAmount) * 100) : 0);

  return (
    <div className={`space-y-4 ${hasAudience ? 'lg:space-y-0 lg:grid lg:grid-cols-2 lg:gap-6 lg:items-start' : ''}`}>
      {/* Left column: hero, charts, insight cards */}
      <div className="space-y-4">
        {/* Hero stat */}
        {hero ?? (renew && <TotalRaisedCard aggregates={aggregates} duration={duration} goal={goal} renew={renew} />)}

        {friends && renew && <FriendsChart friends={friends} totalAmount={aggregates.totalAmount} renew={renew} />}

        {friends && !campaignDatasets && <ItemsCard />}
        {friends && !campaignDatasets && <RafflesCard />}

        {/* Comparing jars by campaign day has no place on the calendar of the day-by-day page,
            so it stays here; a single jar's all-time line lives on that page. */}
        {yearChart}
        {!yearChart && duration > 1 && (campaignDatasets?.length ?? 0) >= 2 && (
          <CumulativeChart aggregates={aggregates} datasets={campaignDatasets ?? null} />
        )}

        {/* Charts section */}
        {!archiveYear && (
          <CampaignCharts aggregates={aggregates} untold={untold} onExpand={() => dispatch({ type: 'INSIGHTS_VIEW', payload: 'daily' })} />
        )}

        {/* Regular insight cards */}
        {!hideInsightCards && insights.slice(1).map((insight, i) => (
          <div
            key={i}
            className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm flex items-start gap-3"
          >
            <span className="text-2xl leading-none mt-0.5">{insight.icon}</span>
            <div className="min-w-0 flex-1">
              <p className="text-xs text-gray-500 font-medium uppercase tracking-wide">{insight.title}</p>
              {insight.value && (
                <p className="text-lg font-semibold text-gray-900 mt-0.5">{insight.value}</p>
              )}
              {insight.stats && (
                <div className="mt-2 space-y-1.5">
                  {insight.stats.map((stat, j) => (
                    <div key={j} className="flex items-baseline justify-between gap-3 text-sm">
                      <span className="text-gray-600">
                        {stat.icon} {stat.label}
                      </span>
                      <span className="font-semibold text-gray-900 tabular-nums shrink-0">{stat.value}</span>
                    </div>
                  ))}
                </div>
              )}
              {insight.description && (
                <p className={`text-xs text-gray-500 leading-relaxed ${insight.stats ? 'mt-2' : 'mt-0.5'}`}>
                  {insight.description}
                </p>
              )}
            </div>
          </div>
        ))}
      </div>

      {/* Right column: the audience */}
      <div className="space-y-4">
        {/* Comment analysis */}
        {commentInsights && hasAudience && (
          <div className="pt-2">
            <SectionDivider label={t('sections.comments')} color="purple" />
            <div className="space-y-3">

              {(commentInsights.repeatDonors.length > 0 || commentInsights.topDonorsBySum.length >= 3) && (
                <div className="bg-amber-50 rounded-xl p-4 border border-amber-200">
                  <p className="text-xs text-amber-700 font-semibold uppercase tracking-wide mb-2">{t('audience.title')}</p>
                  <ul className="space-y-1 text-sm text-amber-900">
                    {commentInsights.repeatDonors.length > 0 && (
                      <li>
                        🧡{' '}
                        {t('audience.repeat', {
                          count: commentInsights.repeatDonors.length,
                          pct: pctOfTotal(sumOf(commentInsights.repeatDonors)),
                        })}
                      </li>
                    )}
                    {commentInsights.topDonorsBySum.length >= 3 && (
                      <li>
                        💎 {t('audience.top3', { pct: pctOfTotal(sumOf(commentInsights.topDonorsBySum.slice(0, 3))) })}
                      </li>
                    )}
                  </ul>
                  {/* a friendly jar's cards are made from its amount and goal: there is no donors card */}
                  {!state.app.ownJar && <button
                    onClick={() => handleTemplateSelect('top-donors-count')}
                    className="mt-3 flex items-center gap-1.5 px-3 py-2 bg-white border border-amber-200 rounded-xl text-sm font-medium
                               text-gray-800 shadow-sm hover:border-amber-400 hover:shadow transition-all"
                  >
                    {t('audience.thank')}
                    <span className="text-amber-500 font-semibold">→</span>
                  </button>}
                  <OwnNameLine />
                </div>
              )}

              {commentInsights.topEmojis.length > 0 && (
                <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
                  <p className="text-xs text-gray-500 font-medium uppercase tracking-wide mb-3">
                    {t('comments.topEmojis')}
                  </p>
                  <div className="flex items-end gap-3 flex-wrap">
                    {commentInsights.topEmojis.map(({ emoji, count }, i) => (
                      <div key={i} className="flex flex-col items-center gap-1">
                        <span
                          className="leading-none"
                          style={{ fontSize: i === 0 ? '2rem' : i === 1 ? '1.6rem' : '1.25rem' }}
                        >
                          {emoji}
                        </span>
                        <span className="text-xs text-gray-500">{count}×</span>
                      </div>
                    ))}
                  </div>
                  <p className="mt-2 text-xs text-gray-400">
                    {t('comments.emojiUsageFrom', { count: commentInsights.totalWithComments })}
                  </p>
                </div>
              )}

              {commentInsights.repeatDonors.length > 0 && (
                <DonorListCard
                  title={t('comments.repeatDonors')}
                  subtitle={t('comments.repeatDonorsCount', { count: commentInsights.repeatDonors.length })}
                  donors={commentInsights.repeatDonors}
                  metric="count"
                  anonymousCount={aggregates.anonymousDonations}
                  t={t}
                />
              )}

              {commentInsights.topDonorsBySum.length > 0 && (
                <DonorListCard
                  title={t('comments.topDonorsBySum')}
                  donors={commentInsights.topDonorsBySum}
                  metric="sum"
                  t={t}
                />
              )}

              {commentInsights.communities.length > 0 && (
                <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
                  <p className="text-xs text-gray-500 font-medium uppercase tracking-wide mb-3">
                    {t('comments.communities')}
                  </p>
                  <p className="text-xs text-gray-500 mb-2">
                    {t('comments.communitiesCount', { count: commentInsights.communities.length })}
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {commentInsights.communities.map((c, i) => (
                      <span
                        key={i}
                        className="text-xs bg-indigo-50 text-indigo-700 border border-indigo-100 rounded-full px-2 py-0.5 font-medium"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              )}

            </div>
          </div>
        )}
      </div>
    </div>
  );
}

interface DonorListCardProps {
  title: string;
  subtitle?: string;
  donors: RepeatDonor[];
  metric: 'count' | 'sum';
  anonymousCount?: number;
  t: (key: string, opts?: Record<string, unknown>) => string;
}

/** Repeat/top-donor list — mirrors the TopDonorsCard template's rank+metric layout. */
function DonorListCard({ title, subtitle, donors, metric, anonymousCount, t }: DonorListCardProps) {
  return (
    <div className="bg-white rounded-xl p-4 border border-gray-100 shadow-sm">
      <p className="text-xs text-gray-500 font-medium uppercase tracking-wide mb-3">{title}</p>
      {subtitle && <p className="text-xs text-gray-500 mb-2">{subtitle}</p>}
      <div className="space-y-2">
        {donors.map(({ identity, count, totalAmount, campaignCount }, i) => (
          <div key={i} className="flex items-center justify-between gap-2">
            <span className="text-sm text-gray-800 truncate flex-1">{identity}</span>
            <div className="flex items-center gap-2 shrink-0">
              {campaignCount !== undefined && campaignCount >= 2 && (
                <span className="text-xs text-amber-600 font-medium">
                  {t('comments.inCampaigns', { count: campaignCount })}
                </span>
              )}
              <span className="text-xs text-gray-400">{count}×</span>
              <span className={`text-xs font-medium ${metric === 'sum' ? 'text-indigo-700' : 'text-gray-500'}`}>
                {formatCurrency(totalAmount)}
              </span>
            </div>
          </div>
        ))}
      </div>
      {!!anonymousCount && anonymousCount > 0 && (
        <p className="mt-3 pt-2 border-t border-gray-100 text-xs text-gray-400">
          {t('comments.anonymousExtra', { count: anonymousCount })}
        </p>
      )}
    </div>
  );
}

function SectionDivider({ label, color }: { label: string; color: 'amber' | 'purple' }) {
  const lineClass = color === 'amber' ? 'bg-amber-200' : 'bg-purple-200';
  const textClass = color === 'amber' ? 'text-amber-700' : 'text-purple-700';
  return (
    <div className="flex items-center gap-2 mb-3">
      <div className={`h-px flex-1 ${lineClass}`} />
      <p className={`text-xs font-semibold uppercase tracking-wider px-1 ${textClass}`}>{label}</p>
      <div className={`h-px flex-1 ${lineClass}`} />
    </div>
  );
}
