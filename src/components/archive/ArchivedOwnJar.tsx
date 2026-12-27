import { useEffect, useMemo, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '../../context/AppContext';
import type { OwnJar, RawDonation } from '../../types';
import { canBeMain, isSurelyFriendly, ownJarToProject, type JarKind } from '../../utils/jarKind';
import { DonationsScreen } from '../ownJars/DonationsScreen';
import { ReturnSheet } from './ReturnSheet';
import { goalPct, isReadFromMonobank, listOwnJars, ownJarDataset, removeOwnJar, renameOwnJar, setOwnJarArchived, setOwnJarStatement } from '../../utils/ownJars';
import { listCampaigns, shareIdOf, type CampaignMeta } from '../../utils/campaignStore';
import { archiveYear, goalOutcome, isArchived } from '../../utils/archive';
import { downloadCSV, manualRowsToCSVString, rawDonationsToManualRows } from '../../utils/csvExporter';
import { normalizeDonations, parseCSV } from '../../utils/csvParser';
import { aggregateDonations } from '../../utils/dataAggregator';
import { GrowthSection, MoneySection, StatsGrid, SupportersSection } from './ArchiveStory';
import { ArchivedHeader } from './ArchivedHeader';
import { ActionsSheet } from '../upload/ActionsSheet';
import { copyText } from '../../utils/clipboard';
import { fmtUah, jarShareLink } from '../../utils/friendJars';
import { ArrowLeftIcon, ArrowRightIcon, CheckIcon, DownloadIcon, EditIcon, ImageIcon, LinkIcon, UndoIcon, UploadIcon, XIcon } from '../../icons';

const longDate = (ms: number) => new Date(ms).toLocaleDateString('uk-UA', { day: 'numeric', month: 'long', year: 'numeric' });
const shortDay = (ms: number) => new Date(ms).toLocaleDateString('uk-UA', { day: 'numeric', month: 'short' });

/** One of the user's own friendly jars, closed: what it raised against its own goal, the main jar it fed
 * (opening that project's archive page when it is archived too), how the amount grew, and its history.
 * With the jar's statement (asked for from the bank's support) it tells the same story a project does,
 * and makes cards. */
export function ArchivedOwnJar({ id }: { id: string }) {
  const { t } = useTranslation('archive');
  const { t: tInsights } = useTranslation('insights');
  const { dispatch, handleLoadCampaigns } = useAppContext();
  const [jar, setJar] = useState<OwnJar | null | 'missing'>(null);
  const [mainProject, setMainProject] = useState<CampaignMeta | null>(null);
  const [reading, setReading] = useState(false);
  const [statementError, setStatementError] = useState<string | null>(null);
  const [typing, setTyping] = useState(false);
  const [returning, setReturning] = useState(false);
  const [menu, setMenu] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    listOwnJars()
      .then((all) => {
        const found = all.find((j) => j.id === id) ?? null;
        setJar(found ?? 'missing');
        const short = found?.main?.shortId;
        if (short) return listCampaigns().then((cs) => setMainProject(cs.find((c) => isArchived(c) && shareIdOf(c) === short) ?? null));
      })
      .catch(() => setJar('missing'));
  }, [id]);

  // the statement's numbers, when there is one
  const told = useMemo(() => {
    if (!jar || jar === 'missing' || !jar.statement) return null;
    const { donations, withdrawals, currentBalance } = normalizeDonations(jar.statement);
    return donations.length ? { donations, aggregates: aggregateDonations(donations, withdrawals, currentBalance) } : null;
  }, [jar]);

  const back = () => dispatch({ type: 'ARCHIVE_VIEW', payload: null });
  if (jar === null) return null;
  if (jar === 'missing') {
    return (
      <div className="max-w-xl mx-auto py-10 text-center">
        <p className="text-sm text-gray-600">{t('page.loadError')}</p>
        <button onClick={back} className="btn-secondary mt-4">{t('list.title')}</button>
      </div>
    );
  }

  const pct = goalPct(jar.raised, jar.target);
  const main = jar.main;
  const mainTotal = mainProject?.summary.totalAmount ?? main?.raised;
  const share = mainTotal ? Math.round((jar.raised / mainTotal) * 100) : null;
  const history = jar.history ?? [];
  const maxPoint = Math.max(1, ...history.map((h) => h.raised));
  const card = 'rounded-2xl border border-gray-200 bg-white shadow-sm';

  const downloadHistory = () => {
    const rows = [['Дата', 'Зібрано, ₴'], ...history.map((h) => [new Date(h.at).toLocaleDateString('uk-UA'), h.raised.toFixed(2)])];
    return downloadCSV(rows.map((r) => r.map((v) => `"${v}"`).join(',')).join('\n'), `${(jar.name || 'banka').replace(/[\\/:*?"<>|]+/g, ' ')} — історія.csv`);
  };
  const addStatement = async (file: File | undefined) => {
    if (!file) return;
    setStatementError(null);
    setReading(true);
    try {
      const rows = await parseCSV(file);
      if (normalizeDonations(rows).donations.length === 0) setStatementError(t('statement.noDonations'));
      else setJar(await setOwnJarStatement(jar, rows));
    } catch {
      setStatementError(t('statement.readError'));
    } finally {
      setReading(false);
      if (fileRef.current) fileRef.current.value = '';
    }
  };
  const saveDonations = async (rows: RawDonation[]) => {
    setStatementError(null);
    setJar(await setOwnJarStatement(jar, rows));
    setTyping(false);
  };
  const removeStatement = async () => {
    if (!window.confirm(t('statement.removeConfirm'))) return;
    setJar(await setOwnJarStatement(jar, null));
  };
  const makeCards = async () => {
    const dataset = ownJarDataset(jar);
    if (!dataset) return;
    if (await handleLoadCampaigns([], { proceed: true, extra: [{ dataset, goal: jar.target }] })) {
      dispatch({ type: 'ARCHIVED_CARDS_OPENED', payload: { kind: 'ownJar', id: jar.id } });
    }
  };
  const stem = (jar.name || 'banka').replace(/[\\/:*?"<>|]+/g, ' ').trim() || 'banka';
  // the statement's total next to what the jar showed: a statement for part of the time reads short
  const statementTotal = told?.aggregates.totalAmount ?? 0;
  const mismatch = told && Math.abs(statementTotal - jar.raised) > Math.max(1, jar.raised * 0.01);
  const fileInput = (
    <input ref={fileRef} type="file" accept=".csv,.xls,.xlsx,text/csv,application/vnd.ms-excel" className="hidden" onChange={(e) => void addStatement(e.target.files?.[0])} />
  );

  const remove = async () => {
    if (!window.confirm(t('page.deleteConfirm', { name: jar.name || '—' }))) return;
    await removeOwnJar(jar.id);
    back();
  };

  // back to the list it belongs to: as a main jar, it becomes a project on its own donations
  const unarchive = async (kind: JarKind) => {
    if (kind === 'friendly') await setOwnJarArchived(jar, null);
    else if (!(await ownJarToProject(jar))) throw new Error('no donations');
    dispatch({ type: 'SECTION_CHANGED', payload: 'active' });
  };

  return (
    <div className="max-w-2xl mx-auto py-4 sm:py-8 space-y-4 animate-fade-in">
      <button onClick={back} className="flex items-center gap-1.5 py-2 text-sm font-medium text-gray-600 hover:text-gray-900">
        <ArrowLeftIcon className="h-4 w-4" />
        {t('page.back', { year: archiveYear(jar) })}
      </button>

      <ArchivedHeader
        name={jar.name}
        onRename={async (name) => setJar(await renameOwnJar(jar, name))}
        renaming={renaming}
        onRenamed={() => setRenaming(false)}
        facts={[t('page.ownClosedOn', { date: longDate(jar.archivedAt!) })]}
        reached={goalOutcome(jar.raised, jar.target, jar.goalReached)}
        onMenu={() => setMenu(true)}
      />

      <section className={`${card} p-5 space-y-2.5`}>
        <p className="text-sm text-gray-600">{t('page.ownRaised')}</p>
        <p className="text-4xl font-extrabold tracking-tight text-gray-900">{fmtUah(jar.raised)} ₴</p>
        {pct !== null && (
          <>
            <div className="h-2.5 overflow-hidden rounded-full bg-gray-100">
              <div className={`h-full rounded-full ${pct >= 100 ? 'bg-green-500' : 'bg-indigo-500'}`} style={{ width: `${Math.min(100, pct)}%` }} />
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">{t('page.ownGoal', { goal: fmtUah(jar.target!) })}</span>
              <span className={`font-bold ${pct >= 100 ? 'text-green-700' : 'text-indigo-700'}`}>{pct}%</span>
            </div>
          </>
        )}
      </section>

      {main && (
        <button
          onClick={mainProject ? () => dispatch({ type: 'ARCHIVE_VIEW', payload: { kind: 'project', id: mainProject.id } }) : undefined}
          disabled={!mainProject}
          className={`${card} flex w-full items-center gap-3 p-4 text-left ${mainProject ? 'hover:border-indigo-300' : 'cursor-default'}`}
        >
          <span className="min-w-0 flex-1">
            <span className="block text-xs text-gray-600">{t('page.mainJar')}</span>
            <span className="block font-semibold text-gray-900">
              {mainProject?.name ?? main.title ?? '—'}
              {mainTotal !== undefined && <> · <span className="whitespace-nowrap">{fmtUah(mainTotal)} ₴</span></>}
            </span>
            {share !== null && <span className="block text-xs text-gray-600">{t('page.myShare', { pct: share })}</span>}
          </span>
          {mainProject && <ArrowRightIcon className="h-4 w-4 shrink-0 text-gray-500" />}
        </button>
      )}

      {told ? (
        <>
          <StatsGrid aggregates={told.aggregates} />
          {mismatch && (
            <p role="status" className="rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
              {/* only the facts: the app can't tell why they differ */}
              {t('statement.mismatch', {
                statement: fmtUah(statementTotal),
                raised: fmtUah(jar.raised),
                diff: `${statementTotal > jar.raised ? '+' : '−'}${fmtUah(Math.abs(statementTotal - jar.raised))}`,
              })}
            </p>
          )}
          <GrowthSection aggregates={told.aggregates} donations={told.donations} goal={jar.target} />
          <SupportersSection donations={told.donations} />
          <MoneySection aggregates={told.aggregates} />
        </>
      ) : (
        <section className={`${card} p-4 space-y-3`}>
          <h3 className="text-sm font-semibold text-gray-900">{t('statement.title')}</h3>
          <p className="text-sm leading-relaxed text-gray-600">{t('statement.addText')}</p>
          {statementError && (
            <p role="alert" className="text-sm text-red-700">
              {statementError}
            </p>
          )}
          <button onClick={() => fileRef.current?.click()} disabled={reading} className="btn-secondary flex w-full items-center justify-center gap-2">
            {reading ? t('statement.reading') : t('statement.add')}
          </button>
          <button onClick={() => setTyping(true)} disabled={reading} className="btn-secondary w-full">
            {t('statement.manual')}
          </button>
          {fileInput}
        </section>
      )}

      {!told && history.length > 1 && (
        <section className={`${card} p-4 space-y-2`}>
          <h3 className="text-sm font-semibold text-gray-900">{t('page.growth')}</h3>
          <div role="img" aria-label={t('page.growth')} className="flex h-24 items-end gap-1">
            {history.map((h) => (
              <div key={h.at} className="flex-1 rounded-t bg-indigo-300" style={{ height: `${Math.max(3, Math.round((h.raised / maxPoint) * 96))}px` }} />
            ))}
          </div>
          <div className="flex justify-between text-[11px] text-gray-600">
            <span>{shortDay(history[0].at)}</span>
            <span>{shortDay(history[history.length - 1].at)}</span>
          </div>
        </section>
      )}

      {(history.length > 0 || told) && (
        <section className={`${card} overflow-hidden`}>
          {told && (
            <button
              onClick={() => void downloadCSV(manualRowsToCSVString(rawDonationsToManualRows(jar.statement!)), `${stem}.csv`)}
              className="flex w-full items-center gap-3 border-b border-gray-100 px-4 py-3 text-left hover:bg-gray-50 transition-colors"
            >
              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
                <DownloadIcon className="h-4 w-4" />
              </span>
              <span>
                <span className="block text-sm font-semibold text-gray-900">{t('statement.title')}</span>
                <span className="block text-xs text-gray-600">{t('page.statementNote', { count: told.aggregates.donationCount })}</span>
              </span>
            </button>
          )}
          {history.length > 0 && (
          <button onClick={() => void downloadHistory()} className="flex w-full items-center gap-3 px-4 py-3 text-left hover:bg-gray-50 transition-colors">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-indigo-50 text-indigo-600">
              <DownloadIcon className="h-4 w-4" />
            </span>
            <span>
              <span className="block text-sm font-semibold text-gray-900">{t('page.history')}</span>
              <span className="block text-xs text-gray-600">{t('page.historyNote')}</span>
            </span>
          </button>
          )}
        </section>
      )}

      {told && (
        <button onClick={() => void makeCards()} className="btn-primary flex w-full items-center justify-center gap-2">
          <ImageIcon className="h-4 w-4" />
          {t('page.cards')}
        </button>
      )}

      {told && fileInput}
      {told && (reading || statementError) && (
        <p role={statementError ? 'alert' : 'status'} className={`text-center text-sm ${statementError ? 'text-red-700' : 'text-gray-600'}`}>
          {statementError ?? t('statement.reading')}
        </p>
      )}

      {menu && (
        <ActionsSheet
          title={jar.name || '—'}
          actions={[
            ...(jar.shortId
              ? [{
                  key: 'copy',
                  label: copied ? tInsights('friendsPage.linkCopied') : tInsights('friendsPage.copyLink'),
                  Icon: copied ? CheckIcon : LinkIcon,
                  onClick: () => void copyText(jarShareLink(jar.shortId!)).then(setCopied),
                }]
              : []),
            { key: 'rename', label: t('rename.button'), Icon: EditIcon, onClick: () => { setMenu(false); setRenaming(true); } },
            ...(told
              ? [
                  { key: 'donations', label: t('statement.edit'), Icon: EditIcon, onClick: () => { setMenu(false); setTyping(true); } },
                  { key: 'replace', label: t('statement.replace'), Icon: UploadIcon, onClick: () => { setMenu(false); fileRef.current?.click(); } },
                  { key: 'removeStatement', label: t('statement.remove'), Icon: XIcon, onClick: () => { setMenu(false); void removeStatement(); } },
                ]
              : []),
            { key: 'unarchive', label: t('page.unarchive'), Icon: UndoIcon, onClick: () => { setMenu(false); setReturning(true); } },
          ]}
          deleteLabel={t('page.delete')}
          onDelete={() => { setMenu(false); void remove(); }}
          onClose={() => { setMenu(false); setCopied(false); }}
        />
      )}

      {typing && (
        <DonationsScreen
          name={jar.name}
          rows={jar.statement}
          target={isReadFromMonobank(jar) ? jar.raised : undefined}
          onSave={(rows) => void saveDonations(rows)}
          onClose={() => setTyping(false)}
        />
      )}
      {returning && (
        <ReturnSheet name={jar.name} kind="friendly" fixed={isSurelyFriendly(jar)} noMain={!canBeMain(jar)} onConfirm={unarchive} onCancel={() => setReturning(false)} />
      )}
    </div>
  );
}
