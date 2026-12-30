import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { fmtUah } from '../../utils/friendJars';
import type { JarKind } from '../../utils/jarKind';
import { SpinnerIcon } from '../../icons';
import { BottomSheet } from '../BottomSheet';
import { JarKindPicker } from '../JarKindPicker';

/** What the new jar is known from: its donations (a file or the table), or its public link. */
export type NewJarSource =
  | { from: 'rows'; count: number; amount: number; name: string }
  /** `feeds`: Monobank says it pays into another jar, so it is friendly (the main jar's title, '' = not read) */
  | { from: 'link'; amount: number; name: string; feeds?: string };

export interface NewJarAnswer {
  kind: JarKind;
  name: string;
  goal?: number;
  /** go on to type its donations in */
  donations: boolean;
}

const parseGoal = (raw: string) => {
  const n = Number(raw.replace(/\s/g, '').replace(',', '.'));
  return Number.isFinite(n) && n > 0 ? n : undefined;
};

/** Asked of every jar that comes in without Monobank saying what it is: main or friendly. A file or typed-in
 * donations don't name the jar either, so its name and goal are set here too; a link brings both. */
export function NewJarSheet({ source, onConfirm, onCancel }: { source: NewJarSource; onConfirm: (answer: NewJarAnswer) => Promise<void>; onCancel: () => void }) {
  const { t } = useTranslation('upload');
  const known = source.from === 'link' && source.feeds !== undefined;
  const [kind, setKind] = useState<JarKind | null>(known ? 'friendly' : null);
  const [name, setName] = useState(source.name);
  const [goal, setGoal] = useState('');
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const confirm = async (donations: boolean) => {
    if (!kind) return;
    setBusy(true);
    setFailed(false);
    try {
      await onConfirm({ kind, name: name.trim(), goal: parseGoal(goal), donations });
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const link = source.from === 'link';
  const field = 'w-full rounded-lg border border-gray-200 bg-white px-3 py-2 text-base text-gray-900 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100';
  // a friendly jar typed or uploaded shows up in the list by its name alone
  const ready = kind !== null && (link || kind === 'main' || name.trim() !== '');

  return (
    <BottomSheet titleId="new-jar-title" busy={busy} onClose={onCancel}>
      <div>
        <h3 id="new-jar-title" className="text-lg font-bold text-gray-900">
          {t('newJar.title')}
        </h3>
        <p className="mt-1 text-sm text-gray-600 [overflow-wrap:anywhere]">
          {link ? t('newJar.read', { name: source.name || '—', amount: fmtUah(source.amount) }) : t('newJar.rows', { count: source.count, amount: fmtUah(source.amount) })}
        </p>
      </div>

      {known ? (
        <p className="rounded-xl bg-indigo-50 px-3.5 py-3 text-sm text-indigo-900">{source.feeds ? t('newJar.feeds', { main: source.feeds }) : t('newJar.feedsUnknown')}</p>
      ) : (
        <div>
          <JarKindPicker value={kind} onChange={setKind} disabled={busy} />
          {kind === null && <p className="mt-2 text-sm text-gray-500">{t('jarKind.pickFirst')}</p>}
        </div>
      )}

      {link ? (
        <p className="text-sm text-gray-600">
          {t('newJar.noHistory')} {kind === 'main' && t('newJar.mainNeedsDonations')}
        </p>
      ) : (
        <div className="space-y-3">
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-gray-600">{t('newJar.name')}</span>
            <input value={name} disabled={busy} placeholder={t('newJar.namePlaceholder')} onChange={(e) => setName(e.target.value)} className={field} />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-medium text-gray-600">{t('newJar.goal')}</span>
            <input value={goal} inputMode="decimal" disabled={busy} onChange={(e) => setGoal(e.target.value)} className={field} />
          </label>
        </div>
      )}

      {failed && (
        <p role="alert" className="text-sm text-red-700">
          {t('newJar.saveError')}
        </p>
      )}
      <div className="flex flex-col gap-2">
        {/* a main jar known by its link has nothing to show until its donations are in */}
        {!(link && kind === 'main') && (
          <button onClick={() => void confirm(false)} disabled={busy || !ready} className="btn-primary flex items-center justify-center gap-2 disabled:opacity-50">
            {busy && <SpinnerIcon className="h-4 w-4 animate-spin" />}
            {t('newJar.add')}
          </button>
        )}
        {link && kind && (
          <button onClick={() => void confirm(true)} disabled={busy} className={`${kind === 'main' ? 'btn-primary' : 'btn-secondary'} disabled:opacity-50`}>
            {kind === 'main' ? t('newJar.enterDonations') : t('newJar.addWithDonations')}
          </button>
        )}
        <button onClick={onCancel} disabled={busy} className="btn-secondary disabled:opacity-50">
          {t('newJar.cancel')}
        </button>
      </div>
    </BottomSheet>
  );
}
