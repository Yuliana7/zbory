import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BottomSheet } from '../BottomSheet';
import { useBackup } from '../../hooks/useBackup';
import { listCampaigns } from '../../utils/campaignStore';
import { listOwnJars } from '../../utils/ownJars';

/** The footer's «Копія»: save everything to one file, or bring a file back. `onRestored` lets the page
 * read its lists again. */
export function BackupSheet({ onClose, onRestored }: { onClose: () => void; onRestored: () => void }) {
  const { t } = useTranslation('help');
  const { t: tC } = useTranslation('campaigns');
  const backup = useBackup({ onRestored, onJarsRestored: onRestored });
  // nothing saved yet: only a restore makes sense
  const [hasData, setHasData] = useState<boolean | null>(null);
  useEffect(() => {
    void Promise.all([listCampaigns(), listOwnJars()]).then(([c, j]) => setHasData(c.length + j.length > 0)).catch(() => setHasData(false));
  }, [backup.message]);

  return (
    <BottomSheet titleId="backup-title" onClose={onClose}>
      <div>
        <h3 id="backup-title" className="text-lg font-bold text-gray-900">{t('backup.title')}</h3>
        <p className="mt-1 text-sm text-gray-600">{t('backup.text')}</p>
        {hasData && <p className="mt-2 text-xs text-gray-500">{backup.lastNote}. {tC('backup.hint')}</p>}
      </div>
      {backup.message && <p role="status" className={`text-sm ${backup.message.bad ? 'text-red-600' : 'text-green-700'}`}>{backup.message.text}</p>}
      <div className="flex flex-col gap-2">
        {hasData && <button onClick={() => void backup.create()} className="btn-primary">{t('backup.create')}</button>}
        <button onClick={backup.pickRestore} className={hasData === false ? 'btn-primary' : 'btn-secondary'}>{t('backup.restore')}</button>
        {backup.input}
        <button onClick={onClose} className="py-2 text-sm font-medium text-gray-500 hover:text-gray-800">{t('backup.close')}</button>
      </div>
    </BottomSheet>
  );
}
