import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import type { RawDonation } from '../../types';
import { manualRowsToRawDonations, rawDonationsToManualRows, releaseDerivedBalances } from '../../utils/csvExporter';
import { ArrowLeftIcon } from '../../icons';
import { ManualEntryEditor } from '../upload/ManualEntryEditor';

interface DonationsScreenProps {
  name: string;
  /** what the jar already has, to correct or add to */
  rows?: RawDonation[];
  /** the jar's amount as Monobank shows it, to check what's typed in against */
  target?: number;
  /** an empty table can be saved: it takes the donations away */
  allowEmpty?: boolean;
  busy?: boolean;
  onSave: (rows: RawDonation[]) => void;
  onClose: () => void;
}

/** A jar's donations typed in by hand, for one Monobank gives no history for. A statement with the bank's
 * own balances opens in the full table; anything typed in here shows just the day, amount, name and comment. */
export function DonationsScreen({ name, rows, target, allowEmpty, busy, onSave, onClose }: DonationsScreenProps) {
  const { t } = useTranslation('upload');
  const initial = useMemo(() => (rows ? releaseDerivedBalances(rawDonationsToManualRows(rows)) : undefined), [rows]);
  const byDay = !initial?.some((r) => r.balance !== '');
  return (
    <div className="fixed inset-0 z-[150] overflow-y-auto bg-gray-50 px-4 pb-[env(safe-area-inset-bottom)] text-left" style={{ paddingTop: 'var(--safe-top)' }}>
      <div className={`${byDay ? 'max-w-3xl' : 'max-w-6xl'} mx-auto py-8 animate-fade-in`}>
        <button onClick={onClose} className="mb-4 flex items-center gap-1.5 text-sm font-medium text-gray-500 hover:text-gray-800">
          <ArrowLeftIcon className="w-4 h-4" />
          {t('donations.back')}
        </button>
        <h2 className="mb-2 text-2xl font-bold text-gray-900 [overflow-wrap:anywhere]">{t('donations.title', { name: name || '—' })}</h2>
        <ManualEntryEditor
          initialRows={initial}
          onProceed={(r) => onSave(manualRowsToRawDonations(r))}
          isLoading={busy}
          byDay={byDay}
          target={target}
          allowEmpty={allowEmpty}
          subtitle={t('donations.hint')}
          proceedLabel={t('donations.save')}
        />
      </div>
    </div>
  );
}
