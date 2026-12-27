import type { TemplateType } from '../types';

export interface TextFieldDef {
  key: string;
  multiline?: boolean;
}

// Standard footer fields for Progress-category templates:
// Зібрано / Типовий донат (median) / Найбільший
const FOOTER_FIELDS: TextFieldDef[] = [
  { key: 'statCollected' },
  { key: 'statMedian' },
  { key: 'statMax' },
];

export const TEMPLATE_TEXT_FIELDS: Record<TemplateType, TextFieldDef[]> = {
  progress: [
    { key: 'title' },
    { key: 'dateRange' },
    { key: 'collectedLabel' },
    { key: 'currencyLabel' },
    { key: 'goalLabel' },
    { key: 'friendsLabel' },
    ...FOOTER_FIELDS,
  ],
  'daily-activity': [
    { key: 'title' },
    { key: 'totalLabel' },
    { key: 'chartLabel' },
    { key: 'barsLabel' },
    { key: 'bestDayLabel' },
    { key: 'statDonations' },
    { key: 'statAverage' },
  ],
  'thank-you': [
    { key: 'title' },
    { key: 'amountLabel' },
    { key: 'message', multiline: true },
    { key: 'donorsLabel' },
    { key: 'branding' },
  ],
  milestone: [
    { key: 'title' },
    { key: 'achievedLabel' },
    { key: 'collectedLabel' },
    { key: 'goalLabel' },
    ...FOOTER_FIELDS,
  ],
  'top-donors': [
    { key: 'title' },
    { key: 'donationsLabel' },
    { key: 'totalDonorsLabel' },
  ],
  'top-donors-count': [
    { key: 'title' },
    { key: 'donationsLabel' },
    { key: 'totalDonorsLabel' },
  ],
  'donors-count': [
    { key: 'title' },
    { key: 'donorsLabel' },
    { key: 'anonymousLabel' },
    { key: 'avgLabel' },
    { key: 'maxLabel' },
    { key: 'totalLabel' },
    { key: 'smallLabel' },
    { key: 'mediumLabel' },
    { key: 'largeLabel' },
  ],
  urgency: [
    { key: 'title' },
    { key: 'remainingLabel' },
    { key: 'currencyLabel' },
    { key: 'collectedLabel' },
    { key: 'goalLabel' },
    ...FOOTER_FIELDS,
  ],
  'weekly-recap': [
    { key: 'title' },
    { key: 'thisWeekLabel' },
    { key: 'prevWeekLabel' },
    { key: 'bestDayLabel' },
    { key: 'donationsLabel' },
  ],
  speed: [
    { key: 'title' },
    { key: 'totalLabel' },
    { key: 'donationsLabel' },
    { key: 'peakLabel' },
    { key: 'hourlyLabel' },
  ],
  'funds-flow': [
    { key: 'title' },
    { key: 'dateRange' },
    { key: 'raisedLabel' },
    { key: 'currencyLabel' },
    { key: 'spentLabel' },
    { key: 'balanceLabel' },
    { key: 'refundsLabel' },
    { key: 'noWithdrawalsNote' },
    ...FOOTER_FIELDS,
  ],
  'final-report': [
    { key: 'title' },
    { key: 'currencyLabel' },
    { key: 'daysLabel' },
    { key: 'donationsLabel' },
    { key: 'bestDayLabel' },
    { key: 'spentLabel' },
    { key: 'balanceLabel' },
    { key: 'message', multiline: true },
    ...FOOTER_FIELDS,
  ],
  'concrete-ask': [
    { key: 'title' },
    { key: 'remainingLabel' },
    { key: 'unitAmount' },
    { key: 'donationsWord' },
    { key: 'closingLine' },
    ...FOOTER_FIELDS,
  ],
  'emoji-cloud': [
    { key: 'title' },
    { key: 'fromCommentsLabel' },
  ],
  comments: [
    { key: 'title' },
  ],
  // Multi-campaign templates (visible only with 2+ statements loaded)
  report: [
    { key: 'title' },
    { key: 'campaigns' },
    { key: 'donations' },
    { key: 'donors' },
    { key: 'topTitle' },
    { key: 'thanks', multiline: true },
  ],
  'campaigns-chart': [
    { key: 'title' },
  ],
  'donation-stats': [
    { key: 'title' },
    { key: 'heroLabel' },
    { key: 'modeLabel' },
    { key: 'meanLabel' },
    { key: 'maxLabel' },
    { key: 'minLabel' },
    { key: 'rangeLabel' },
    { key: 'sizesLabel' },
  ],
  'raffle-donors': [{ key: 'title' }, { key: 'prizeLabel' }, { key: 'heroLabel' }],
  'raffle-jars': [{ key: 'title' }, { key: 'prizeLabel' }, { key: 'heroLabel' }],
  'raffle-biggest': [{ key: 'title' }, { key: 'prizeLabel' }, { key: 'heroLabel' }, { key: 'tiedLabel' }, { key: 'randomLabel' }, { key: 'soloLabel' }],
  'items-progress': [
    { key: 'title' },
    { key: 'collectedLabel' },
    { key: 'ofLabel' },
    { key: 'doneLabel' },
    { key: 'otherLabel' },
    { key: 'andMoreLabel' },
    { key: 'leftLabel' },
    { key: 'donationsWord' },
    { key: 'reachedLabel' },
  ],
  'items-puzzle': [
    { key: 'title' },
    { key: 'collectedLabel' },
    { key: 'ofLabel' },
    { key: 'listLabel' },
    { key: 'andOtherLabel' },
    { key: 'pieceOfLabel' },
    { key: 'totalLabel' },
    { key: 'raisedWord' },
    { key: 'myGoalLabel' },
    { key: 'shareLabel' },
    { key: 'leftLabel' },
    { key: 'reachedLabel' },
  ],
  'friends-leaderboard': [
    { key: 'title' },
    { key: 'targetLabel' },
    { key: 'closedLabel' },
    { key: 'reachedLabel' },
    { key: 'totalLabel' },
  ],
  'friends-closed': [
    { key: 'title' },
    { key: 'heroLabel' },
    { key: 'targetLabel' },
    { key: 'reachedLabel' },
    { key: 'thanks', multiline: true },
  ],
  'friends-stats': [
    { key: 'title' },
    { key: 'heroLabel' },
    { key: 'jarsLabel' },
    { key: 'targetLabel' },
  ],
  'friendly-jar': [
    { key: 'title' },
    { key: 'collectedLabel' },
    { key: 'goalLabel' },
    { key: 'leftLabel' },
    { key: 'reachedLabel' },
    { key: 'mainLabel' },
    { key: 'mainRaisedLabel' },
  ],
  // a closed project's «Підсумок» cards
  'archive-journey': [{ key: 'title' }, { key: 'goalLabel' }, { key: 'currencyLabel' }, { key: 'milestonesLabel' }, { key: 'dayWord' }],
  'archive-supporters': [
    { key: 'title' },
    { key: 'donorsLabel' },
    { key: 'returningLabel' },
    { key: 'shareLabel' },
    { key: 'bandsLabel' },
    { key: 'smallLabel' },
    { key: 'mediumLabel' },
    { key: 'largeLabel' },
    { key: 'topLabel' },
  ],
  'year-months': [{ key: 'title' }, { key: 'totalLabel' }, { key: 'mainLabel' }, { key: 'friendlyLabel' }],
  'year-pace': [{ key: 'title' }, { key: 'typicalPaceLabel' }, { key: 'typicalLengthLabel' }, { key: 'perDayUnit' }],
  'archive-year': [
    { key: 'title' },
    { key: 'totalLabel' },
    { key: 'projectsLabel' },
    { key: 'donationsLabel' },
    { key: 'donorsLabel' },
    { key: 'friendsLabel' },
    { key: 'busiestLabel' },
    { key: 'biggestLabel' },
    { key: 'goalsLabel' },
    { key: 'thanks', multiline: true },
  ],
  'archive-numbers': [
    { key: 'title' },
    { key: 'totalLabel' },
    { key: 'daysLabel' },
    { key: 'donationsLabel' },
    { key: 'donorsLabel' },
    { key: 'bestDayLabel' },
    { key: 'medianLabel' },
    { key: 'streakLabel' },
  ],
};

