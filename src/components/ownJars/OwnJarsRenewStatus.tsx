import { useTranslation } from 'react-i18next';
import type { OwnJarsRenew } from '../../hooks/useOwnJarsRenew';
import { RenewTokenSheet } from '../insights/RenewTokenSheet';

/** What a renew of friendly jars has to say: the wait for Monobank, an error, what it couldn't read the
 * official way. Takes no room when there is nothing to say. */
export function OwnJarsRenewStatus({ renew, className = '' }: { renew: OwnJarsRenew; className?: string }) {
  const { t } = useTranslation('upload');
  const { t: tExport } = useTranslation('export');
  const { renewing, wait, error, note } = renew;
  const noted = note && (note.fellBack || note.unread.length > 0 || note.closed.length > 0);
  if (!noted && !error && !renew.askToken && !(renewing && wait > 0)) return null;
  return (
    <div aria-live="polite" className="text-xs">
      {renewing && wait > 0 && <p className={`text-indigo-600 ${className}`}>{t('monobank.waitingPause', { seconds: wait })}</p>}
      {error && !renewing && (
        <p role="alert" className={`text-amber-700 ${className}`}>
          {tExport(`friends.jarErrors.${error}`)}
        </p>
      )}
      {noted && !renewing && (
        <div role="status" className={`rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-amber-900 space-y-1 ${className}`}>
          {note.fellBack && <p>{t('ownJars.fellBack', { why: note.fellBack })}</p>}
          {note.unread.length > 0 && <p>{t('ownJars.unread', { names: note.unread.join(', ') })}</p>}
          {note.closed.length > 0 && <p>{t('ownJars.closedNow', { names: note.closed.join(', ') })}</p>}
          {(note.fellBack || note.unread.length > 0) && (
            <button onClick={renew.openTokenSheet} className="font-semibold text-indigo-700 underline hover:text-indigo-900">
              {t('ownJars.enterToken')}
            </button>
          )}
        </div>
      )}
      {renew.askToken && <RenewTokenSheet error={null} onSubmit={renew.submitToken} onClose={renew.closeTokenSheet} />}
    </div>
  );
}
