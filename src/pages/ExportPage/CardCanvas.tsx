import { useLayoutEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { TemplateType, Aggregates, CommentInsights, CardState, SharedStyle, FriendJar, Donation, OwnJar, Raffle, YearRecap, CollectItem, ItemsLayout } from '../../types';
import { ItemsProgressCard } from '../../components/templates/ItemsProgressCard';
import { ItemsPuzzleCard } from '../../components/templates/ItemsPuzzleCard';
import { FriendlyJarCard } from '../../components/templates/FriendlyJarCard';
import { CardFontContext, DEFAULT_FONT_ID, fontStack } from '../../utils/cardFonts';
import { ProgressCard } from '../../components/templates/ProgressCard';
import { DailyActivityCard } from '../../components/templates/DailyActivityCard';
import { ThankYouCard } from '../../components/templates/ThankYouCard';
import { MilestoneCard } from '../../components/templates/MilestoneCard';
import { DonorsCountCard } from '../../components/templates/DonorsCountCard';
import { UrgencyCard } from '../../components/templates/UrgencyCard';
import { TopDonorsCard } from '../../components/templates/TopDonorsCard';
import { WeeklyRecapCard } from '../../components/templates/WeeklyRecapCard';
import { SpeedCard } from '../../components/templates/SpeedCard';
import { DonationStatsCard } from '../../components/templates/DonationStatsCard';
import { FundsFlowCard } from '../../components/templates/FundsFlowCard';
import { FinalReportCard } from '../../components/templates/FinalReportCard';
import { ArchiveJourneyCard } from '../../components/templates/ArchiveJourneyCard';
import { ArchiveSupportersCard } from '../../components/templates/ArchiveSupportersCard';
import { ArchiveNumbersCard } from '../../components/templates/ArchiveNumbersCard';
import { ArchiveYearCard } from '../../components/templates/ArchiveYearCard';
import { ConcreteAskCard } from '../../components/templates/ConcreteAskCard';
import { EmojiCloudCard } from '../../components/templates/EmojiCloudCard';
import { CommentsCard, type SelectedComment } from '../../components/templates/CommentsCard';
import { FriendsLeaderboardCard } from '../../components/templates/FriendsLeaderboardCard';
import { FriendsClosedCard } from '../../components/templates/FriendsClosedCard';
import { FriendsStatsCard } from '../../components/templates/FriendsStatsCard';
import { RaffleCard } from '../../components/templates/RaffleCard';
import { raffleForCard } from '../../utils/raffles';
import { applyElementScales } from '../../utils/elementScale';
import { ReportCard } from '../../components/templates/ReportCard';
import { CampaignsChartCard } from '../../components/templates/CampaignsChartCard';
import { YearMonthsCard } from '../../components/templates/YearMonthsCard';
import { YearPaceCard } from '../../components/templates/YearPaceCard';
import { useYearCards } from '../../hooks/useYearCards';
import { paceGroupOf } from '../../utils/jarPace';
import { buildReport, datasetsToItems, type ReportPeriod } from '../../utils/campaignAnalytics';
import { FORMAT_DIMS, type Format } from '../../utils/exportStack';

// ─── Card canvas: background + template, the exact node captured for PNG ─────

interface CardCanvasProps {
  card: CardState;
  style: SharedStyle;
  aggregates: Aggregates;
  goal?: number;
  friends?: FriendJar[];
  raffles?: Raffle[];
  /** what the project buys («Що збираємо») */
  items?: CollectItem[];
  /** every donation of the project, whatever dates the card shows */
  donations?: Donation[];
  commentInsights: CommentInsights | null;
  crossItems: ReturnType<typeof datasetsToItems> | null;
  selectedComments: SelectedComment[];
  safeZonePad: boolean;
  templateRef: React.RefObject<HTMLDivElement>;
  exRef?: React.RefObject<HTMLDivElement>;
  /** Saved campaign name — used as the default "title" text (single-campaign only) */
  activeCampaignName?: string | null;
  /** set when the cards are for one of the user's friendly jars */
  ownJar?: OwnJar;
  /** set when the cards are for a year of the archive */
  yearRecap?: YearRecap;
}

export function CardCanvas({ card, style, aggregates, goal, friends, raffles, items, donations, commentInsights, crossItems, selectedComments, safeZonePad, templateRef, exRef, activeCampaignName, ownJar, yearRecap }: CardCanvasProps) {
  const dims = FORMAT_DIMS[card.format];
  // Image is rendered as a separate overlay (with filter/transform controls),
  // so the template itself gets 'transparent' when an image is active.
  const bgOverride = style.bgTransparent || style.bgImage ? 'transparent' : style.bgColor ?? undefined;
  const hidden = useMemo(() => new Set(card.hiddenElements), [card.hiddenElements]);

  // every render: an element that comes back, or a template that changes, needs its scale set again
  useLayoutEffect(() => applyElementScales(templateRef.current, card.elementScales));

  return (
    <div
      ref={exRef}
      style={{
        position: 'relative',
        width: dims.width,
        height: dims.height,
        overflow: 'hidden',
        // palette bg shows through semi-transparent image when opacity < 1
        background: style.bgImage ? style.palette.background : undefined,
        // the card sets its own font too; this one is what the PNG export reads to know which font to embed
        fontFamily: fontStack(style.fontId),
      }}
    >
      {style.bgImage && (
        <img
          src={style.bgImage}
          alt=""
          style={{
            position: 'absolute',
            inset: 0,
            width: '100%',
            height: '100%',
            objectFit: 'contain',
            transform: `translate(${style.bgOffsetX}%, ${style.bgOffsetY}%) scale(${style.bgZoom}) rotate(${style.bgRotate}deg)`,
            filter: `brightness(${style.bgBrightness})`,
            opacity: style.bgOpacity,
          }}
        />
      )}
      <CardFontContext.Provider value={style.fontId ?? DEFAULT_FONT_ID}>
        <TemplateRenderer
          templateId={card.templateId}
          templateRef={templateRef}
          aggregates={aggregates}
          goal={goal}
          // helper totals cover the whole campaign — meaningless next to a date-filtered total
          friends={card.dateFrom || card.dateTo ? undefined : friends}
          hiddenFriendIds={card.hiddenFriendIds}
          allFriends={friends}
          raffles={raffles}
          raffleId={card.raffleId}
          itemIds={card.itemIds}
          itemsLayout={card.itemsLayout}
          items={items}
          donations={donations}
          format={card.format}
          palette={style.palette}
          textOverrides={card.textOverrides}
          fontScale={style.fontScale}
          showRefunds={card.showRefunds}
          blurAmounts={!!card.blurAmounts}
          bgOverride={bgOverride}
          hidden={hidden}
          safeZonePad={safeZonePad}
          commentInsights={commentInsights}
          crossItems={crossItems}
          selectedComments={selectedComments}
          activeCampaignName={activeCampaignName}
          ownJar={ownJar}
          yearRecap={yearRecap}
        />
      </CardFontContext.Provider>
    </div>
  );
}

// ─── Template renderer ────────────────────────────────────────────────────────

interface RendererProps {
  templateId: TemplateType;
  templateRef: React.RefObject<HTMLDivElement>;
  aggregates: Aggregates;
  goal?: number;
  friends?: FriendJar[];
  hiddenFriendIds?: string[];
  allFriends?: FriendJar[];
  raffles?: Raffle[];
  raffleId?: string;
  itemIds?: string[];
  itemsLayout?: ItemsLayout;
  items?: CollectItem[];
  donations?: Donation[];
  format: Format;
  palette: SharedStyle['palette'];
  textOverrides: Record<string, string>;
  fontScale: number;
  showRefunds: boolean;
  blurAmounts: boolean;
  bgOverride?: string;
  hidden: Set<string>;
  safeZonePad?: boolean;
  commentInsights: CommentInsights | null;
  crossItems: ReturnType<typeof datasetsToItems> | null;
  selectedComments: SelectedComment[];
  activeCampaignName?: string | null;
  ownJar?: OwnJar;
  yearRecap?: YearRecap;
}

// Multi-campaign templates keep their own default title — a saved single
// campaign's name doesn't describe a combined report/comparison across jars.
const MULTI_CAMPAIGN_TEMPLATES = new Set<TemplateType>(['report', 'campaigns-chart', 'archive-year', 'year-months', 'year-pace']);

function TemplateRenderer({
  templateId,
  templateRef,
  aggregates,
  goal,
  friends,
  hiddenFriendIds,
  allFriends,
  raffles,
  raffleId,
  itemIds,
  itemsLayout,
  items,
  donations,
  format,
  palette,
  textOverrides,
  fontScale,
  showRefunds,
  blurAmounts,
  bgOverride,
  hidden,
  safeZonePad,
  commentInsights,
  crossItems,
  selectedComments,
  activeCampaignName,
  ownJar,
  yearRecap,
}: RendererProps) {
  // Default "title" to the saved campaign's name until the user sets their own
  // override for this card — never for multi-campaign templates. Checked with
  // `=== undefined` (not falsy) so a deliberately-cleared, blank title is kept.
  const effectiveTextOverrides =
    activeCampaignName && textOverrides.title === undefined && !MULTI_CAMPAIGN_TEMPLATES.has(templateId)
      ? { ...textOverrides, title: activeCampaignName }
      : textOverrides;
  const { t: tCamp } = useTranslation('campaigns');
  const year = useYearCards();
  // Report period rides in textOverrides (key 'periodKey') so it survives
  // card persistence and batch export without a new CardState field.
  const periodKey = textOverrides['periodKey'] ?? 'all';
  const period: ReportPeriod = useMemo(() => {
    const [kind, year, quarter] = periodKey.split('-');
    if (kind === 'y') return { kind: 'year', year: Number(year) };
    if (kind === 'q') return { kind: 'quarter', year: Number(year), quarter: Number(quarter) };
    return { kind: 'all' };
  }, [periodKey]);
  const report = useMemo(
    // a year of the archive: its own jars with no statement count in the report's jars and money
    () => (templateId === 'report' && crossItems ? buildReport(crossItems, period, yearRecap?.unstated) : null),
    [templateId, crossItems, period, yearRecap],
  );
  const periodLabel =
    period.kind === 'all'
      ? tCamp('report.labelAll')
      : period.kind === 'year'
        ? tCamp('report.labelYear', { year: period.year })
        : tCamp('report.labelQuarter', { quarter: period.quarter, year: period.year });

  const shared = { ref: templateRef, aggregates, format, palette, textOverrides: effectiveTextOverrides, fontScale, bgOverride, safeZonePad, hidden };
  switch (templateId) {
    case 'progress': return <ProgressCard {...shared} goal={goal} friends={friends} />;
    case 'daily-activity': return <DailyActivityCard {...shared} />;
    case 'thank-you': return <ThankYouCard {...shared} />;
    case 'milestone': return <MilestoneCard {...shared} goal={goal} />;
    case 'donors-count': return <DonorsCountCard {...shared} />;
    case 'urgency': return <UrgencyCard {...shared} goal={goal} />;
    case 'top-donors': return <TopDonorsCard {...shared} mode="sum" blurAmounts={blurAmounts} />;
    case 'top-donors-count': return <TopDonorsCard {...shared} mode="count" />;
    case 'weekly-recap': return <WeeklyRecapCard {...shared} />;
    case 'speed': return <SpeedCard {...shared} />;
    case 'donation-stats': return <DonationStatsCard {...shared} />;
    case 'raffle-donors': return <RaffleCard {...shared} kind="donors" raffle={raffleForCard(raffles, 'donors', raffleId)} donations={donations} />;
    case 'raffle-jars': return <RaffleCard {...shared} kind="jars" raffle={raffleForCard(raffles, 'jars', raffleId)} friends={allFriends} />;
    case 'raffle-biggest': return <RaffleCard {...shared} kind="biggest" raffle={raffleForCard(raffles, 'biggest', raffleId)} donations={donations} />;
    case 'items-progress': return <ItemsProgressCard {...shared} goal={goal} items={items} itemIds={itemIds} layout={itemsLayout} />;
    case 'items-puzzle': return ownJar ? <ItemsPuzzleCard {...shared} jar={ownJar} goal={goal} /> : null;
    case 'funds-flow': return <FundsFlowCard {...shared} showRefunds={showRefunds} />;
    case 'final-report': return <FinalReportCard {...shared} />;
    case 'concrete-ask': return <ConcreteAskCard {...shared} goal={goal} />;
    case 'emoji-cloud': return <EmojiCloudCard {...shared} commentInsights={commentInsights} />;
    case 'comments': return <CommentsCard {...shared} selectedComments={selectedComments} />;
    case 'friends-leaderboard': return <FriendsLeaderboardCard {...shared} friends={friends} hiddenFriendIds={hiddenFriendIds} />;
    case 'friends-closed': return <FriendsClosedCard {...shared} friends={friends} hiddenFriendIds={hiddenFriendIds} />;
    case 'friends-stats': return <FriendsStatsCard {...shared} friends={friends} />;
    case 'report': return report ? <ReportCard {...shared} report={report} periodLabel={periodLabel} /> : null;
    case 'campaigns-chart': return crossItems ? <CampaignsChartCard {...shared} items={crossItems} /> : null;
    case 'year-months': return year ? <YearMonthsCard {...shared} year={year.year} months={year.months} quarters={year.quarters} /> : null;
    // which jars are compared rides in textOverrides ('paceGroup'), like the report's period
    case 'year-pace': return year && year.pace.length >= 2 ? <YearPaceCard {...shared} year={year.year} rows={year.pace} group={paceGroupOf(year.pace, textOverrides['paceGroup'])} /> : null;
    case 'friendly-jar': return ownJar ? <FriendlyJarCard {...shared} jar={ownJar} goal={goal} /> : null;
    case 'archive-journey': return <ArchiveJourneyCard {...shared} goal={goal} />;
    case 'archive-supporters': return <ArchiveSupportersCard {...shared} donations={donations ?? []} blurAmounts={blurAmounts} />;
    case 'archive-numbers': return <ArchiveNumbersCard {...shared} donations={donations ?? []} />;
    case 'archive-year': return yearRecap ? <ArchiveYearCard {...shared} recap={yearRecap} /> : null;
    default: {
      // Exhaustiveness check: a new TemplateType that isn't handled above
      // fails the build here instead of silently rendering nothing.
      const _exhaustive: never = templateId;
      throw new Error(`Unhandled template: ${_exhaustive}`);
    }
  }
}
