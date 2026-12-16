import type { ReactNode } from 'react';
import { useTranslation } from 'react-i18next';
import { fmtUah } from '../../utils/friendJars';
import { goalPct } from '../../utils/ownJars';
import { ArrowRightIcon, CheckIcon } from '../../icons';

/** A jar's progress to its goal; nothing without a goal. */
function GoalBar({ raised, goal }: { raised: number; goal?: number }) {
  const { t } = useTranslation('upload');
  const pct = goalPct(raised, goal);
  if (pct === null) return null;
  const left = Math.max(0, goal! - raised);
  return (
    <div className="mt-1.5">
      <div className="h-1.5 overflow-hidden rounded-full bg-gray-100">
        <div className={`h-full rounded-full ${pct >= 100 ? 'bg-green-500' : 'bg-indigo-500'}`} style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
      <p className="mt-1 text-xs text-gray-500">
        {t('ownJars.ofGoal', { pct, goal: fmtUah(goal!) })} · {left > 0 ? t('ownJars.left', { amount: fmtUah(left) }) : t('ownJars.reached')}
      </p>
    </div>
  );
}

interface JarRowProps {
  name: string;
  badge?: string;
  /** dates, donations, the amount: the line under the name */
  meta: ReactNode;
  raised: number;
  goal?: number;
  /** where it comes from, or what it is for */
  note?: ReactNode;
  /** there is another jar to compare it with */
  selectable: boolean;
  selected: boolean;
  onToggle: () => void;
  onEdit: () => void;
  onOpen: () => void;
  disabled?: boolean;
}

/** An active jar in the lists, main or friendly: the same controls for both. «Редагувати» opens everything
 * that can be done to it, «Аналітика» its page, and the circle picks it for «Аналізувати разом». */
export function JarRow({ name, badge, meta, raised, goal, note, selectable, selected, onToggle, onEdit, onOpen, disabled }: JarRowProps) {
  const { t } = useTranslation('campaigns');
  return (
    <li
      className={`px-4 py-3 bg-white border rounded-xl shadow-sm transition-colors ${
        selected ? 'border-indigo-400 bg-indigo-50/40' : 'border-gray-200 hover:border-indigo-300'
      }`}
    >
      {/* phone: info on top, buttons under it; desktop: everything on one line */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-4">
        <div className="flex flex-1 min-w-0 items-start gap-3">
          {selectable && (
            <button
              onClick={onToggle}
              title={t('select')}
              aria-label={`${t('select')}: ${name}`}
              aria-pressed={selected}
              className={`mt-0.5 shrink-0 w-5 h-5 rounded-full border-2 flex items-center justify-center transition-colors ${
                selected ? 'bg-indigo-600 border-indigo-600 text-white' : 'border-gray-300 text-transparent hover:border-indigo-400'
              }`}
            >
              <CheckIcon className="w-3 h-3" />
            </button>
          )}
          <div className="flex-1 min-w-0 text-left">
            <p className="flex items-center gap-2 text-sm font-semibold text-gray-900">
              <span className="truncate">{name}</span>
              {badge && <span className="shrink-0 rounded-full bg-gray-100 px-2 py-0.5 text-[11px] font-medium text-gray-500">{badge}</span>}
            </p>
            <p className="text-xs text-gray-500 mt-0.5">{meta}</p>
            <GoalBar raised={raised} goal={goal} />
            {note}
          </div>
        </div>
        <div className="flex gap-2 sm:shrink-0">
          <button onClick={onEdit} className="px-4 py-2 text-sm font-medium bg-gray-100 hover:bg-gray-200 text-gray-800 rounded-lg transition-colors">
            {t('modify')}
          </button>
          {/* the main action goes last (rightmost); full width on a phone, a sensible fixed width on desktop */}
          <button
            onClick={onOpen}
            disabled={disabled}
            className="flex-1 sm:flex-none sm:w-48 flex items-center justify-center gap-1.5 px-3 py-2 text-sm font-semibold bg-indigo-600 hover:bg-indigo-700 disabled:opacity-60 text-white rounded-lg transition-colors"
          >
            {t('proceed')}
            <ArrowRightIcon className="w-3.5 h-3.5" />
          </button>
        </div>
      </div>
    </li>
  );
}
