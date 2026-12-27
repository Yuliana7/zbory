import { useMemo } from 'react';
import { useAppContext } from '../context/AppContext';
import { paceRows, type PaceRow } from '../utils/jarPace';
import { yearJarsOf, yearMonths, type MonthBar, type QuarterStat } from '../utils/yearMonths';

export interface YearCardsData {
  year: number;
  months: MonthBar[];
  /** the year's own quarters (money a jar had before January is in the bars, not here) */
  quarters: QuarterStat[];
  /** every jar of the year with its pace; empty with fewer than two jars to compare */
  pace: PaceRow[];
}

/** What the year's «Як надходили гроші» and «Темп зборів» cards draw, worked out as the year page does.
 * Null outside a year of the archive. */
export function useYearCards(): YearCardsData | null {
  const { app } = useAppContext().state;
  const { yearRecap: recap, campaignDatasets: datasets, activeCampaignId, donations } = app;
  return useMemo(() => {
    if (!recap) return null;
    const jars = yearJarsOf({ recap, datasets, oneKind: activeCampaignId ? 'main' : 'friendly', oneDonations: donations ?? [] });
    const { months, quarters } = yearMonths(recap.year, jars);
    return {
      year: recap.year,
      months,
      quarters: quarters.filter((q) => q.year === recap.year),
      pace: datasets && datasets.length >= 2 ? paceRows(datasets) : [],
    };
  }, [recap, datasets, activeCampaignId, donations]);
}
