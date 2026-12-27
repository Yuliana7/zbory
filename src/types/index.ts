// Core data types based on the CSV structure from Monobank Jar
export interface RawDonation {
  date: string; // "Дата та час операції" — clock text as in a Monobank CSV, always Kyiv time
  /** Unix time (seconds) of the operation — the source of truth for matching rows and for display */
  ts?: number;
  category: string; // "Категорія операції"
  amount: string; // "Сума"
  currency: string; // "Валюта"
  additionalInfo: string; // "Додаткова інформація" (often contains donor name)
  comment: string; // "Коментар до платежу"
  balance: string; // "Залишок"
  balanceCurrency: string; // "Валюта залишку"
}

// Normalized donation data
export interface Donation {
  timestamp: Date;
  amount: number;
  donor?: string;
  category: string;
  comment?: string;
}

// A partial withdrawal from the jar (Часткове зняття)
export interface Withdrawal {
  timestamp: Date;
  amount: number;
  destination?: string; // "На білу картку" etc.
  balanceAfter: number; // Залишок after this withdrawal
}

export type InsightsView = 'main' | 'friends' | 'daily';

export interface LastMerge {
  added: number;
  duplicates: number;
  timeShiftMinutes: number | null;
  suspectedOverlap: boolean;
  /** the rows before a doubtful merge, so it can be taken back */
  previousRows?: RawDonation[];
}

// The Monobank jar a campaign was imported from through the API. Only the id and
// title are kept — enough to offer "update from Monobank" later; never the token.
export interface MonobankJarRef {
  id: string;
  title: string;
  /** the short id of its share link: what a helper jar names as its main jar */
  shortId?: string;
}

/** What opening a saved campaign loaded — lets the caller continue straight into an action on it. */
export interface LoadedCampaign {
  rawData: RawDonation[];
  monobankJar?: MonobankJarRef;
}

// A helper ("friendly") jar linked to the main jar. Its money already arrives
// in the main jar's statement, unattributed — so this is attribution only and
// must never be added to any total.
export interface FriendJar {
  id: string;
  name: string;
  raised: number; // UAH
  /** what this helper set out to raise (UAH); progress is raised ÷ target and may pass 100% */
  target?: number;
  /** the helper's own jar, by Monobank's long id — lets «Оновити» read its amount, goal and status */
  jarId?: string;
  /** the id in the jar's share link (send.monobank.ua/jar/…), to pass on to people; Monobank reports it with every read */
  shortId?: string;
  /** the jar was closed (known only for linked jars): its numbers are final and the row is read-only */
  closed?: boolean;
  /** the short id of the main jar this one feeds, when it was added by its link */
  parentJar?: string;
  /** when the numbers or status last changed (ms) — «latest modified» ordering on the analytics page */
  updatedAt?: number;
  /** when the jar was last read from Monobank (ms) */
  syncedAt?: number;
  /** the amount over time, one point per day it changed — the API has no history, so the app keeps its own */
  history?: FriendSnapshot[];
}

/** The main jar a friendly jar feeds, as last read from Monobank. Only `shortId` is sure to be there:
 * the rest needs our lookup (for the long id) and a read, either of which can fail. */
export interface MainJarInfo {
  shortId: string;
  longId?: string;
  title?: string;
  ownerName?: string;
  raised?: number;
  goal?: number;
  closed?: boolean;
  syncedAt?: number;
}

/** A friendly jar the user runs for someone else's fundraiser. Monobank leaves these out of the
 * user's own statement, so they are tracked like a friend's jar: by link, total only, with the
 * app keeping its own history. `name` is the jar's title and `target` its goal. */
export interface OwnJar extends FriendJar {
  /** the jar's long id for the public read; empty for a jar known only through the user's token */
  jarId: string;
  /** the jar's id in the user's own client-info (the official API, with their token): one call reads all of them */
  monoId?: string;
  main?: MainJarInfo;
  addedAt: number;
  /** moved to the archive (ms): read-only from then on, filed under that year */
  archivedAt?: number;
  /** the jar's own statement, asked for from the bank's support (Monobank leaves friendly jars out of the
   * owner's): its donations, donors and dates. Kept with the jar, so backups carry it. */
  statement?: RawDonation[];
  /** when the statement was added (ms) */
  statementAddedAt?: number;
  /** with no goal set: whether the user said it reached its goal (unset = not said) */
  goalReached?: boolean;
  /** what the main fundraiser buys, as the user listed it, for the puzzle card */
  mainItems?: CollectItem[];
  /** the line of `mainItems` this jar helps pay for: the puzzle is cut from it (it needs a price) */
  mainItemId?: string;
  /** the list ends with «та інше»: the user didn't list everything */
  mainOther?: boolean;
  /** the main fundraiser's goal as the user gave it (prefilled from its public link), for the card's figures */
  mainGoal?: number;
}

