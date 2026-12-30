import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '../../../context/AppContext';
import { NewProjectOptions } from '../NewProjectOptions';
import type { CampaignAction } from '../CampaignActionsSheet';
import { CampaignList } from '../CampaignList';
import { EmptyState } from '../EmptyState';
import { BackupControls } from '../BackupControls';
import { loadSession, clearSession } from '../../../utils/session';
import { listCampaigns, type CampaignMeta } from '../../../utils/campaignStore';
import { listOwnJars, ownJarForCompare } from '../../../utils/ownJars';
import type { OwnJar } from '../../../types';
import { OwnJarsTab } from '../../ownJars/OwnJarsTab';
import { isArchived, ownJarsOnTheirOwn } from '../../../utils/archive';
import { ArrowLeftIcon, ArrowRightIcon, SaveIcon, XIcon } from '../../../icons';
import { SectionHeading } from '../../SectionHeading';
import { TopAction } from '../../TopAction';

interface HomeScreenProps {
  onFile: (file: File) => void;
  onMonobank: () => void;
  onManual: () => void;
  onAction: (campaign: CampaignMeta, action: CampaignAction) => void;
}

/** «Активні»: the autosave restore offer, «Додати банку» on top, then the active main jars and the user's
 * own friendly jars, each in its own section. Closed ones live in the archive. A first run with nothing
 * saved shows just the ways to start. */