export const TEMPLATE_SUPPORTS_DATE_RANGE: Record<TemplateType, boolean> = {
  progress: true,
  'daily-activity': true,
  'thank-you': false,
  milestone: true,
  'top-donors': true,
  'top-donors-count': true,
  'donors-count': true,
  urgency: true,
  'weekly-recap': true,
  speed: true,
  'funds-flow': false, // always shows the full campaign picture
  'final-report': false, // final report covers the whole campaign
  'concrete-ask': true,
  'emoji-cloud': false, // comment analysis runs on the full dataset
  comments: false,
  report: false,
  'campaigns-chart': false,
  'donation-stats': true,
  'raffle-donors': false, // a raffle has its own period
  'raffle-jars': false,
  'raffle-biggest': false,
  'items-progress': false, // what is bought is paid for by the whole fundraiser
  'items-puzzle': false, // a jar's total has no dates
  'friends-leaderboard': false, // helper totals cover the whole campaign
  'friends-closed': false,
  'friends-stats': false,
  'friendly-jar': false, // a jar's total has no dates
  'archive-journey': false, // a closed project is told whole
  'archive-supporters': false,
  'archive-numbers': false,
  'year-months': false, // a whole year
  'year-pace': false,
  'archive-year': false, // a whole year
};

export const TEMPLATE_REQUIRES_GOAL: Record<TemplateType, boolean> = {
  progress: false,
  'daily-activity': false,
  'thank-you': false,
  milestone: true,
  'top-donors': false,
  'top-donors-count': false,
  'donors-count': false,
  urgency: true,
  'weekly-recap': false,
  speed: false,
  'funds-flow': false,
  'final-report': false,
  'concrete-ask': true,
  'emoji-cloud': false,
  comments: false,
  report: false,
  'campaigns-chart': false,
  'donation-stats': false,
  'raffle-donors': false,
  'raffle-jars': false,
  'raffle-biggest': false,
  'items-progress': false, // the items' prices can stand in for a goal
  'items-puzzle': false,
  'friends-leaderboard': false,
  'friends-closed': false,
  'friends-stats': false,
  'friendly-jar': false,
  'archive-journey': false,
  'archive-supporters': false,
  'archive-numbers': false,
  'year-months': false,
  'year-pace': false,
  'archive-year': false,
};