/** What a fundraiser buys, from the app's small library of drawings (utils/collectItems.ts). */
export type CollectItemKind = 'pickup' | 'tyres' | 'drone' | 'ugv' | 'medevac' | 'repair' | 'medical' | 'laptop' | 'tablet' | 'generic';

/** How a «Що збираємо» card lays out its boxes: a 2×2 grid, or the first one big with the rest below it. */
export type ItemsLayout = 'grid' | 'hero';

/** One line of «Що збираємо»: a drawing, a name and how many. Without a price, the goal left after the
 * priced lines is shared equally by every unpriced unit. */
export interface CollectItem {
  id: string;
  /** the drawing: only a picture, the label says what it is */
  kind: CollectItemKind;
  /** what the card calls it («Аптечки IFAK для штурмової групи»); unset = the drawing's own name */
  label?: string;
  qty: number;
  /** what one unit costs, UAH */
  price?: number;
}

export type RaffleKind = 'donors' | 'jars' | 'biggest';

/** A prize raffled off by whoever runs the fundraiser. The app only shows who is in the running; the draw happens elsewhere. */
export interface Raffle {
  id: string;
  kind: RaffleKind;
  prize: string;
  /** the smallest single donation (donors) or amount raised (jars) that counts, UAH; none = anything counts */
  min?: number;
  /** the days counted, YYYY-MM-DD on the user's clock; none = the whole fundraiser. Jar amounts are totals, so jar raffles have no period. */
  from?: string;
  to?: string;
}

export interface FriendSnapshot {
  at: number; // ms
  raised: number; // UAH
}

// Aggregated statistics
export interface Aggregates {
  totalAmount: number; // gross donations (alias for totalRaised)
  totalRaised: number; // gross sum of all inbound donations
  donationCount: number;
  avgDonation: number;
  medianDonation: number;
  modeDonation: number; // most frequent exact amount
  p25Donation: number; // 25th percentile of donation amounts
  p75Donation: number; // 75th percentile of donation amounts
  minDonation: number;
  maxDonation: number;

  // Withdrawal / balance tracking (Option C)
  withdrawals: Withdrawal[];
  totalWithdrawn: number;
  currentBalance: number; // last Залишок from the raw CSV
  impliedRefunds: number; // max(0, totalRaised - totalWithdrawn - currentBalance)

  // Time-based aggregates
  byDay: Map<string, number>; // key: "YYYY-MM-DD", value: total amount
  byHour: Map<number, number>; // key: hour (0-23), value: count of donations
  byDate: Map<string, { amount: number; count: number }>; // key: "YYYY-MM-DD"

  // Cumulative data for charts
  cumulative: Array<{ date: string; total: number }>;

  // Date range
  firstDate: Date;
  lastDate: Date;

  // Distribution
  smallDonations: number; // < 100 UAH
  mediumDonations: number; // 100-1000 UAH
  largeDonations: number; // > 1000 UAH

  // Top donors by total amount
  topDonors: Array<{ name: string; amount: number; count: number }>;
  // Top donors by number of donations (frequent small donors matter too)
  topDonorsByCount: Array<{ name: string; amount: number; count: number }>;
  // Distinct named donors (deduped case-insensitively; anonymous markers excluded)
  uniqueDonors: number;
  // Donations without a usable donor name (empty or emoji-only, e.g. 🐈)
  anonymousDonations: number;
}

// ─── Stack editor state (shared with AppContext for in-session persistence) ──

import type { Palette } from '../utils/palettes';

// Visual style shared across a template series (a card may unlink and keep its own copy)
export interface SharedStyle {
  palette: Palette;
  bgImage: string | null;
  bgColor: string | null;
  bgTransparent: boolean;
  bgBrightness: number;
  bgOpacity: number;
  bgZoom: number;
  bgOffsetX: number;
  bgOffsetY: number;
  bgRotate: number;
  fontScale: number;
  /** id of the card font (utils/cardFonts); absent = Inter, so older saved styles are unchanged */
  fontId?: string | null;
  /** id of the saved theme this style was last applied from exactly; cleared by any manual edit */
  themeId?: string | null;
  /** the saved theme this style started from — kept through edits, so that theme can be updated */
  baseThemeId?: string | null;
}

