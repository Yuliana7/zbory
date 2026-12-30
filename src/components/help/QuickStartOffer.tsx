import { useTranslation } from 'react-i18next';
import { SparklesIcon, XIcon } from '../../icons';
import { useHelp } from './HelpContext';

/** «Вперше тут?» on the empty start screen, until the quick start is opened or put away. */
export function QuickStartOffer() {
  const { t } = useTranslation('help');
  const help = useHelp();
  // the old address only sends people on: no welcome there
  if (help.quickStartSeen || __MOVED_TO__) return null;
  return (
    <div className="mb-5 flex items-center gap-3 rounded-2xl bg-brand p-4 pr-2 text-white shadow-sm animate-fade-in">
      <SparklesIcon className="h-7 w-7 shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="font-bold">{t('offer.title')}</p>
        <p className="text-sm text-[#c7d2fe]">{t('offer.text')}</p>
      </div>
      <button onClick={help.openQuickStart} className="shrink-0 rounded-lg bg-[#ffffff] px-3 py-2 text-sm font-bold text-[#4338ca] hover:bg-[#eef2ff]">
        {t('offer.start')}
      </button>
      <button onClick={help.dismissQuickStart} aria-label={t('offer.dismiss')} className="shrink-0 rounded-lg p-2 text-[#c7d2fe] hover:text-white">
        <XIcon className="h-4 w-4" />
      </button>
    </div>
  );
}
