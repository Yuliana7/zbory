import { useTranslation } from 'react-i18next';
import type { ReactNode } from 'react';
import { QuickStartOffer } from '../help/QuickStartOffer';
import { useBackup } from '../../hooks/useBackup';
import type { CampaignMeta } from '../../utils/campaignStore';

interface EmptyStateProps {
  /** «Додати банку»: the ways a jar comes in */
  options: ReactNode;
  onRestored: (campaigns: CampaignMeta[]) => void;
  onJarsRestored: () => void;
}

/** First run, nothing saved: the quick start on offer, then every way in, all on one phone screen. The
 * longer story is in the quick start and the guide, not here, so a returning user has little to skim. */
export function EmptyState({ options, onRestored, onJarsRestored }: EmptyStateProps) {
  const { t } = useTranslation('upload');
  const backup = useBackup({ onRestored, onJarsRestored });
  return (
    <div className="max-w-md mx-auto animate-fade-in">
      <QuickStartOffer />
      <h2 className="mb-3 text-2xl font-bold text-gray-900">{t('addJarTitle')}</h2>
      {options}
      <p className="mt-4 text-center text-sm text-gray-500">
        {t('newOptions.newDevice')}{' '}
        <button onClick={backup.pickRestore} className="font-semibold text-indigo-600 hover:text-indigo-800">
          {t('newOptions.restore')}
        </button>
      </p>
      {backup.input}
      {backup.message && <p role="status" className={`mt-2 text-center text-sm ${backup.message.bad ? 'text-red-600' : 'text-green-700'}`}>{backup.message.text}</p>}
    </div>
  );
}