// Stories are the primary sharing format for volunteers — every template
// opens as 9:16; the post 1:1 variant stays one click away in the editor.
export const TEMPLATE_DEFAULT_FORMAT: Record<TemplateType, 'post' | 'story'> = {
  progress: 'story',
  'daily-activity': 'story',
  'thank-you': 'story',
  milestone: 'story',
  'top-donors': 'story',
  'top-donors-count': 'story',
  'donors-count': 'story',
  urgency: 'story',
  'weekly-recap': 'story',
  speed: 'story',
  'funds-flow': 'story',
  'final-report': 'story',
  'concrete-ask': 'story',
  'emoji-cloud': 'story',
  comments: 'story',
  report: 'story',
  'campaigns-chart': 'story',
  'donation-stats': 'story',
  'raffle-donors': 'story',
  'raffle-jars': 'story',
  'raffle-biggest': 'story',
  'items-progress': 'story',
  'items-puzzle': 'story',
  'friends-leaderboard': 'story',
  'friends-closed': 'story',
  'friends-stats': 'story',
  'friendly-jar': 'story',
  'archive-journey': 'story',
  'archive-supporters': 'story',
  'archive-numbers': 'story',
  'year-months': 'story',
  'year-pace': 'story',
  'archive-year': 'story',
};

// Elements the tap-to-remove editor can hide, per template. `id` matches the
// data-element="id" attribute in the card markup and is also the key stored
// in CardState.hiddenElements. `storyOnly` hides the entry itself in post
// format (the element doesn't render there at all, e.g. Daily Activity's
// bars chart).
export interface RemovableElement {
  id: string;
  labelKey: string;
  storyOnly?: boolean;
}

