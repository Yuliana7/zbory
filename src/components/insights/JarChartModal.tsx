import { useEffect } from 'react';
import { useTranslation } from 'react-i18next';
import type { FriendJar } from '../../types';
import { fmtUah } from '../../utils/friendJars';
import { XIcon } from '../../icons';
import { JarChart } from './JarChart';
import { CopyJarLink } from './friendsShared';

/** One helper's jar over time, the way the main jar is shown: the amount growing towards its target,
 * where the recent pace would take it, and what each recorded day added. */
export function JarChartModal({ friend: f, now, onClose }: { friend: FriendJar; now: number; onClose: () => void }) {
  const { t } = useTranslation('insights');

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = prev;
    };
  }, [onClose]);

  return (
    <div
      className="screen-overlay z-[300] bg-black/40 flex items-end sm:items-center justify-center sm:p-4 animate-fade-in"
      style={{ paddingTop: 'var(--safe-top)' }}
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-label={f.name || '—'}
        className="sheet-panel w-full sm:max-w-xl bg-white rounded-t-2xl sm:rounded-2xl shadow-xl p-5 overflow-y-auto overscroll-contain"
        style={{ paddingBottom: 'calc(var(--safe-bottom) + var(--toolbar-gap) + 1.25rem)' }}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-1">
          <h3 className="min-w-0 truncate text-base font-semibold text-gray-900">{f.name || '—'}</h3>
          <button onClick={onClose} aria-label={t('jarChart.close')} className="-m-1 p-1 text-gray-400 hover:text-gray-700">
            <XIcon className="w-5 h-5" />
          </button>
        </div>
        <p className="mb-4 text-sm text-gray-500">
          {f.target
            ? t('jarChart.summary', { raised: fmtUah(f.raised), target: fmtUah(f.target), left: fmtUah(Math.max(0, f.target - f.raised)) })
            : t('jarChart.summaryNoTarget', { raised: fmtUah(f.raised) })}
        </p>
        {f.shortId && <CopyJarLink shortId={f.shortId} className="-mt-2 mb-3 -ml-2" />}

        <JarChart friend={f} now={now} />
      </div>
    </div>
  );
}
