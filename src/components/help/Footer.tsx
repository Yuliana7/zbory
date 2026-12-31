import { useTranslation } from 'react-i18next';
import { LockIcon } from '../../icons';
import { FEEDBACK_URL, RELEASES_URL } from '../../utils/quickStart';
import { useHelp } from './HelpContext';

/** The page's last band: the guide, the quick start, the backup and feedback, and what happens to the data.
 * It isn't fixed anywhere: on a short page the layout pushes it to the bottom of the screen. */
export function Footer() {
  const { t } = useTranslation('help');
  const help = useHelp();
  const link = 'font-semibold text-indigo-600 hover:text-indigo-800 transition-colors';
  return (
    <footer className="mt-12 border-t border-gray-200 bg-gray-100/70" style={{ paddingBottom: 'var(--safe-bottom)' }}>
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-5 text-center text-sm text-gray-500">
        <nav aria-label={t('footer.label')} className="flex flex-wrap justify-center gap-x-5 gap-y-2">
          <button onClick={() => help.openGuide('')} className={link}>{t('footer.guide')}</button>
          <button onClick={help.openQuickStart} className={link}>{t('footer.quickStart')}</button>
          <button onClick={help.openBackup} className={link}>{t('footer.backup')}</button>
          <a href={`${FEEDBACK_URL}?version=${encodeURIComponent(__APP_VERSION__)}`} target="_blank" rel="noopener noreferrer" className={link}>{t('footer.feedback')}</a>
        </nav>
        <p className="mt-3 flex items-center justify-center gap-1.5">
          <LockIcon className="h-3.5 w-3.5 shrink-0" />
          {t('footer.privacy')}
        </p>
        <p className="mt-1">
          {t('footer.credit')} <span className="whitespace-nowrap">💙💛</span>
        </p>
        <p className="mt-1 text-xs text-gray-400">
          <a href={`${RELEASES_URL}/tag/v${__APP_VERSION__}`} target="_blank" rel="noopener noreferrer" className="hover:text-gray-600">
            {t('footer.version', { version: __APP_VERSION__ })}
          </a>
        </p>
      </div>
    </footer>
  );
}
