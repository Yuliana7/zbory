import type { Donation, Withdrawal, Aggregates } from '../types';
import { SELF_DONATION } from './csvParser';

/** What a jar raised with refunds left out, as its analytics count it: what's on it now plus what was
 * taken out. Refunds never show as rows, only as a balance lower than the donations add up to. */
export const cleanTotal = (withdrawn: number, balance: number) => balance + withdrawn;

/** The share of a statement's donations that the clean total keeps (below 1 when there were refunds):
 * spreads the clean total over parts of the statement (months, a period) in proportion to their donations. */
export const cleanShare = (raised: number, withdrawn: number, balance: number) => {
  const clean = cleanTotal(withdrawn, balance);
  // rows without a balance (nothing on the jar, nothing taken out): the donations are all there is
  return raised > 0 && clean > 0 ? clean / raised : 1;
};

/**
 * Aggregates donation data into useful statistics.
 * withdrawals and currentBalance are optional — callers that don't have them
 * (e.g. date-range re-aggregation in ExportPage) get sensible zero defaults.
 */
export function aggregateDonations(
  donations: Donation[],
  withdrawals: Withdrawal[] = [],
  currentBalance?: number,
): Aggregates {
  if (donations.length === 0) {
    throw new Error('No donations to aggregate');
  }

  // Sort donations by timestamp (oldest first)
  const sortedDonations = [...donations].sort(
    (a, b) => a.timestamp.getTime() - b.timestamp.getTime()
  );

  // Basic statistics
  const totalRaised = donations.reduce((sum, d) => sum + d.amount, 0);
  const totalWithdrawn = withdrawals.reduce((sum, w) => sum + w.amount, 0);
  // Only apply clean-total logic when currentBalance was explicitly provided.
  // Date-range re-aggregation callers omit it, so they fall back to totalRaised.
  const hasBalanceData = currentBalance !== undefined;
  const impliedRefunds = hasBalanceData
    ? Math.max(0, totalRaised - totalWithdrawn - currentBalance!)
    : 0;
  const totalAmount = hasBalanceData ? cleanTotal(totalWithdrawn, currentBalance!) : totalRaised;
  const donationCount = donations.length;
  const avgDonation = totalAmount / donationCount;

  const amounts = donations.map(d => d.amount).sort((a, b) => a - b);
  const minDonation = amounts[0];
  const maxDonation = amounts[amounts.length - 1];
  const medianDonation = percentile(amounts, 50);
  const p25Donation = percentile(amounts, 25);
  const p75Donation = percentile(amounts, 75);
  const modeDonation = findMode(amounts);

  // Date range
  const firstDate = sortedDonations[0].timestamp;
  const lastDate = sortedDonations[sortedDonations.length - 1].timestamp;

  // Group by day (YYYY-MM-DD)
  const byDay = new Map<string, number>();
  const byDate = new Map<string, { amount: number; count: number }>();

  for (const donation of donations) {
    const dateKey = formatDateKey(donation.timestamp);

    // Total amount per day
    byDay.set(dateKey, (byDay.get(dateKey) || 0) + donation.amount);

    // Amount and count per day
    const existing = byDate.get(dateKey) || { amount: 0, count: 0 };
    byDate.set(dateKey, {
      amount: existing.amount + donation.amount,
      count: existing.count + 1,
    });
  }

  // Group by hour (0-23)
  const byHour = new Map<number, number>();
  for (const donation of donations) {
    const hour = donation.timestamp.getHours();
    byHour.set(hour, (byHour.get(hour) || 0) + 1);
  }

  // Calculate cumulative totals for chart
  const cumulative: Array<{ date: string; total: number }> = [];
  let runningTotal = 0;

  for (const donation of sortedDonations) {
    runningTotal += donation.amount;
    const dateKey = formatDateKey(donation.timestamp);

    // Check if we already have an entry for this date
    const existingEntry = cumulative.find(entry => entry.date === dateKey);
    if (existingEntry) {
      existingEntry.total = runningTotal;
    } else {
      cumulative.push({
        date: dateKey,
        total: runningTotal,
      });
    }
  }

  // Donation size distribution
  let smallDonations = 0; // < 100 UAH
  let mediumDonations = 0; // 100-1000 UAH
  let largeDonations = 0; // > 1000 UAH

  for (const donation of donations) {
    if (donation.amount < 100) {
      smallDonations++;
    } else if (donation.amount <= 1000) {
      mediumDonations++;
    } else {
      largeDonations++;
    }
  }

  // Anonymous donations are excluded from donor identity: Monobank marks all
  // anonymous senders with the same emoji (🐈), so treating it as one "donor"
  // would merge many different people — and inflate top-donor rankings.
  const donorMap = new Map<string, { display: string; amount: number; count: number }>();
  let anonymousDonations = 0;
  for (const donation of donations) {
    if (isAnonymousDonor(donation.donor)) {
      anonymousDonations++;
      continue;
    }
    // the jar owner's own top-ups are a donation but not a donor, as in every other donor count
    if (donation.donor === SELF_DONATION) continue;
    const key = normalizeDonorKey(donation.donor!);
    const existing = donorMap.get(key);
    if (existing) {
      existing.amount += donation.amount;
      existing.count += 1;
    } else {
      donorMap.set(key, { display: donation.donor!.trim(), amount: donation.amount, count: 1 });
    }
  }
  const uniqueDonors = donorMap.size;
  const donorEntries = Array.from(donorMap.values()).map(({ display, amount, count }) => ({
    name: display,
    amount,
    count,
  }));
  const topDonors = [...donorEntries].sort((a, b) => b.amount - a.amount).slice(0, 10);
  const topDonorsByCount = [...donorEntries]
    .sort((a, b) => b.count - a.count || b.amount - a.amount)
    .slice(0, 10);

  return {
    totalAmount,
    totalRaised,
    donationCount,
    avgDonation,
    medianDonation,
    modeDonation,
    p25Donation,
    p75Donation,
    minDonation,
    maxDonation,
    withdrawals,
    totalWithdrawn,
    currentBalance: currentBalance ?? 0,
    impliedRefunds,
    byDay,
    byHour,
    byDate,
    cumulative,
    firstDate,
    lastDate,
    smallDonations,
    mediumDonations,
    largeDonations,
    topDonors,
    topDonorsByCount,
    uniqueDonors,
    anonymousDonations,
  };
}

