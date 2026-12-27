import { useTranslation } from 'react-i18next';
import { Collapsible } from '../shared';

interface AmountsPanelProps {
  open: boolean;
  onToggle: () => void;
  blurred: boolean;
  onBlurredChange: (v: boolean) => void;
}

/** For the cards that list donors with their sums: blur the sums and keep the names and the order. */
export function AmountsPanel({ open, onToggle, blurred, onBlurredChange }: AmountsPanelProps) {
  const { t } = useTranslation('export');
  return (
    <Collapsible label={t('amountsPanel.title')} icon="🫥" open={open} onToggle={onToggle} badge={blurred ? t('amountsPanel.badge') : undefined} badgeColor="indigo">
      <button
        type="button"
        role="switch"
        aria-checked={blurred}
        onClick={() => onBlurredChange(!blurred)}
        className="flex w-full items-center gap-3 text-left"
      >
        <span className={`relative h-6 w-10 flex-shrink-0 rounded-full transition-colors ${blurred ? 'bg-indigo-600' : 'bg-gray-300'}`}>
          <span className={`absolute top-1 h-4 w-4 rounded-full bg-white shadow transition-transform ${blurred ? 'translate-x-5' : 'translate-x-1'}`} />
        </span>
        <span className="text-sm font-medium text-gray-800">{t('amountsPanel.toggle')}</span>
      </button>
      <p className="mt-2 text-xs leading-relaxed text-gray-500">{t('amountsPanel.note')}</p>
    </Collapsible>
  );
}