const GLOW: RemovableElement = { id: 'glow', labelKey: 'layout.glow' };
const HEADER: RemovableElement = { id: 'header', labelKey: 'layout.header' };
const FOOTER: RemovableElement = { id: 'footer', labelKey: 'layout.footer' };
const UA_FLAG: RemovableElement = { id: 'uaflag', labelKey: 'layout.UAFlag' };
const el = (id: string, labelKey: string, storyOnly?: boolean): RemovableElement => ({ id, labelKey, storyOnly });

export const TEMPLATE_REMOVABLE_ELEMENTS: Record<TemplateType, RemovableElement[]> = {
  progress: [
    HEADER,
    el('hero', 'layout.hero'),
    el('friendsLine', 'layout.friendsLine'),
    el('progressBar', 'layout.progressBar'),
    FOOTER,
    UA_FLAG,
    GLOW,
  ],
  'daily-activity': [
    HEADER,
    el('total', 'layout.total'),
    el('chart', 'layout.chart'),
    el('bars', 'layout.bars', true),
    el('bestDay', 'layout.bestDay'),
    FOOTER,
    UA_FLAG,
    GLOW,
  ],
  'thank-you': [
    el('decorations', 'layout.decorations'),
    el('emojiLine', 'layout.emojiLine'),
    el('title', 'layout.title'),
    el('hero', 'layout.hero'),
    el('message', 'layout.message'),
    el('donorPill', 'layout.donorPill'),
    el('branding', 'layout.branding'),
    UA_FLAG,
    GLOW,
  ],
  milestone: [
    HEADER,
    el('hero', 'layout.hero'),
    el('achievedLabel', 'layout.achievedLabel'),
    el('progressBar', 'layout.progressBar'),
    el('collectedGoalLine', 'layout.collectedGoalLine'),
    FOOTER,
    UA_FLAG,
    GLOW,
  ],
  'donors-count': [
    HEADER,
    el('hero', 'layout.hero'),
    el('anonymousLine', 'layout.anonymousLine'),
    el('statsRow', 'layout.statsRow'),
    el('distribution', 'layout.distribution'),
    UA_FLAG,
    GLOW,
  ],
  urgency: [
    HEADER,
    el('hero', 'layout.hero'),
    el('progressBar', 'layout.progressBar'),
    FOOTER,
    UA_FLAG,
    GLOW,
  ],
  'top-donors': [HEADER, el('list', 'layout.list'), FOOTER, UA_FLAG, GLOW],
  'top-donors-count': [HEADER, el('list', 'layout.list'), FOOTER, UA_FLAG, GLOW],
  'weekly-recap': [
    HEADER,
    el('weekTotal', 'layout.weekTotal'),
    el('chart', 'layout.chart'),
    el('bestDay', 'layout.bestDay'),
    FOOTER,
    UA_FLAG,
    GLOW,
  ],
  speed: [
    HEADER,
    el('statsRow', 'layout.statsRow'),
    el('hourly', 'layout.hourly'),
    el('peak', 'layout.peak'),
    el('footer', 'layout.footer', true),
    UA_FLAG,
    GLOW,
  ],
  'funds-flow': [
    HEADER,
    el('hero', 'layout.hero'),
    el('flowBar', 'layout.flowBar'),
    el('breakdown', 'layout.breakdown'),
    FOOTER,
    UA_FLAG,
    GLOW,
  ],
  'final-report': [
    HEADER,
    el('hero', 'layout.hero'),
    el('statsGrid', 'layout.statsGrid'),
    el('fundsFlowLine', 'layout.fundsFlowLine'),
    el('thankYouMessage', 'layout.thankYouMessage'),
    FOOTER,
    UA_FLAG,
    GLOW,
  ],
  'concrete-ask': [
    HEADER,
    el('hero', 'layout.hero'),
    el('progressBar', 'layout.progressBar'),
    FOOTER,
    UA_FLAG,
    GLOW,
  ],
  'emoji-cloud': [
    el('title', 'layout.title'),
    el('cloud', 'layout.cloud'),
    el('sourceLine', 'layout.sourceLine'),
    UA_FLAG,
    GLOW,
  ],
  comments: [el('title', 'layout.title'), el('quotes', 'layout.quotes'), UA_FLAG, GLOW],
  report: [
    HEADER,
    el('report-hero', 'layout.reportHero'),
    el('report-stats', 'layout.reportStats'),
    el('report-top', 'layout.reportTop'),
    el('thanksLine', 'layout.thanksLine'),
    UA_FLAG,
    GLOW,
  ],
  'campaigns-chart': [
    HEADER,
    el('chart', 'layout.chart'),
    el('legend', 'layout.legend'),
    UA_FLAG,
    GLOW,
  ],
  'raffle-donors': [HEADER, el('prize', 'layout.rafflePrize'), el('hero', 'layout.hero'), el('condition', 'layout.raffleCondition'), UA_FLAG, GLOW],
  'raffle-jars': [HEADER, el('prize', 'layout.rafflePrize'), el('hero', 'layout.hero'), el('condition', 'layout.raffleCondition'), UA_FLAG, GLOW],
  'raffle-biggest': [HEADER, el('prize', 'layout.rafflePrize'), el('hero', 'layout.hero'), el('competition', 'layout.raffleCompetition'), el('condition', 'layout.raffleCondition'), UA_FLAG, GLOW],
  'items-progress': [HEADER, el('hero', 'layout.hero'), el('art', 'layout.itemsArt'), el('captions', 'layout.itemsCaptions'), el('ask', 'layout.itemsAsk'), UA_FLAG, GLOW],
  'items-puzzle': [HEADER, el('hero', 'layout.hero'), el('list', 'layout.puzzleList'), el('art', 'layout.itemsArt'), el('piece', 'layout.puzzlePiece'), el('ask', 'layout.itemsAsk'), UA_FLAG, GLOW],
  'donation-stats': [
    HEADER,
    el('hero', 'layout.hero'),
    el('stats', 'layout.donationStats'),
    el('range', 'layout.donationRange'),
    el('sizes', 'layout.donationSizes'),
    UA_FLAG,
    GLOW,
  ],
  'friends-leaderboard': [
    HEADER,
    el('list', 'layout.friendsList'),
    el('reachedLine', 'layout.friendsReached'),
    el('totalLine', 'layout.friendsTotal'),
    UA_FLAG,
    GLOW,
  ],
  'friends-closed': [
    HEADER,
    el('hero', 'layout.friendsClosedHero'),
    el('list', 'layout.friendsList'),
    el('reachedLine', 'layout.friendsReached'),
    el('thanks', 'layout.thanksLine'),
    UA_FLAG,
    GLOW,
  ],
  'friends-stats': [
    HEADER,
    el('hero', 'layout.hero'),
    el('targetBar', 'layout.friendsTargetBar'),
    el('stats', 'layout.friendsStats'),
    UA_FLAG,
    GLOW,
  ],
  'friendly-jar': [
    HEADER,
    el('hero', 'layout.hero'),
    el('progressBar', 'layout.progressBar'),
    el('mainJar', 'layout.mainJar'),
    UA_FLAG,
    GLOW,
  ],
  'archive-journey': [HEADER, el('hero', 'layout.hero'), el('chart', 'layout.chart'), el('milestones', 'layout.milestones'), UA_FLAG, GLOW],
  'archive-supporters': [HEADER, el('hero', 'layout.supportersHero'), el('bands', 'layout.bands'), el('top', 'layout.topDonors'), UA_FLAG, GLOW],
  'archive-numbers': [HEADER, el('hero', 'layout.hero'), el('grid', 'layout.numbersGrid'), UA_FLAG, GLOW],
  'year-months': [HEADER, el('hero', 'layout.hero'), el('chart', 'layout.yearMonths'), el('quarters', 'layout.quarters'), UA_FLAG, GLOW],
  'year-pace': [HEADER, el('typical', 'layout.typicalPace'), el('list', 'layout.paceList'), UA_FLAG, GLOW],
  'archive-year': [
    HEADER,
    el('hero', 'layout.hero'),
    el('stats', 'layout.yearStats'),
    el('months', 'layout.yearMonths'),
    el('highlights', 'layout.yearHighlights'),
    el('thanks', 'layout.thanksLine', true),
    UA_FLAG,
    GLOW,
  ],
};

