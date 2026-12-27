import { useTranslation } from 'react-i18next';
import type { PaceGroup, PaceRow } from '../../../utils/jarPace';

interface PaceGroupPanelProps {
  group: PaceGroup;
  rows: PaceRow[];
  onChange: (group: PaceGroup) => void;
}

/** «Темп зборів»: which jars the card compares. A friendly jar is usually a fraction of a main one, so each
 * kind is compared on its own unless all are asked for. */
export function PaceGroupPanel({ group, rows, onChange }: PaceGroupPanelProps) {
  const { t } = useTranslation('export');
  const count = (g: PaceGroup) => rows.filter((r) => g === 'all' || r.kind === g).length;
  return (
    <div className="bg-white border border-gray-200 rounded-xl p-4">
      <p id="pace-group-label" className="mb-1.5 text-xs text-gray-500">{t('paceGroup.label')}</p>
      <div role="radiogroup" aria-labelledby="pace-group-label" className="grid grid-cols-3 gap-1 rounded-xl border border-gray-200 bg-gray-50 p-1">
        {(['main', 'friendly', 'all'] as const).map((g) => (
          <button
            key={g}
            type="button"
            role="radio"
            aria-checked={group === g}
            onClick={() => onChange(g)}
            className={`rounded-lg px-2 py-2 text-sm transition-colors ${group === g ? 'bg-white font-semibold text-indigo-700 shadow-sm' : 'font-medium text-gray-600 hover:text-gray-900'}`}
          >
            {t(`paceGroup.${g}`)} <span className="text-gray-500">{count(g)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
