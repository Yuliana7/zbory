import type { RawDonation, CampaignDataset } from '../types';
import { computeCampaignSummary, type CampaignMeta } from './campaignStore';
import { normalizeDonations, SELF_DONATION } from './csvParser';
import { cleanShare, isAnonymousDonor, normalizeDonorKey } from './dataAggregator';

/** One jar of a comparison or a report; `days` and `feeds` as in CampaignDataset. */
export interface AnalysisItem {
  meta: CampaignMeta;
  rawData: RawDonation[];
  days?: CampaignDataset['days'];
  feeds?: boolean;
}

const moneyDays = (days: CampaignDataset['days']) =>
  (days ?? []).filter((d) => d.amount > 0).map((d) => ({ ...d, timestamp: new Date(`${d.date}T12:00:00`) }));

/** Builds the analyzeCampaigns/buildReport input from in-session datasets (no library round-trip). */
export function datasetsToItems(datasets: CampaignDataset[]): AnalysisItem[] {
  return datasets.map((d) => {
    const summary = computeCampaignSummary(d.rawData);
    const dates = [summary.firstDate, summary.lastDate, ...moneyDays(d.days).map((m) => m.date)].filter(Boolean).sort();
    return {
      meta: { id: d.id, name: d.name, fileName: null, createdAt: 0, updatedAt: 0, summary: { ...summary, firstDate: dates[0] ?? '', lastDate: dates[dates.length - 1] ?? '' } },
      rawData: d.rawData,
      ...(d.days ? { days: d.days } : null),
      ...(d.feeds ? { feeds: true } : null),
    };
  });
}

// Cross-campaign analytics: everything the comparison view needs, computed in
// one pass over the library. Donor identity matching is heuristic (normalized
// name equality) — good enough for "hey, Олена donated to all three jars".

export interface CampaignAnalysis {
  meta: CampaignMeta;
  totalAmount: number;
  donationCount: number;
  medianDonation: number;
  days: number; // inclusive campaign length in days
  avgPerDay: number;
  cumulativeByDay: number[]; // cumulative total per campaign day (index 0 = first day)
}

export interface CrossDonor {
  name: string; // display form (first spelling seen)
  campaignCount: number;
  donationCount: number;
  totalAmount: number;
}

export interface QuarterTotal {
  year: number;
  quarter: number; // 1–4
  amount: number;
  count: number;
  campaignCount: number; // campaigns with at least one donation in this quarter
}

export interface CrossCampaignStats {
  campaigns: CampaignAnalysis[]; // newest first (by campaign start)
  totalAmount: number;
  totalDonations: number;
  uniqueDonors: number; // distinct named donors across all campaigns
  crossDonors: CrossDonor[]; // named donors present in 2+ campaigns, biggest first
  quarters: QuarterTotal[]; // chronological
}

// The jar owner's own top-ups (SELF_DONATION, see csvParser.ts): same
// "identity" in every campaign, so listing them as the top repeat donor
// would be noise.

const dayIndex = (t: Date, start: Date) => {
  const d0 = new Date(start.getFullYear(), start.getMonth(), start.getDate()).getTime();
  const d1 = new Date(t.getFullYear(), t.getMonth(), t.getDate()).getTime();
  return Math.round((d1 - d0) / 86_400_000);
};

export function analyzeCampaigns(items: AnalysisItem[]): CrossCampaignStats {
  const campaigns: CampaignAnalysis[] = [];
  const donorMap = new Map<string, { display: string; campaignIds: Set<string>; donationCount: number; totalAmount: number }>();
  const quarterMap = new Map<string, QuarterTotal & { campaignIds: Set<string> }>();

  let totalAmount = 0;
  let totalDonations = 0;

  for (const { meta, rawData, days: byDay, feeds } of items) {
    const { donations } = normalizeDonations(rawData);
    const untold = moneyDays(byDay);
    if (donations.length + untold.length === 0) continue;

    const sorted = [...donations.map((d) => ({ ...d, told: true })), ...untold.map((d) => ({ timestamp: d.timestamp, amount: d.amount, donor: undefined, told: false }))].sort((a, b) => a.timestamp.getTime() - b.timestamp.getTime());
    const start = sorted[0].timestamp;
    const days = dayIndex(sorted[sorted.length - 1].timestamp, start) + 1;

    const cumulativeByDay = new Array<number>(days).fill(0);
    let sum = 0;
    const amounts: number[] = [];

    for (const d of sorted) {
      if (d.told) amounts.push(d.amount);
      cumulativeByDay[dayIndex(d.timestamp, start)] += d.amount;
      sum += d.amount;
      // already in the jar it feeds: nothing of it goes into what they come to together
      if (feeds) continue;

      // Donor identity across campaigns
      if (!isAnonymousDonor(d.donor) && d.donor !== SELF_DONATION) {
        const key = normalizeDonorKey(d.donor!);
        const entry = donorMap.get(key) ?? { display: d.donor!.trim(), campaignIds: new Set<string>(), donationCount: 0, totalAmount: 0 };
        entry.campaignIds.add(meta.id);
        entry.donationCount += 1;
        entry.totalAmount += d.amount;
        donorMap.set(key, entry);
      }

      // Quarter totals by actual donation date
      const year = d.timestamp.getFullYear();
      const quarter = Math.floor(d.timestamp.getMonth() / 3) + 1;
      const qKey = `${year}-${quarter}`;
      const q = quarterMap.get(qKey) ?? { year, quarter, amount: 0, count: 0, campaignCount: 0, campaignIds: new Set<string>() };
      q.amount += d.amount;
      if (d.told) q.count += 1;
      q.campaignIds.add(meta.id);
      quarterMap.set(qKey, q);
    }

    // Turn per-day sums into a running total
    for (let i = 1; i < days; i++) cumulativeByDay[i] += cumulativeByDay[i - 1];

    const mid = Math.floor(amounts.length / 2);
    const ascending = [...amounts].sort((a, b) => a - b);
    const medianDonation = amounts.length === 0 ? 0 : amounts.length % 2 ? ascending[mid] : (ascending[mid - 1] + ascending[mid]) / 2;

    campaigns.push({
      meta,
      totalAmount: sum,
      donationCount: donations.length,
      medianDonation,
      days,
      avgPerDay: sum / days,
      cumulativeByDay,
    });

    if (feeds) continue;
    totalAmount += sum;
    totalDonations += donations.length;
  }

  campaigns.sort((a, b) => b.meta.summary.firstDate.localeCompare(a.meta.summary.firstDate));

  const crossDonors: CrossDonor[] = [...donorMap.values()]
    .filter((d) => d.campaignIds.size >= 2)
    .map((d) => ({ name: d.display, campaignCount: d.campaignIds.size, donationCount: d.donationCount, totalAmount: d.totalAmount }))
    .sort((a, b) => b.totalAmount - a.totalAmount);

  const quarters: QuarterTotal[] = [...quarterMap.values()]
    .map(({ campaignIds, ...q }) => ({ ...q, campaignCount: campaignIds.size }))
    .sort((a, b) => a.year - b.year || a.quarter - b.quarter);

  return { campaigns, totalAmount, totalDonations, uniqueDonors: donorMap.size, crossDonors, quarters };
}