// Gallery categories — also used by the editor's "add template" picker
export interface TemplateGroup {
  id: string;
  labelKey: string; // key in the gallery namespace
  icon: string;
  ids: TemplateType[];
}

export const OWN_JAR_GROUP = 'own-jar';
export const SUMMARY_GROUP = 'summary';
export const YEAR_GROUP = 'year';

/** The «Підсумок» set, offered only for a closed project's cards — they lead its gallery. */
export const SUMMARY_TEMPLATES: TemplateType[] = ['final-report', 'archive-journey', 'archive-numbers', 'archive-supporters', 'friends-leaderboard', 'funds-flow'];
/** A year of the archive: its own card first, then the reports across its projects and the cards that
 * read well for many projects at once. */
export const YEAR_TEMPLATES: TemplateType[] = ['archive-year', 'year-months', 'year-pace', 'report', 'archive-numbers', 'archive-supporters'];
const ARCHIVE_ONLY: TemplateType[] = ['archive-journey', 'archive-supporters', 'archive-numbers', 'archive-year', 'year-months', 'year-pace'];
/** A year's own cards: «Мій рік» and the two that tell the year by month and by pace. */
const YEAR_ONLY: TemplateType[] = ['archive-year', 'year-months', 'year-pace'];
/** One project's wrap-up: for a closed project, not for a year of them. */
const ONE_PROJECT: TemplateType[] = ['final-report', 'archive-journey', 'funds-flow', 'progress', 'milestone', 'items-progress'];
/** For a year, «Як надходили гроші» and «Темп зборів» tell what «Активність за днями» would, better. */
const NOT_FOR_YEAR: TemplateType[] = ['daily-activity'];
/** Calls to give that make no sense once a project is closed, and «Динаміка зборів», whose curves the year's
 * own card and the analytics already tell better for closed projects. */
