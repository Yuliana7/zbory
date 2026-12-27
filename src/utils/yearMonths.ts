import type { CampaignDataset, YearRecap } from '../types';
import { normalizeDonations } from './csvParser';
import { isFriendlyDataset } from './ownJars';

/** A year of the archive month by month: how much came into its main and its friendly jars, and the quarters. */

export type JarKind = 'main' | 'friendly';

export interface YearJar {
  id: string;
  kind: JarKind;
  donations: Array<{ timestamp: Date; amount: number }>;
  /** money known only by day (a friendly jar with no statement, or what its statement doesn't cover) */
  days?: Array<{ date: string; amount: number }>;
}

export interface MonthBar {
  /** YYYY-MM */
  key: string;
  main: number;
  friendly: number;
}

export interface QuarterStat {
  year: number;
  quarter: number;
  amount: number;
  /** donations behind the amount (money known only by day has none) */
  donations: number;
  /** jars with money in the quarter */
  jars: number;
}

const monthKey = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
const nextMonth = (key: string) => {
  const [y, m] = key.split('-').map(Number);
  return m === 12 ? `${y + 1}-01` : `${y}-${String(m + 1).padStart(2, '0')}`;
};
const quarterOf = (key: string) => {
  const [y, m] = key.split('-').map(Number);
  return { year: y, quarter: Math.floor((m - 1) / 3) + 1 };
};

/**
 * January to December of `year`, and before January any month a jar of the year already had money in (a jar
 * closed this year may have started the year before), so the bars come to the year's total.
 */
export function yearMonths(year: number, jars: YearJar[]): { months: MonthBar[]; quarters: QuarterStat[] } {
  const byMonth = new Map<string, MonthBar>();
  const quarters = new Map<string, QuarterStat & { ids: Set<string> }>();
  const add = (jar: YearJar, key: string, amount: number, told: boolean) => {
    if (!(amount > 0)) return;
    const bar = byMonth.get(key) ?? { key, main: 0, friendly: 0 };
    bar[jar.kind] += amount;
    byMonth.set(key, bar);
    const { year: y, quarter } = quarterOf(key);
    const q = quarters.get(`${y}-${quarter}`) ?? { year: y, quarter, amount: 0, donations: 0, jars: 0, ids: new Set<string>() };
    q.amount += amount;
    if (told) q.donations += 1;
    q.ids.add(jar.id);
    quarters.set(`${y}-${quarter}`, q);
  };
  for (const jar of jars) {
    for (const d of jar.donations) add(jar, monthKey(d.timestamp), d.amount, true);
    for (const d of jar.days ?? []) add(jar, d.date.slice(0, 7), d.amount, false);
  }

  const keys = [...byMonth.keys()].sort();
  const first = keys[0] && keys[0] < `${year}-01` ? keys[0] : `${year}-01`;
  const last = keys[keys.length - 1] && keys[keys.length - 1] > `${year}-12` ? keys[keys.length - 1] : `${year}-12`;
  const months: MonthBar[] = [];
  for (let key = first; key <= last; key = nextMonth(key)) months.push(byMonth.get(key) ?? { key, main: 0, friendly: 0 });

  return {
    months,
    quarters: [...quarters.values()]
      .map(({ ids, ...q }) => ({ ...q, jars: ids.size }))
      .sort((a, b) => a.year - b.year || a.quarter - b.quarter),
  };
}

/**
 * The jars of a year of the archive for yearMonths: each compared jar by its kind (friendly jars feeding
 * another are left out, their money is in it), one jar when the year has a single statement, and the
 * friendly jars with no statement by day.
 */
export function yearJarsOf({
  recap,
  datasets,
  oneKind,
  oneDonations,
}: {
  recap: YearRecap;
  datasets: CampaignDataset[] | null | undefined;
  oneKind: JarKind;
  oneDonations: Array<{ timestamp: Date; amount: number }>;
}): YearJar[] {
  const counted = (datasets ?? []).filter((d) => !d.feeds);
  const jars: YearJar[] = counted.length
    ? counted.map((d) => ({ id: d.id, kind: isFriendlyDataset(d) ? 'friendly' : 'main', donations: normalizeDonations(d.rawData).donations, days: d.days }))
    : [{ id: 'one', kind: oneKind, donations: oneDonations }];
  recap.unstated.forEach((j, i) => jars.push({ id: `unstated:${i}`, kind: 'friendly', donations: [], days: j.days }));
  return jars;
}
