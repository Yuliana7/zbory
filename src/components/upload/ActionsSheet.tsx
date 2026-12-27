import { useEffect, type ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import { TrashIcon } from '../../icons';
import type { IconProps } from '../../icons/types';

export interface SheetAction {
  key: string;
  label: string;
  Icon: ComponentType<IconProps>;
  onClick: () => void;
  /** a small line under the label */
  note?: string;
}

interface ActionsSheetProps {
  title: string;
  actions: SheetAction[];
  /** leave both out for a menu with nothing to delete */
  deleteLabel?: string;
  onDelete?: () => void;
  onClose: () => void;
}

/** «Редагувати»: what can be done to a jar, main or friendly (also the archive's «⋯» menu). A bottom sheet on phones, a centered card on
 * larger screens. Anything heavy is a full screen of its own — this only chooses which one. */
export function ActionsSheet({ title, actions, deleteLabel, onDelete, onClose }: ActionsSheetProps) {
  const { t } = useTranslation('campaigns');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="screen-overlay z-[300] bg-black/40 flex items-end sm:items-center justify-center sm:p-4 animate-fade-in"
      // below the OS status-bar area SafeAreaTopBar paints (0 on desktop)
      style={{ paddingTop: 'var(--safe-top)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={title}
        // sheet-panel: never taller than what's visible (short phones, landscape) — it scrolls
        // instead of clipping its last row. The extra bottom padding keeps "Закрити" clear of
        // the home indicator and Safari's bottom bar.
        className="sheet-panel w-full sm:max-w-sm bg-white rounded-t-2xl sm:rounded-2xl shadow-xl p-2 overflow-y-auto overscroll-contain"
        style={{ paddingBottom: 'calc(var(--safe-bottom) + var(--toolbar-gap) + 1rem)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <p className="px-3 pt-3 pb-2 text-sm font-semibold text-gray-900 truncate">{title}</p>
        <ul>
          {actions.map(({ key, label, Icon, onClick, note }) => (
            <li key={key}>
              <button
                onClick={onClick}
                className={`w-full flex gap-3 px-3 py-3 rounded-xl text-left text-base text-gray-800 hover:bg-gray-50 active:bg-gray-100 transition-colors ${note ? 'items-start' : 'items-center'}`}
              >
                <Icon className={`w-5 h-5 text-gray-400 shrink-0 ${note ? 'mt-0.5' : ''}`} />
                <span className="min-w-0">
                  {label}
                  {note && <span className="mt-0.5 block text-xs leading-snug text-gray-500">{note}</span>}
                </span>
              </button>
            </li>
          ))}
          {onDelete && deleteLabel && (
          <li className="mt-1 pt-1 border-t border-gray-100">
            <button
              onClick={onDelete}
              className="w-full flex items-center gap-3 px-3 py-3 rounded-xl text-left text-base text-red-600 hover:bg-red-50 active:bg-red-100 transition-colors"
            >
              <TrashIcon className="w-5 h-5 shrink-0" />
              {deleteLabel}
            </button>
          </li>
          )}
        </ul>
        <button
          onClick={onClose}
          className="mt-1 w-full px-3 py-3 rounded-xl text-base font-medium text-gray-500 hover:bg-gray-50 transition-colors"
        >
          {t('close')}
        </button>
      </div>
    </div>
  );
}