const NOT_FOR_ARCHIVE: TemplateType[] = ['urgency', 'concrete-ask', 'weekly-recap', 'campaigns-chart'];

export const TEMPLATE_GROUPS: TemplateGroup[] = [
  { id: 'progress', labelKey: 'groups.progress', icon: '📊', ids: ['progress', 'milestone', 'urgency', 'concrete-ask', 'funds-flow', 'final-report'] },
  { id: 'items',    labelKey: 'groups.items',    icon: '🛻', ids: ['items-progress', 'items-puzzle'] },
  { id: 'activity', labelKey: 'groups.activity', icon: '📈', ids: ['daily-activity', 'weekly-recap', 'speed', 'donation-stats'] },
  { id: 'people',   labelKey: 'groups.people',   icon: '🫂', ids: ['thank-you', 'donors-count', 'top-donors', 'top-donors-count', 'emoji-cloud', 'comments'] },
  { id: 'friends',  labelKey: 'groups.friends',  icon: '🤝', ids: ['friends-leaderboard', 'friends-closed', 'friends-stats'] },
  { id: 'raffles',  labelKey: 'groups.raffles',  icon: '🎁', ids: ['raffle-donors', 'raffle-jars', 'raffle-biggest'] },
  { id: 'reports',  labelKey: 'groups.reports',  icon: '🗓️', ids: ['report', 'campaigns-chart'] },
  { id: OWN_JAR_GROUP, labelKey: 'groups.ownJar', icon: '🫙', ids: ['friendly-jar'] },
];

