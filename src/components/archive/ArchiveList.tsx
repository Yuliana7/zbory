import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '../../context/AppContext';
import type { OwnJar } from '../../types';
import { listCampaigns, setArchivedGoalReached, type CampaignMeta } from '../../utils/campaignStore';
import { listOwnJars, goalPct, ownJarDataset, setOwnJarGoalReached } from '../../utils/ownJars';
import { ARCHIVE_PAGE_SIZE, archiveYears, goalsUnsaid, inYear, isArchived, matchesName, ownJarsOnTheirOwn, yearRecap, yearSummary } from '../../utils/archive';
import { fmtUah, pageOf } from '../../utils/friendJars';
import { ArchiveIcon, ArrowRightIcon, DownloadIcon, LockIcon, MoreIcon, PlusIcon, SpinnerIcon, UploadIcon, UsersIcon } from '../../icons';
import { ActionsSheet } from '../upload/ActionsSheet';
import { OwnNameSheet } from '../insights/OwnNameSheet';
import { Pager, SearchBox } from '../ListControls';
import { ImportStatementsSheet } from './ImportStatementsSheet';
import { YearGoalsSheet, type UnsaidGoal } from './YearGoalsSheet';
import { BackupControls } from '../upload/BackupControls';
import { useBackup } from '../../hooks/useBackup';

const shortDate = (ms: number) => new Date(ms).toLocaleDateString('uk-UA', { day: 'numeric', month: 'short' });
const daysBetween = (first: string, last: string) =>
  first && last ? Math.round((new Date(`${last}T12:00:00`).getTime() - new Date(`${first}T12:00:00`).getTime()) / 864e5) + 1 : 0;
/** every month under its own bar, so the bars can't be misread */
const MONTHS = ['січ', 'лют', 'бер', 'кві', 'тра', 'чер', 'лип', 'сер', 'вер', 'жов', 'лис', 'гру'];

/** The archive's list: a year at a time (or all of them), a card with what that year's closed projects
 * raised, then the projects and the user's own jars, each searchable and in pages. */
