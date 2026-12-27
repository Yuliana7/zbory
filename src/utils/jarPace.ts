import type { CampaignDataset } from '../types';
import { analyzeCampaigns, datasetsToItems, type CampaignAnalysis } from './campaignAnalytics';
import { isFriendlyDataset } from './ownJars';

export type PaceKind = 'main' | 'friendly';
/** which jars are compared: main ones with each other, friendly ones with each other, or all together */
export type PaceGroup = PaceKind | 'all';
export interface PaceRow {
  c: CampaignAnalysis;
  kind: PaceKind;
}

export const median = (values: number[]): number => {
  if (!values.length) return 0;
  const sorted = [...values].sort((a, b) => a - b);
  const mid = Math.floor(sorted.length / 2);
  return sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
};

/** Each compared jar's numbers (₴/day, length, total, donations, median) with whether it is main or friendly. */
export function paceRows(datasets: CampaignDataset[]): PaceRow[] {
  const friendly = new Set(datasets.filter(isFriendlyDataset).map((d) => d.id));
  return analyzeCampaigns(datasetsToItems(datasets)).campaigns.map((c) => ({ c, kind: friendly.has(c.meta.id) ? 'friendly' : 'main' }));
}

/** The group shown when none was chosen, or the chosen one makes no sense here: main jars when there are both
 * kinds, else all of them. */
export function paceGroupOf(rows: PaceRow[], chosen: string | undefined): PaceGroup {
  const both = rows.some((r) => r.kind === 'main') && rows.some((r) => r.kind === 'friendly');
  if (!both) return 'all';
  return chosen === 'friendly' || chosen === 'all' || chosen === 'main' ? chosen : 'main';
}

/** The group's jars, fastest first. */
export const paceOf = (rows: PaceRow[], group: PaceGroup): PaceRow[] =>
  rows.filter((r) => group === 'all' || r.kind === group).sort((a, b) => b.c.avgPerDay - a.c.avgPerDay);
