import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { OwnJar } from '../../types';
import { attachJarLink, isReadFromMonobank, listOwnJars, saveOwnJar, setOwnJarArchived, setOwnJarMain, setOwnJarStatement } from '../../utils/ownJars';
import { isArchived } from '../../utils/archive';
import { OwnJarArchiveSheet } from '../archive/OwnJarArchiveSheet';
import { BottomSheet } from '../BottomSheet';
import { SpinnerIcon } from '../../icons';
import { DonationsScreen } from './DonationsScreen';
import { OwnJarMainScreen } from './OwnJarMainScreen';

export type OwnJarEditor = 'donations' | 'items' | 'link' | 'archive';

interface OwnJarEditorsProps {
  jar: OwnJar;
  /** which one is open */
  editor: OwnJarEditor;
  /** the jar as saved after a change */
  onChange: (jar: OwnJar) => void;
  onArchived: (jar: OwnJar) => void;
  onClose: () => void;
}

/** The screens that change one friendly jar, opened from «Редагувати» in the list and from the jar's
 * analytics: its donations, what the main jar buys, its link, and the archive. Each saves what it changes. */
export function OwnJarEditors({ jar, editor, onChange, onArchived, onClose }: OwnJarEditorsProps) {
  // the jar as it is when a save starts: «На що збираємо» saves on every change
  const latest = useRef(jar);
  latest.current = jar;

  if (editor === 'items') {
    return <OwnJarMainScreen jar={jar} onSave={(main) => void setOwnJarMain(latest.current, main).then(onChange)} onClose={onClose} />;
  }
  if (editor === 'donations') {
    const read = isReadFromMonobank(jar);
    return (
      <DonationsScreen
        name={jar.name}
        rows={jar.statement}
        target={read ? jar.raised : undefined}
        allowEmpty={read && !!jar.statement}
        onSave={(rows) =>
          void setOwnJarStatement(latest.current, rows.length ? rows : null).then((next) => {
            onChange(next);
            onClose();
          })
        }
        onClose={onClose}
      />
    );
  }
  if (editor === 'archive') {
    return (
      <OwnJarArchiveSheet
        jar={jar}
        onConfirm={(goalReached, archivedAt) =>
          void setOwnJarArchived(goalReached === undefined ? latest.current : { ...latest.current, goalReached }, archivedAt).then((next) => {
            onClose();
            onArchived(next);
          })
        }
        onCancel={onClose}
      />
    );
  }
  return <JarLinkSheet jar={jar} onChange={onChange} onClose={onClose} />;
}

/** A jar known only through the token gets its link: to copy it, find its main jar, read it without the token. */
function JarLinkSheet({ jar, onChange, onClose }: { jar: OwnJar; onChange: (jar: OwnJar) => void; onClose: () => void }) {
  const { t } = useTranslation('upload');
  const { t: tExport } = useTranslation('export');
  const [value, setValue] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const save = async () => {
    if (!value.trim()) return;
    setBusy(true);
    try {
      const others = (await listOwnJars()).filter((j) => !isArchived(j));
      const res = await attachJarLink(jar, value.trim(), others);
      if ('error' in res) return setError(tExport(`friends.jarErrors.${res.error}`));
      await saveOwnJar(res.jar);
      onChange(res.jar);
      onClose();
    } catch {
      setError(tExport('friends.jarErrors.unexpected'));
    } finally {
      setBusy(false);
    }
  };

  return (
    <BottomSheet titleId="own-jar-link" busy={busy} onClose={onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          void save();
        }}
        className="space-y-4"
      >
        <div>
          <h3 id="own-jar-link" className="text-lg font-bold text-gray-900">{t('ownJars.addLink')}</h3>
          <p className="mt-1 text-sm text-gray-600">{t('ownJars.linkWhy')}</p>
        </div>
        <input
          autoFocus
          value={value}
          onChange={(e) => {
            setValue(e.target.value);
            setError(null);
          }}
          placeholder="send.monobank.ua/jar/…"
          inputMode="url"
          autoCapitalize="off"
          autoCorrect="off"
          spellCheck={false}
          aria-label={t('ownJars.placeholder')}
          className="w-full px-3 py-2 rounded-lg border border-gray-300 bg-white text-base text-gray-900 focus:outline-none focus:ring-2 focus:ring-indigo-400"
        />
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <div className="flex flex-col gap-2">
          <button type="submit" disabled={busy || !value.trim()} className="btn-primary flex items-center justify-center disabled:opacity-50">
            {busy ? <SpinnerIcon className="w-5 h-5 animate-spin" /> : t('ownJars.saveLink')}
          </button>
          <button type="button" onClick={onClose} disabled={busy} className="btn-secondary">
            {t('monobank.cancel')}
          </button>
        </div>
      </form>
    </BottomSheet>
  );
}
