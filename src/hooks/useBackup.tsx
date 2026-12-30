import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { saveBlob } from '../utils/download';
import { buildBackup, listCampaigns, parseBackup, restoreBackup, type CampaignMeta } from '../utils/campaignStore';

const KEY = 'zbory.lastBackupAt';

const readLast = () => {
  try {
    return Number(localStorage.getItem(KEY)) || null;
  } catch {
    return null;
  }
};

export interface BackupMessage {
  text: string;
  bad: boolean;
}

/** Saving every project to one file and bringing it back: shared by the footer below and the archive's menu.
 * Render `input` somewhere on the page; `pickRestore` opens it. */
export function useBackup({ onRestored, onJarsRestored }: { onRestored: (campaigns: CampaignMeta[]) => void; onJarsRestored?: () => void }) {
  const { t } = useTranslation('campaigns');
  const inputRef = useRef<HTMLInputElement>(null);
  const [last, setLast] = useState(readLast);
  const [message, setMessage] = useState<BackupMessage | null>(null);

  const create = async () => {
    setMessage(null);
    try {
      const now = Date.now();
      const backup = await buildBackup(now);
      const day = new Date(now).toLocaleDateString('sv-SE');
      await saveBlob(new Blob([JSON.stringify(backup)], { type: 'application/json' }), `zbory-backup-${day}.json`);
      setLast(now);
      try {
        localStorage.setItem(KEY, String(now));
      } catch {
        /* only the note is lost */
      }
    } catch {
      setMessage({ text: t('backup.failed'), bad: true });
    }
  };

  const restore = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setMessage(null);
    const backup = parseBackup(await file.text());
    if (!backup) {
      setMessage({ text: t('backup.invalid'), bad: true });
      return;
    }
    const result = await restoreBackup(backup);
    onRestored(await listCampaigns());
    const jars = result.ownJars > 0 ? ` · ${t('backup.restoredJars', { n: result.ownJars })}` : '';
    const names = result.ownNames ? ` · ${t('backup.restoredName')}` : '';
    setMessage({ text: t('backup.restored', { ...result }) + jars + names, bad: false });
    onJarsRestored?.();
  };

  const lastNote = last ? t('backup.last', { when: new Date(last).toLocaleDateString('uk-UA') }) : t('backup.never');
  const input = <input ref={inputRef} type="file" accept=".json,application/json" onChange={restore} className="hidden" />;
  return { create, pickRestore: () => inputRef.current?.click(), input, lastNote, message, clearMessage: () => setMessage(null) };
}