export function ArchiveList() {
  const { t } = useTranslation('archive');
  const { t: tCommon } = useTranslation();
  const { t: tCampaigns } = useTranslation('campaigns');
  const { dispatch, handleLoadCampaigns } = useAppContext();
  const [opening, setOpening] = useState(false);
  const [campaigns, setCampaigns] = useState<CampaignMeta[] | null>(null);
  const [jars, setJars] = useState<OwnJar[] | null>(null);
  const [year, setYear] = useState<number | null | undefined>(undefined); // undefined = the newest year, once loaded
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const [jarPage, setJarPage] = useState(0);
  const [importing, setImporting] = useState(false);
  const [askingGoals, setAskingGoals] = useState<UnsaidGoal[] | null>(null);
  const [menu, setMenu] = useState(false);
  const [naming, setNaming] = useState(false);
  const { t: tI } = useTranslation('insights');

  const load = useCallback(() => {
    listCampaigns().then((all) => setCampaigns(all.filter(isArchived))).catch(() => setCampaigns([]));
    listOwnJars().then((all) => setJars(all.filter(isArchived))).catch(() => setJars([]));
  }, []);
  useEffect(load, [load]);
  const backup = useBackup({ onRestored: load, onJarsRestored: load });

  // jars added from statements: show the newest year they went under
  const imported = (added: number[]) => {
    setImporting(false);
    load();
    if (added.length) setYear(Math.max(...added));
    setQuery('');
    setPage(0);
    setJarPage(0);
  };
  const importSheet = importing && <ImportStatementsSheet onClose={() => setImporting(false)} onImported={imported} />;

  const years = useMemo(() => archiveYears([...(campaigns ?? []), ...(jars ?? [])]), [campaigns, jars]);
  const shownYear = year === undefined ? (years[0] ?? null) : year;

  if (!campaigns || !jars) return null;

  if (years.length === 0) {
    return (
      <div className="max-w-xl mx-auto py-16 text-center animate-fade-in">
        <span className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-indigo-50 text-indigo-600">
          <ArchiveIcon className="h-7 w-7" />
        </span>
        <h2 className="text-xl font-bold text-gray-900">{t('list.empty')}</h2>
        <p className="mt-2 text-sm leading-relaxed text-gray-600">{t('list.emptyText')}</p>
        <div className="mt-6 flex flex-col items-center gap-2">
          <button onClick={() => dispatch({ type: 'SECTION_CHANGED', payload: 'active' })} className="btn-primary">
            {t('list.toActive')}
          </button>
          <button onClick={() => setImporting(true)} className="px-3 py-2 text-sm font-medium text-indigo-600 hover:text-indigo-800">
            {t('import.fromEmpty')}
          </button>
        </div>
        {importSheet}
        {/* a new device: bring everything back from a copy */}
        <BackupControls hasProjects={false} onRestored={load} onJarsRestored={load} />
      </div>
    );
  }

  const yearCampaigns = inYear(campaigns, shownYear);
  const yearJars = inYear(jars, shownYear);
  const summary = yearSummary(yearCampaigns, yearJars, shownYear);
  // own jars' statements join the year's projects in its cards (not those feeding one of them: their
  // donations are already in that project's statement)
  const yearStatements = ownJarsOnTheirOwn(yearCampaigns, yearJars).flatMap((j) => {
    const dataset = ownJarDataset(j);
    return dataset ? [{ dataset, goal: j.target }] : [];
  });
  const foundCampaigns = yearCampaigns.filter((c) => matchesName(c.name, query));
  const foundJars = yearJars.filter((j) => matchesName(j.name, query));
  const shownCampaigns = pageOf(foundCampaigns, page, ARCHIVE_PAGE_SIZE);
  const shownJars = pageOf(foundJars, jarPage, ARCHIVE_PAGE_SIZE);
  const maxMonth = Math.max(...summary.byMonth, 1);

  const pickYear = (y: number | null) => {
    setYear(y);
    setPage(0);
    setJarPage(0);
  };
  const chip = (on: boolean) =>
    `shrink-0 px-3.5 py-2 rounded-full text-sm transition-colors ${on ? 'bg-indigo-600 text-white font-semibold' : 'bg-white border border-gray-200 text-gray-700 font-medium hover:border-indigo-300'}`;
  const open = (kind: 'project' | 'ownJar', id: string) => dispatch({ type: 'ARCHIVE_VIEW', payload: { kind, id } });
  // «Мій рік»: the year's statements load together (for the donors and the reports across them), then its cards open
  const makeYearCards = () => {
    if (shownYear === null || opening) return;
    // jars with no goal and no word on it: ask first, so «Цілей досягнуто» counts them
    const unsaid = goalsUnsaid(yearCampaigns, yearJars);
    if (unsaid.length) setAskingGoals(unsaid);
    else void openYear(shownYear, yearCampaigns, yearJars);
  };
  const goalsAnswered = async (answers: Map<string, boolean>) => {
    setAskingGoals(null);
    if (shownYear === null) return;
    const said = (kind: string, id: string) => answers.get(`${kind}:${id}`);
    const nextCampaigns = await Promise.all(
      yearCampaigns.map(async (c) => (said('project', c.id) === undefined ? c : ((await setArchivedGoalReached(c.id, said('project', c.id)).catch(() => null)) ?? c))),
    );
    const nextJars = await Promise.all(
      yearJars.map(async (j) => (said('ownJar', j.id) === undefined ? j : await setOwnJarGoalReached(j, said('ownJar', j.id)).catch(() => j))),
    );
    if (answers.size) load();
    await openYear(shownYear, nextCampaigns, nextJars);
  };
  const openYear = async (year: number, yearCampaigns: CampaignMeta[], yearJars: OwnJar[]) => {
    setOpening(true);
    const recap = yearRecap(year, yearCampaigns, yearJars);
    const ok = await handleLoadCampaigns(yearCampaigns.map((c) => c.id), {
      proceed: true,
      extra: yearStatements,
      extraDays: recap.unstated.flatMap((j) => j.days),
    });
    setOpening(false);
    if (ok) dispatch({ type: 'ARCHIVED_YEAR_OPENED', payload: recap });
  };

  return (
    <div className="max-w-3xl mx-auto pb-8 space-y-5 animate-fade-in">
      {/* the years, and the archive's menu (adding from statements, the backup) on the same line */}
      <div className="flex items-center gap-2">
      {/* many years scroll sideways, so the menu stays on this line */}
      <div role="tablist" aria-label={t('list.yearLabel')} className="no-scrollbar -my-1 flex min-w-0 flex-1 gap-2 overflow-x-auto py-1">
        {years.map((y) => (
          <button key={y} role="tab" aria-selected={shownYear === y} onClick={() => pickYear(y)} className={chip(shownYear === y)}>
            {y}
          </button>
        ))}
        {years.length > 1 && (
          <button role="tab" aria-selected={shownYear === null} onClick={() => pickYear(null)} className={chip(shownYear === null)}>
            {t('list.allYears')}
          </button>
        )}
      </div>
        <button
          onClick={() => setMenu(true)}
          aria-label={t('menu.open')}
          aria-haspopup="dialog"
          className="shrink-0 flex h-10 w-10 items-center justify-center rounded-lg border border-indigo-200 bg-white text-indigo-600 hover:bg-indigo-50 transition-colors"
        >
          <MoreIcon className="h-5 w-5" />
        </button>
      </div>
      {backup.message && (
        <p role="status" className={`rounded-xl px-4 py-3 text-sm ${backup.message.bad ? 'border border-red-200 bg-red-50 text-red-700' : 'border border-green-200 bg-green-50 text-green-800'}`}>
          {backup.message.text}
        </p>
      )}

      {yearCampaigns.length + yearJars.length > 0 && (
        <section className="rounded-2xl bg-brand p-5 text-white space-y-4">
          <div className="flex items-center justify-between gap-3">
            <p className="min-w-0 text-sm text-indigo-200">{shownYear === null ? t('list.allCard') : t('list.yearCard', { year: shownYear })}</p>
            {shownYear !== null && yearCampaigns.length + yearStatements.length > 0 && (
              <button
                onClick={makeYearCards}
                disabled={opening}
                aria-label={t('list.yearDetailsLabel', { year: shownYear })}
                // white on the brand gradient in both themes: plain white/alpha, nothing that flips
                className="-my-1 -mr-1 flex shrink-0 items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-sm font-semibold text-white hover:bg-white/25 disabled:opacity-70 transition-colors"
              >
                {opening ? t('list.yearCardsOpening') : t('list.yearDetails')}
                {opening ? <SpinnerIcon className="h-4 w-4 animate-spin" /> : <ArrowRightIcon className="h-4 w-4" />}
              </button>
            )}
          </div>
          <p className="text-4xl font-extrabold tracking-tight">{fmtUah(summary.total)} ₴</p>
          <div className="grid grid-cols-3 gap-2">
            {[
              { n: summary.count, label: t('list.projects', { count: summary.count }) },
              { n: summary.donations, label: t('list.donations', { count: summary.donations }) },
              { n: summary.friends, label: t('list.friendJars', { count: summary.friends }) },
            ].map((s) => (
              <div key={s.label}>
                <p className="text-xl font-bold">{fmtUah(s.n)}</p>
                <p className="text-xs text-indigo-200">{s.label}</p>
              </div>
            ))}
          </div>
          {shownYear !== null && (
            <div>
              <div role="img" aria-label={t('list.byMonth')} className="flex h-14 items-end gap-1.5">
                {summary.byMonth.map((v, i) => (
                  <div
                    key={i}
                    title={`${MONTHS[i]}: ${fmtUah(v)} ₴`}
                    // exact indigo-300: the card is dark in both themes, so the bar must not follow the theme's flip of bg-indigo-300
                    className={`flex-1 rounded ${v ? 'bg-[#a5b4fc]' : 'bg-[#a5b4fc]/30'}`}
                    style={{ height: v ? `${Math.max(6, Math.round((v / maxMonth) * 56))}px` : '3px' }}
                  />
                ))}
              </div>
              <div className="mt-1 flex gap-1.5 text-[10px] sm:text-[11px] leading-tight" aria-hidden="true">
                {MONTHS.map((m, i) => (
                  <span key={m} className={`flex-1 min-w-0 text-center ${summary.byMonth[i] ? 'font-semibold text-white' : 'text-indigo-200/70'}`}>
                    {m}
                  </span>
                ))}
              </div>
            </div>
          )}
        </section>
      )}


      {yearCampaigns.length + yearJars.length > ARCHIVE_PAGE_SIZE / 2 && (
        <SearchBox
          value={query}
          onChange={(q) => {
            setQuery(q);
            setPage(0);
            setJarPage(0);
          }}
        />
      )}

      {query.trim() && foundCampaigns.length + foundJars.length === 0 && (
        <p className="py-4 text-center text-sm text-gray-500">{tCommon('list.nothingFound', { query: query.trim() })}</p>
      )}

      {foundCampaigns.length > 0 && (
        <section className="space-y-3">
          <h3 className="px-1 text-xs font-semibold uppercase tracking-wide text-gray-500">{t('list.main')}</h3>
          <ul className="space-y-3">
            {shownCampaigns.items.map((c) => {
              const pct = c.goal ? Math.round((c.summary.totalAmount / c.goal) * 100) : null;
              const days = daysBetween(c.summary.firstDate, c.summary.lastDate);
              const friends = c.archive?.friendsCount ?? 0;
              const meta = [
                t('list.closedOn', { date: shortDate(c.archivedAt!) }),
                pct !== null ? t('list.ofGoal', { pct }) : null,
                days > 0 ? t('list.days', { count: days }) : null,
                friends > 0 ? t('list.friends', { count: friends }) : null,
              ].filter(Boolean);
              return (
                <li key={c.id}>
                  <button
                    onClick={() => open('project', c.id)}
                    className="block w-full text-left rounded-2xl border border-gray-200 bg-white p-4 shadow-sm hover:border-indigo-300 transition-colors"
                  >
                    <span className="flex items-baseline justify-between gap-3">
                      <span className="min-w-0 font-semibold text-gray-900 [overflow-wrap:anywhere]">{c.name}</span>
                      <span className="shrink-0 whitespace-nowrap font-bold text-gray-900">{fmtUah(c.summary.totalAmount)} ₴</span>
                    </span>
                    {pct !== null && (
                      <span className="mt-2 block h-1.5 overflow-hidden rounded-full bg-gray-100">
                        <span className={`block h-full rounded-full ${pct >= 100 ? 'bg-green-500' : 'bg-gray-400'}`} style={{ width: `${Math.min(100, pct)}%` }} />
                      </span>
                    )}
                    <span className="mt-2 flex items-center gap-1.5 text-xs text-gray-600">
                      <LockIcon className="h-3.5 w-3.5 shrink-0" />
                      {meta.join(' · ')}
                    </span>
                  </button>
                </li>
              );
            })}
          </ul>
          <Pager page={shownCampaigns.page} pages={shownCampaigns.pages} size={ARCHIVE_PAGE_SIZE} shown={shownCampaigns.items.length} total={foundCampaigns.length} onPage={setPage} />
        </section>
      )}

      {foundJars.length > 0 && (
        <section className="space-y-3">
          <h3 className="px-1 text-xs font-semibold uppercase tracking-wide text-gray-500">{t('list.own')}</h3>
          <ul className="overflow-hidden rounded-2xl border border-gray-200 bg-white shadow-sm divide-y divide-gray-100">
            {shownJars.items.map((j) => {
              const pct = goalPct(j.raised, j.target);
              return (
                <li key={j.id}>
                  <button onClick={() => open('ownJar', j.id)} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 transition-colors">
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold text-gray-900">{j.name || '—'}</span>
                      <span className="block text-xs text-gray-600">
                        {t('list.closedOn', { date: shortDate(j.archivedAt!) })}
                        {pct !== null && ` · ${t('list.ofOwnGoal', { pct })}`}
                      </span>
                    </span>
                    <span className="shrink-0 text-sm font-bold text-gray-900">{fmtUah(j.raised)} ₴</span>
                  </button>
                </li>
              );
            })}
          </ul>
          <Pager page={shownJars.page} pages={shownJars.pages} size={ARCHIVE_PAGE_SIZE} shown={shownJars.items.length} total={foundJars.length} onPage={setJarPage} />
        </section>
      )}

      {yearCampaigns.length + yearJars.length === 0 && <p className="py-6 text-center text-sm text-gray-500">{t('list.nothingThisYear')}</p>}
      {backup.input}
      {menu && (
        <ActionsSheet
          title={t('menu.title')}
          actions={[
            { key: 'import', label: t('menu.import'), note: t('menu.importNote'), Icon: PlusIcon, onClick: () => { setMenu(false); setImporting(true); } },
            // one file with everything, the archive and the active jars, to restore on another device
            { key: 'backup', label: tCampaigns('backup.create'), note: `${backup.lastNote}. ${tCampaigns('backup.hint')}`, Icon: DownloadIcon, onClick: () => { setMenu(false); void backup.create(); } },
            { key: 'restore', label: tCampaigns('backup.restore'), Icon: UploadIcon, onClick: () => { setMenu(false); backup.pickRestore(); } },
            // the owner's top-ups under their own name: theirs, not a donor's
            { key: 'ownName', label: tI('ownName.open'), Icon: UsersIcon, onClick: () => { setMenu(false); setNaming(true); } },
          ]}
          onClose={() => setMenu(false)}
        />
      )}
      {naming && <OwnNameSheet onClose={() => setNaming(false)} />}
      {importSheet}
      {askingGoals && shownYear !== null && (
        <YearGoalsSheet year={shownYear} items={askingGoals} onDone={(a) => void goalsAnswered(a)} onCancel={() => setAskingGoals(null)} />
      )}
    </div>
  );
}