/**
 * Adds money known only by day, with no donations behind it (a year's own jars with no statement, read
 * from the app's own history of their amounts): it joins the totals, the days and the running total,
 * never the donation counts, sizes or donors.
 */
export function withAmountsByDay(aggregates: Aggregates, days: Array<{ date: string; amount: number }>): Aggregates {
  const extra = days.filter((d) => d.amount > 0);
  if (extra.length === 0) return aggregates;
  const byDay = new Map(aggregates.byDay);
  const byDate = new Map(aggregates.byDate);
  let added = 0;
  for (const { date, amount } of extra) {
    byDay.set(date, (byDay.get(date) ?? 0) + amount);
    const row = byDate.get(date) ?? { amount: 0, count: 0 };
    byDate.set(date, { amount: row.amount + amount, count: row.count });
    added += amount;
  }
  const keys = [...byDay.keys()].sort();
  let running = 0;
  const cumulative = keys.map((date) => ({ date, total: (running += byDay.get(date)!) }));
  const noon = (key: string) => new Date(`${key}T12:00:00`);
  const firstKey = keys[0];
  const lastKey = keys[keys.length - 1];
  return {
    ...aggregates,
    totalAmount: aggregates.totalAmount + added,
    totalRaised: aggregates.totalRaised + added,
    byDay,
    byDate,
    cumulative,
    firstDate: firstKey < formatDateKey(aggregates.firstDate) ? noon(firstKey) : aggregates.firstDate,
    lastDate: lastKey > formatDateKey(aggregates.lastDate) ? noon(lastKey) : aggregates.lastDate,
  };
}

/** No donations at all: every per-donation figure is zero. */
export const emptyAggregates = (firstDate: Date, lastDate: Date): Aggregates => ({
  totalAmount: 0,
  totalRaised: 0,
  donationCount: 0,
  avgDonation: 0,
  medianDonation: 0,
  modeDonation: 0,
  p25Donation: 0,
  p75Donation: 0,
  minDonation: 0,
  maxDonation: 0,
  withdrawals: [],
  totalWithdrawn: 0,
  currentBalance: 0,
  impliedRefunds: 0,
  byDay: new Map(),
  byHour: new Map(),
  byDate: new Map(),
  cumulative: [],
  firstDate,
  lastDate,
  smallDonations: 0,
  mediumDonations: 0,
  largeDonations: 0,
  topDonors: [],
  topDonorsByCount: [],
  uniqueDonors: 0,
  anonymousDonations: 0,
});

/** Donations plus money known only by day; either may be missing (friendly jars without donations are
 * compared by their amounts alone). */
export function aggregateWithDays(donations: Donation[], withdrawals: Withdrawal[], currentBalance: number, days: Array<{ date: string; amount: number }> = []): Aggregates {
  if (donations.length > 0) return withAmountsByDay(aggregateDonations(donations, withdrawals, currentBalance), days);
  const known = days.filter((d) => d.amount > 0).map((d) => d.date).sort();
  if (known.length === 0) return emptyAggregates(new Date(), new Date());
  return withAmountsByDay(emptyAggregates(new Date(`${known[0]}T12:00:00`), new Date(`${known[known.length - 1]}T12:00:00`)), days);
}

