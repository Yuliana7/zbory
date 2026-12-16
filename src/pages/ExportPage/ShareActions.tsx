import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { copyText } from '../../utils/clipboard';
import { canShareImages, shareFile } from '../../utils/download';
import { jarShareLink } from '../../utils/friendJars';
import { CheckIcon, LinkIcon, ShareIcon, SpinnerIcon } from '../../icons';

const BUTTON =
  'w-full border-2 border-indigo-600 text-indigo-700 hover:bg-indigo-50 disabled:opacity-60 font-semibold rounded-xl py-3.5 px-6 flex items-center justify-center gap-3 transition-colors';

/** Next to the download: the card straight to another app, and the jar's link on the clipboard (a picture
 * can't carry one that opens). */
export function ShareActions({ render, version, shareId }: { render: () => Promise<File | null>; /** changes with the card: a picture drawn before is out of date */ version: unknown; shareId?: string }) {
  const { t } = useTranslation('export');
  const [canShare] = useState(canShareImages);
  const [state, setState] = useState<'idle' | 'busy' | 'ready' | 'failed'>('idle');
  const [copied, setCopied] = useState<boolean | null>(null);
  // drawn, but the browser wanted another tap to open the share sheet
  const ready = useRef<File | null>(null);
  const latest = useRef(version);
  latest.current = version;

  useEffect(() => {
    ready.current = null;
    setState((s) => (s === 'busy' ? s : 'idle'));
  }, [version]);

  useEffect(() => {
    if (copied === null) return;
    const timer = setTimeout(() => setCopied(null), 2500);
    return () => clearTimeout(timer);
  }, [copied]);

  const share = async () => {
    const drawn = latest.current;
    const waiting = ready.current;
    if (!waiting) setState('busy');
    try {
      const file = waiting ?? (await render());
      if (!file) throw new Error('nothing to share');
      // edited while it was being drawn: that picture isn't this card any more
      if (latest.current !== drawn) return setState('idle');
      const result = await shareFile(file);
      ready.current = result === 'blocked' ? file : null;
      setState(result === 'blocked' ? 'ready' : 'idle');
    } catch (err) {
      console.error('Sharing failed:', err);
      ready.current = null;
      setState('failed');
    }
  };

  return (
    <>
      {canShare && (
        <div>
          <button onClick={() => void share()} disabled={state === 'busy'} className={BUTTON}>
            {state === 'busy' ? <SpinnerIcon className="w-5 h-5 animate-spin" /> : <ShareIcon className="w-5 h-5" />}
            {state === 'busy' ? t('share.preparing') : t('share.button')}
          </button>
          {(state === 'ready' || state === 'failed') && (
            <p role="status" className={`mt-1.5 text-center text-sm ${state === 'failed' ? 'text-red-600' : 'text-gray-600'}`}>
              {t(`share.${state}`)}
            </p>
          )}
        </div>
      )}
      {shareId && (
        <button onClick={async () => setCopied(await copyText(jarShareLink(shareId)))} title={jarShareLink(shareId)} className={BUTTON}>
          {copied ? <CheckIcon className="w-5 h-5" /> : <LinkIcon className="w-5 h-5" />}
          <span aria-live="polite">{copied === null ? t('share.copyLink') : copied ? t('share.copied') : t('share.copyFailed')}</span>
        </button>
      )}
    </>
  );
}