const SUMMARY: TemplateGroup = { id: SUMMARY_GROUP, labelKey: 'groups.summary', icon: '🏁', ids: SUMMARY_TEMPLATES };
const YEAR: TemplateGroup = { id: YEAR_GROUP, labelKey: 'groups.year', icon: '🗓️', ids: YEAR_TEMPLATES };
const without = (ids: TemplateType[]) => (g: TemplateGroup) => ({ ...g, ids: g.ids.filter((id) => !ids.includes(id)) });

/** Whose cards these are: a project's, one of the user's friendly jars', a closed project's, or a year of the archive's. */
export type CardsMode = 'project' | 'ownJar' | 'archive' | 'year';
export const cardsModeOf = (app: { ownJar?: unknown; archivedCards?: unknown; yearRecap?: unknown }): CardsMode =>
  app.ownJar ? 'ownJar' : app.yearRecap ? 'year' : app.archivedCards ? 'archive' : 'project';

/** What a card for one of the user's friendly jars can show: there are only the jar's total and goal,
 * no donations, so only these templates (and the footer-less versions of them) make sense. */
export const OWN_JAR_TEMPLATES: TemplateType[] = ['friendly-jar', 'items-puzzle', 'progress', 'milestone', 'urgency', 'concrete-ask'];

/** What several jars can show when none of them has donations, only amounts (friendly jars compared with
 * each other). */
export const AMOUNTS_ONLY_TEMPLATES: TemplateType[] = ['campaigns-chart', 'year-months', 'year-pace', 'progress', 'milestone', 'urgency', 'concrete-ask'];

/** The gallery's groups in the order to show them: a friendly jar's own card leads for a jar; a closed
 * project gets «Підсумок» first (and those cards aren't repeated in the other groups). */
export function groupsFor(mode: CardsMode): TemplateGroup[] {
  if (mode === 'ownJar') return [...TEMPLATE_GROUPS].sort((a, b) => Number(b.id === OWN_JAR_GROUP) - Number(a.id === OWN_JAR_GROUP));
  if (mode === 'archive') return [SUMMARY, ...TEMPLATE_GROUPS.map(without(SUMMARY_TEMPLATES))];
  if (mode === 'year') return [YEAR, ...TEMPLATE_GROUPS.map(without(YEAR_TEMPLATES))];
  return TEMPLATE_GROUPS;
}

/** Whether a template is offered: a friendly jar's cards get only OWN_JAR_TEMPLATES, a project never gets
 * the friendly-jar ones (its card and the puzzle), the «Підсумок» cards are a closed project's alone, a closed project gets no calls
 * to give, and a year gets its own card plus what reads well across many projects. */
export function offeredFor(id: TemplateType, mode: CardsMode): boolean {
  if (mode === 'ownJar') return OWN_JAR_TEMPLATES.includes(id);
  if (id === 'friendly-jar' || id === 'items-puzzle') return false;
  if (mode === 'year') return !NOT_FOR_ARCHIVE.includes(id) && !ONE_PROJECT.includes(id) && !NOT_FOR_YEAR.includes(id) && (!ARCHIVE_ONLY.includes(id) || YEAR_TEMPLATES.includes(id));
  if (YEAR_ONLY.includes(id)) return false;
  if (mode === 'archive') return !NOT_FOR_ARCHIVE.includes(id);
  return !ARCHIVE_ONLY.includes(id);
}