// ─── PNG report («Звіти») ─────────────────────────────────────────────────────

export interface ReportPeriod {
  kind: 'all' | 'year' | 'quarter';
  year?: number;
  quarter?: number; // 1–4
}

export interface ReportStats {
  campaignCount: number; // campaigns with at least one donation in the period
  totalAmount: number;
  donationCount: number;
  uniqueDonors: number; // named, merged across campaigns
  anonymousDonations: number;
  topCampaigns: Array<{ name: string; amount: number }>; // biggest first, top 3
  firstDate: Date | null; // actual donation span inside the period
  lastDate: Date | null;
}

/** A closed jar known only by its total (an own jar with no statement): it counts in a report's jars
 * and money in the period it closed, with no donations behind it. */
export interface TotalOnly {
  name: string;
  amount: number;
  closedAt: number;
}

/** Aggregates the whole library over one reporting period (quarter / year / all time). */
export function buildReport(items: AnalysisItem[], period: ReportPeriod, totalsOnly: TotalOnly[] = []): ReportStats {
  const inPeriod = (t: Date) => {
    if (period.kind === 'all') return true;
    if (t.getFullYear() !== period.year) return false;
    return period.kind === 'year' || Math.floor(t.getMonth() / 3) + 1 === period.quarter;
  };

  const donorKeys = new Set<string>();
  const campaignTotals: Array<{ name: string; amount: number }> = [];
  let totalAmount = 0;
  let donationCount = 0;
  let anonymousDonations = 0;
  let firstDate: Date | null = null;
  let lastDate: Date | null = null;

  for (const { meta, rawData, days, feeds } of items) {
    if (feeds) continue; // already in the jar it feeds
    const { donations, withdrawals, currentBalance } = normalizeDonations(rawData);
    // refunds out, as the analytics count: the period keeps its share of the clean total
    const share = cleanShare(donations.reduce((s, d) => s + d.amount, 0), withdrawals.reduce((s, w) => s + w.amount, 0), currentBalance);
    let campaignAmount = 0;

    for (const d of donations) {
      if (!inPeriod(d.timestamp)) continue;
      campaignAmount += d.amount;
      donationCount += 1;
      if (!firstDate || d.timestamp < firstDate) firstDate = d.timestamp;
      if (!lastDate || d.timestamp > lastDate) lastDate = d.timestamp;
      if (isAnonymousDonor(d.donor)) {
        anonymousDonations += 1;
      } else if (d.donor !== SELF_DONATION) {
        donorKeys.add(normalizeDonorKey(d.donor!));
      }
    }

    campaignAmount *= share;
    for (const d of moneyDays(days)) if (inPeriod(d.timestamp)) campaignAmount += d.amount;
    if (campaignAmount > 0) {
      campaignTotals.push({ name: meta.name, amount: campaignAmount });
      totalAmount += campaignAmount;
    }
  }

  for (const j of totalsOnly) {
    if (j.amount <= 0 || !inPeriod(new Date(j.closedAt))) continue;
    campaignTotals.push({ name: j.name, amount: j.amount });
    totalAmount += j.amount;
  }

  return {
    campaignCount: campaignTotals.length,
    totalAmount,
    donationCount,
    uniqueDonors: donorKeys.size,
    anonymousDonations,
    topCampaigns: campaignTotals.sort((a, b) => b.amount - a.amount).slice(0, 3),
    firstDate,
    lastDate,
  };
}
