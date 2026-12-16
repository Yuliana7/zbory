import { useId } from 'react';
import { useTranslation } from 'react-i18next';
import type { JarKind } from '../utils/jarKind';

/** «Яка це банка?»: main or friendly, each with a line on what that means. */
export function JarKindPicker({ value, onChange, disabled }: { value: JarKind | null; onChange: (kind: JarKind) => void; disabled?: boolean }) {
  const { t } = useTranslation('upload');
  const labelId = useId();
  return (
    <div>
      <p id={labelId} className="mb-2 text-sm font-semibold text-gray-900">
        {t('jarKind.label')}
      </p>
      <div role="radiogroup" aria-labelledby={labelId} className="grid grid-cols-2 gap-2">
        {(['main', 'friendly'] as const).map((kind) => (
          <button
            key={kind}
            type="button"
            role="radio"
            aria-checked={value === kind}
            disabled={disabled}
            onClick={() => onChange(kind)}
            className={`rounded-xl border p-3 text-left transition-colors ${
              value === kind ? 'border-indigo-500 bg-indigo-50 ring-1 ring-indigo-500' : 'border-gray-200 bg-white hover:border-indigo-300'
            }`}
          >
            <span className={`block text-sm font-semibold ${value === kind ? 'text-indigo-700' : 'text-gray-900'}`}>{t(`jarKind.${kind}`)}</span>
            <span className="mt-1 block text-xs leading-snug text-gray-600">{t(`jarKind.${kind}Hint`)}</span>
          </button>
        ))}
      </div>
    </div>
  );
}