/**
 * True when a donor name is just an anonymity marker rather than a person:
 * empty, or contains no letters/digits at all (🐈, ❤️ and similar).
 */
export function isAnonymousDonor(name: string | undefined): boolean {
  if (!name || !name.trim()) return true;
  return !/[\p{L}\p{N}]/u.test(name);
}

/**
 * Normalizes a donor name into an identity key: case-insensitive, collapsed
 * whitespace. The single source of truth for "is this the same donor" across
 * single-campaign and cross-campaign donor grouping.
 */
export function normalizeDonorKey(name: string): string {
  return name.toLowerCase().trim().replace(/\s+/g, ' ');
}

/** Linear-interpolated percentile over a pre-sorted ascending array */
function percentile(sortedAmounts: number[], p: number): number {
  if (sortedAmounts.length === 0) return 0;
  const idx = (p / 100) * (sortedAmounts.length - 1);
  const lo = Math.floor(idx);
  const hi = Math.ceil(idx);
  if (lo === hi) return sortedAmounts[lo];
  return sortedAmounts[lo] + (sortedAmounts[hi] - sortedAmounts[lo]) * (idx - lo);
}

/** Most frequent amount; ties resolve to the smaller amount */
function findMode(amounts: number[]): number {
  const freq = new Map<number, number>();
  for (const a of amounts) freq.set(a, (freq.get(a) || 0) + 1);
  let mode = amounts[0] ?? 0;
  let best = 0;
  for (const [amount, count] of freq) {
    if (count > best || (count === best && amount < mode)) {
      best = count;
      mode = amount;
    }
  }
  return mode;
}

/** Rounds the median to a "nice" ask unit people actually donate (50/100/200…) */
export function defaultAskUnit(median: number): number {
  if (median >= 750) return 1000;
  if (median >= 350) return 500;
  if (median >= 150) return 200;
  if (median >= 75) return 100;
  return 50;
}

export type TimeBucketKey = 'morning' | 'afternoon' | 'evening' | 'night';

/**
 * Buckets donation counts into human time-of-day ranges:
 * morning 06:00–11:59, afternoon 12:00–17:59, evening 18:00–23:59, night 00:00–05:59.
 */
export function getTimeBuckets(aggregates: Aggregates): Array<{ key: TimeBucketKey; count: number }> {
  const counts: Record<TimeBucketKey, number> = { morning: 0, afternoon: 0, evening: 0, night: 0 };
  for (const [hour, count] of aggregates.byHour.entries()) {
    if (hour >= 6 && hour < 12) counts.morning += count;
    else if (hour >= 12 && hour < 18) counts.afternoon += count;
    else if (hour >= 18) counts.evening += count;
    else counts.night += count;
  }
  return (['morning', 'afternoon', 'evening', 'night'] as const).map((key) => ({ key, count: counts[key] }));
}

/**
 * Formats a date as YYYY-MM-DD
 */
function formatDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

/**
 * Finds the best day (highest donation amount)
 */
export function findBestDay(aggregates: Aggregates): { date: string; amount: number } | null {
  if (aggregates.byDay.size === 0) return null;

  let bestDate = '';
  let bestAmount = 0;

  for (const [date, amount] of aggregates.byDay.entries()) {
    if (amount > bestAmount) {
      bestAmount = amount;
      bestDate = date;
    }
  }

  return { date: bestDate, amount: bestAmount };
}

/**
 * Formats amount as Ukrainian currency
 */
export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat('uk-UA', {
    style: 'decimal',
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount) + ' ₴';
}

/**
 * Formats date in Ukrainian format
 */
export function formatUkrainianDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;

  return d.toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' });
}

/**
 * Formats date short (DD.MM.YYYY)
 */
export function formatShortDate(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;

  const day = String(d.getDate()).padStart(2, '0');
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const year = d.getFullYear();

  return `${day}.${month}.${year}`;
}

/**
 * Gets day of week in Ukrainian
 */
export function getDayOfWeek(date: Date | string): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return d.toLocaleDateString('uk-UA', { weekday: 'long' });
}

/**
 * Campaign duration in calendar days, counting both the first and the last day:
 * donations on a single day are 1 day, 8 → 10 October is 3.
 */
export function getCampaignDuration(aggregates: Aggregates): number {
  const day = (d: Date) => Date.UTC(d.getFullYear(), d.getMonth(), d.getDate());
  return Math.round((day(aggregates.lastDate) - day(aggregates.firstDate)) / 86_400_000) + 1;
}