export function HomeScreen({ onFile, onMonobank, onManual, onAction }: HomeScreenProps) {
  const { t } = useTranslation('upload');
  const { t: tCampaigns } = useTranslation('campaigns');
  const { state, handleRestoreSession, handleLoadCampaigns } = useAppContext();
  const { app, isLoading } = state;
  const [savedSession, setSavedSession] = useState(() => loadSession());
  // «Додати банку»: the ways a jar comes in, in place of the lists
  const [adding, setAdding] = useState(false);

  // null = not loaded yet (avoids flashing the empty state before we know)
  const [campaigns, setCampaigns] = useState<CampaignMeta[] | null>(null);
  const [ownJars, setOwnJars] = useState<OwnJar[] | null>(null);
  const loadOwnJars = () => listOwnJars().then((all) => setOwnJars(all.filter((j) => !isArchived(j)))).catch(() => setOwnJars([]));

  // The lists are refetched whenever the loaded data clears (coming back from a project, saving
  // one from the preview), and on the first mount.
  useEffect(() => {
    if (app.donations) return;
    listCampaigns().then((all) => setCampaigns(all.filter((c) => !isArchived(c)))).catch(() => setCampaigns([]));
    loadOwnJars();
  }, [app.donations]);

  const loaded = campaigns !== null && ownJars !== null;
  // «Додати банку»: the same ways in from either view; a friendly jar added by link lands in this list
  const options = (
    <NewProjectOptions
      onFileSelect={onFile}
      onMonobankClick={onMonobank}
      onManualClick={onManual}
      isLoading={isLoading}
      onLinkAdded={() => {
        loadOwnJars();
        setAdding(false);
      }}
    />
  );
  // «Аналізувати разом» takes jars from both lists; one since deleted or archived drops out by itself
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const toggle = (id: string) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const pickedCampaigns = (campaigns ?? []).filter((c) => selected.has(c.id));
  const pickedJars = (ownJars ?? []).filter((j) => selected.has(j.id));
  const picked = pickedCampaigns.length + pickedJars.length;
  const selectable = (campaigns?.length ?? 0) + (ownJars?.length ?? 0) >= 2;
  const compare = () => {
    const onTheirOwn = new Set(ownJarsOnTheirOwn(pickedCampaigns, pickedJars));
    return handleLoadCampaigns(pickedCampaigns.map((c) => c.id), {
      proceed: true,
      extra: pickedJars.map((j) => ({ dataset: ownJarForCompare(j, !onTheirOwn.has(j)), goal: j.target })),
    });
  };
  const hasAnything = loaded && (campaigns.length > 0 || ownJars.length > 0);

  return (
    <div className="pb-8">
      {/* Restore autosaved session */}
      {savedSession && (
        <div className="max-w-xl mx-auto mb-8 flex items-center gap-3 px-4 py-3 bg-indigo-50 border border-indigo-200 rounded-xl animate-fade-in">
          <SaveIcon className="w-5 h-5 text-indigo-500 shrink-0" />
          <div className="flex-1 min-w-0 text-left">
            <p className="text-sm font-medium text-indigo-900">
              {t('restore.title', {
                name: savedSession.fileName ?? t('restore.manualData'),
                count: savedSession.rawData.length,
              })}
            </p>
            <p className="text-xs text-indigo-500 mt-0.5">{new Date(savedSession.savedAt).toLocaleString('uk-UA')}</p>
          </div>
          <button
            onClick={async () => {
              if (!(await handleRestoreSession())) {
                clearSession();
                setSavedSession(null);
              }
            }}
            className="shrink-0 px-3 py-1.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors"
          >
            {t('restore.button')}
          </button>
          <button
            onClick={() => {
              clearSession();
              setSavedSession(null);
            }}
            title={t('restore.dismiss')}
            className="shrink-0 p-1.5 text-indigo-400 hover:text-indigo-600 rounded-lg transition-colors"
          >
            <XIcon className="w-4 h-4" />
          </button>
        </div>
      )}

      {!loaded ? null : adding ? (
        <div className="max-w-md mx-auto">
          <div className="mb-4 flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold text-gray-900">{t('addJarTitle')}</h2>
            <button onClick={() => setAdding(false)} className="flex shrink-0 items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-gray-800">
              <ArrowLeftIcon className="w-4 h-4" />
              {t('addJarBack')}
            </button>
          </div>
          {options}
        </div>
      ) : hasAnything ? (
        // one screen: «Додати банку» over both lists, the main jars and the user's own friendly jars apart
        <div className="max-w-3xl mx-auto">
          <div className="mb-6 flex items-center justify-between gap-3">
            <h2 className="text-2xl font-bold text-gray-900">{t('view.title')}</h2>
            <TopAction onClick={() => setAdding(true)} label={t('addJarTitle')} />
          </div>
          <div className="space-y-8">
            {campaigns.length > 0 && (
              <section aria-labelledby="home-main">
                <SectionHeading id="home-main" title={t('view.saved')} />
                <CampaignList campaigns={campaigns} onCampaignsChange={setCampaigns} onAction={onAction} selectable={selectable} selected={selected} onToggle={toggle} />
              </section>
            )}
            {ownJars.length > 0 && (
              <section aria-labelledby="home-own">
                <OwnJarsTab jars={ownJars} onJarsChange={setOwnJars} selectable={selectable} selected={selected} onToggle={toggle} />
              </section>
            )}
          </div>
          {/* stays in sight while the second jar is looked for in the other list */}
          {picked >= 2 && (
            <div className="sticky z-10 mt-4" style={{ bottom: 'calc(var(--safe-bottom) + 1rem)' }}>
              <button
                onClick={() => void compare()}
                disabled={isLoading}
                className="w-full px-4 py-3 text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-xl shadow-lg transition-colors animate-fade-in"
              >
                {tCampaigns('analyzeTogether', { count: picked })}
                <ArrowRightIcon className="inline-block w-3.5 h-3.5 ml-1 align-middle" />
              </button>
            </div>
          )}
        </div>
      ) : (
        <EmptyState options={options} onRestored={(all) => setCampaigns(all.filter((c) => !isArchived(c)))} onJarsRestored={loadOwnJars} />
      )}
      {hasAnything && <BackupControls hasProjects={hasAnything} onRestored={(all) => setCampaigns(all.filter((c) => !isArchived(c)))} onJarsRestored={loadOwnJars} />}
    </div>
  );
}
