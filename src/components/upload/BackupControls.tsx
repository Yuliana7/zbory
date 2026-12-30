import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { OwnNameSheet } from '../insights/OwnNameSheet';
import type { CampaignMeta } from '../../utils/campaignStore';
import { useBackup } from '../../hooks/useBackup';

/** One file with every project, to keep elsewhere or move to another device. It is what protects
 * the helper jars' history, which Monobank can't give back. */
export function BackupControls({ hasProjects, onRestored, onJarsRestored }: { hasProjects: boolean; onRestored: (campaigns: CampaignMeta[]) => void; onJarsRestored?: () => void }) {
  const { t } = useTranslation('campaigns');
  const backup = useBackup({ onRestored, onJarsRestored });
  const { t: tI } = useTranslation('insights');
  const [naming, setNaming] = useState(false);

  const link = 'font-medium text-indigo-600 hover:text-indigo-800 transition-colors';
  return (
    <div className="max-w-3xl mx-auto mt-8 pt-5 border-t border-gray-200 text-center text-xs text-gray-500 space-y-2">
      <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2">
        {hasProjects && <button onClick={backup.create} className={link}>{t('backup.create')}</button>}
        <button onClick={backup.pickRestore} className={link}>{t('backup.restore')}</button>
        {backup.input}
        {hasProjects && <button onClick={() => setNaming(true)} className={link}>{tI('ownName.open')}</button>}
      </div>
      {naming && <OwnNameSheet onClose={() => setNaming(false)} />}
      {hasProjects && <p>{backup.lastNote} · {t('backup.hint')}</p>}
      {backup.message && <p role="status" className={backup.message.bad ? 'text-red-600' : 'text-green-700'}>{backup.message.text}</p>}
    </div>
  );
}