// Everything content-related that one card in the editing stack owns
export interface CardState {
  templateId: TemplateType;
  format: 'post' | 'post-4-5' | 'story';
  textOverrides: Record<string, string>;
  /** data-element ids the user has turned off via tap-to-remove */
  hiddenElements: string[];
  /** friendly jars left off the leaderboard card (everything else shows; new jars show by default) */
  hiddenFriendIds?: string[];
  /** an element's text size against the rest of the card, by data-element id; 1 isn't stored */
  elementScales?: Record<string, number>;
  /** which raffle a raffle card shows, when the project has several of a kind */
  raffleId?: string;
  /** «Що збираємо»: the item lines this card draws (at most three; the rest go in «Інше»). Unset = the three that cost most */
  itemIds?: string[];
  /** «Що збираємо»: how the boxes are laid out. Unset = big first box when it is a vehicle, else the grid */
  itemsLayout?: ItemsLayout;
  showRefunds: boolean;
  /** donors' amounts drawn blurred on the cards that list donors with their sums (top donors, supporters) */
  blurAmounts?: boolean;
  dateFrom: string;
  dateTo: string;
  selectedCommentKeys: string[];
  /** non-null = this card detached from the series style and keeps its own */
  styleOverride: SharedStyle | null;
  touched: boolean;
}

// Insight type for display
export interface Insight {
  icon: string;
  title: string;
  value?: string;
  description?: string;
  // Optional breakdown lines rendered inside the card (e.g. mode/median/mean)
  stats?: Array<{ icon: string; label: string; value: string }>;
}

// Template types
export type TemplateType =
  | 'progress'
  | 'daily-activity'
  | 'thank-you'
  | 'milestone'
  | 'top-donors'
  | 'top-donors-count'
  | 'donors-count'
  | 'urgency'
  | 'weekly-recap'
  | 'speed'
  | 'donation-stats'
  | 'raffle-donors'
  | 'raffle-jars'
  | 'raffle-biggest'
  | 'items-progress'
  | 'items-puzzle'
  | 'funds-flow'
  | 'final-report'
  | 'concrete-ask'
  | 'emoji-cloud'
  | 'comments'
  | 'friends-leaderboard'
  | 'friends-closed'
  | 'friends-stats'
  | 'report'
  | 'campaigns-chart'
  | 'year-months'
  | 'year-pace'
  | 'friendly-jar'
  | 'archive-journey'
  | 'archive-supporters'
  | 'archive-numbers'
  | 'archive-year';

export interface Template {
  id: TemplateType;
  name: string;
  description: string;
  format: 'post' | 'post-4-5' | 'story'; // post: 1080x1080, post-4-5: 1080x1350, story: 1080x1920
  requiresGoal?: boolean;
}

/** «Мій 2026»: a year of closed projects, as the year card shows it — taken from the saved summaries
 * when its cards are opened (the year's statements are loaded alongside, for the donors). */
export interface YearRecap {
  year: number;
  total: number;
  /** closed projects */
  count: number;
  donations: number;
  /** the user's own friendly jars closed that year (not the projects' helpers: those are other people's jars) */
  friendJars: number;
  /** closed totals by the month they were closed, January first */
  byMonth: number[];
  biggest: { name: string; total: number } | null;
  /** projects that had a goal, and those that reached it */
  goals: { set: number; reached: number };
  /** own jars counted in the year with no statement: their money is in the total, but there are no
   * donations behind it — the cards made from the year's statements add it to their totals */
  unstated: Array<{ name: string; amount: number; closedAt: number; days: Array<{ date: string; amount: number }> }>;
  /** every jar counted in the year: its projects and own jars */
  jars: number;
}

/** A page of the archive: a closed project, or one of the user's own friendly jars. */
export interface ArchiveView {
  kind: 'project' | 'ownJar';
  id: string;
}

