import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { JarKind } from '../../utils/jarKind';
import { SpinnerIcon } from '../../icons';
import { BottomSheet } from '../BottomSheet';
import { JarKindPicker } from '../JarKindPicker';

/** «Повернути в активні»: says which list the jar goes back to. Where nothing settles what the jar is (it
 * came from a file or by hand), that can be corrected here. */
export function ReturnSheet({
  name,
  kind: current,
  fixed,
  noMain = false,
  onConfirm,
  onCancel,
}: {
  name: string;
  kind: JarKind;
  /** the kind is certain, so it isn't asked */
  fixed: boolean;
  /** it has no donations, so it can't become a main jar */
  noMain?: boolean;
  onConfirm: (kind: JarKind) => Promise<void>;
  onCancel: () => void;
}) {
  const { t } = useTranslation('archive');
  const [kind, setKind] = useState(current);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const blocked = kind === 'main' && noMain;
  const confirm = async () => {
    setBusy(true);
    setFailed(false);
    try {
      await onConfirm(kind);
    } catch {
      setFailed(true);
      setBusy(false);
    }
  };
  return (
    <BottomSheet titleId="return-title" busy={busy} onClose={onCancel}>
      <div>
        <h3 id="return-title" className="text-lg font-bold text-gray-900 [overflow-wrap:anywhere]">
          {t('return.title', { name: name || '—' })}
        </h3>
        <p className="mt-1 text-sm text-gray-600">{t('return.text')}</p>
      </div>
      {!fixed && <JarKindPicker value={kind} onChange={setKind} disabled={busy} />}
      <p role="status" className={`text-sm ${blocked ? 'text-amber-700' : 'text-gray-600'}`}>
        {blocked ? t('return.needsDonations') : kind === 'main' ? t('return.toMain') : t('return.toFriendly')}
      </p>
      {failed && (
        <p role="alert" className="text-sm text-red-700">
          {t('return.error')}
        </p>
      )}
      <div className="flex flex-col gap-2">
        <button onClick={() => void confirm()} disabled={busy || blocked} className="btn-primary flex items-center justify-center gap-2 disabled:opacity-50">
          {busy && <SpinnerIcon className="h-4 w-4 animate-spin" />}
          {t('return.confirm')}
        </button>
        <button onClick={onCancel} disabled={busy} className="btn-secondary disabled:opacity-50">
          {t('return.cancel')}
        </button>
      </div>
    </BottomSheet>
  );
}