// App state
export interface AppState {
  step: 'upload' | 'insights' | 'gallery' | 'export';
  /** 'archive' while the archive is showing (the header's «Активні | Архів»); unset = the active projects */
  section?: 'archive';
  /** the archive's page for one closed project or jar; unset = the archive's list */
  archiveView?: ArchiveView;
  /** cards are being made for an archived project or own jar (with a statement): read-only, and «Назад»
   * returns to its archive page */
  archivedCards?: ArchiveView;
  /** cards are being made for a year of the archive («Мій 2026»); «Назад» returns to the archive's list */
  yearRecap?: YearRecap;
  /** closing was asked for from the project list; the analytics opens the close sheet on arrival */
  closeRequested?: boolean;
  rawData: RawDonation[] | null;
  donations: Donation[] | null;
  withdrawals: Withdrawal[] | null;
  currentBalance: number;
  aggregates: Aggregates | null;
  insights: Insight[] | null;
  commentInsights: CommentInsights | null;
  /** money known only by day that the analytics were built with (a year's friendly jars with no statement) */
  extraDays?: Array<{ date: string; amount: number }>;
  // The editing stack: one or more templates selected in the gallery
  selectedTemplates: TemplateType[] | null;
  // Gallery UI state — persisted so navigating to export and back keeps it
  gallerySelection: TemplateType[];
  galleryOpenGroups: string[];
  // Stack editor state — survives the gallery ⇄ export round trip
  stackCards: CardState[] | null;
  stackStyle: SharedStyle | null;
  goal?: number;
  /** helper jars of the open campaign — attribution only, already inside the totals */
  friends?: FriendJar[];
  /** the project's raffles */
  raffles?: Raffle[];
  /** what the project buys («Що збираємо») */
  items?: CollectItem[];
  /** set when the data came from the Monobank API — lets the campaign be refreshed from the same jar */
  monobankJar?: MonobankJarRef;
  /** when the jar's statement was last read from Monobank (ms) */
  monobankSyncedAt?: number;
  /** the short id of the main jar's share link, for a project added by its link (see shareIdOf) */
  jarShortId?: string;
  /** the friends editor is open from analytics; done/back returns there */
  friendsEdit?: { returnTo: 'insights' };
  /** the raffles screen is open from analytics; done/back returns there */
  rafflesEdit?: boolean;
  /** the «Що збираємо» screen is open from analytics; done/back returns there */
  itemsEdit?: boolean;
  /** set while one of the user's friendly jars is open: step 2 is its own analytics page, and only
   * jar-friendly templates show, made from the jar's amount and goal */
  ownJar?: OwnJar;
  /** which page of step 2 is showing */
  insightsView?: InsightsView;
  /** what the latest merge did — reported on the analytics until dismissed */
  lastMerge?: LastMerge;
  /** a renew from Monobank was asked for from the project list; analytics starts it on arrival */
  renewRequested?: boolean;
  originalFileName: string | null;
  // Set when the current dataset came from / was saved to the campaign library
  activeCampaignId: string | null;
  // The saved campaign's display name (e.g. "FVP fundraiser") — null when
  // unsaved or when multiple campaigns are merged (no single name applies)
  activeCampaignName: string | null;
  // ≥2 = "multi mode": per-jar analytics view, cross-campaign sections and
  // report templates. The merged rows still live in rawData/donations.
  campaignDatasets: CampaignDataset[] | null;
}

// One statement inside a multi-campaign working set
export interface CampaignDataset {
  id: string;
  name: string;
  rawData: RawDonation[];
  /** the jar's own goal */
  goal?: number;
  /** money with no donation behind it, by day (a friendly jar Monobank tells only the amount of) */
  days?: Array<{ date: string; amount: number }>;
  /** a friendly jar that feeds another jar of the set: its donations are already in that jar's statement,
   * so it has a line of its own but is never added to anything the set comes to together */
  feeds?: boolean;
}

// Comment analysis results
export interface RepeatDonor {
  identity: string;      // donor name, emoji, or comment snippet
  count: number;         // number of donations
  totalAmount: number;
  // Multi-jar "Разом" view only: how many campaign statements this identity
  // appears in. Absent in single-jar contexts.
  campaignCount?: number;
}

export interface CommentInsights {
  totalWithComments: number;                      // donations with a personal comment (not auto-text)
  topEmojis: Array<{ emoji: string; count: number }>;
  repeatDonors: RepeatDonor[];                    // identities with 2+ donations, ranked by count
  topDonorsBySum: RepeatDonor[];                  // all identities, ranked by total amount
  communities: string[];                          // detected group links / mentions
  hasEnoughComments: boolean;                     // emojis and communities need 5+ personal comments, 3%+ of donations
}

// A single row in the manual statement editor
export interface ManualRow {
  id: string;        // React key (generateId)
  date: string;      // YYYY-MM-DD (from <input type="date">)
  time: string;      // HH:mm  (from <input type="time">, optional)
  name: string;      // donor name — required
  amount: string;    // positive number string — required
  category?: string; // defaults to "За посиланням"
  comment: string;   // optional
  balance: string;   // Залишок — shown auto-computed; user may override; empty = use computed
}

// Export options
export interface ExportOptions {
  template: Template;
  aggregates: Aggregates;
  insights: Insight[];
  goal?: number;
  format: 'png';
  dimensions: { width: number; height: number };
}