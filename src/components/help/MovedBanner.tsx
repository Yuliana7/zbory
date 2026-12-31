import { useTranslation } from 'react-i18next';
import { useHelp } from './HelpContext';

/** Only on the old GitHub Pages copy: the app has a new address, and the data doesn't follow by itself,
 * because a browser keeps each address's data apart. So: save a copy here, restore it there. */
export function MovedBanner() {
  const { t } = useTranslation('help');
  const help = useHelp();
  if (!__MOVED_TO__) return null;
  const host = __MOVED_TO__.replace(/^https?:\/\//, '').replace(/\/$/, '');
  return (
    <section aria-labelledby="moved-title" className="mb-6 rounded-2xl border border-indigo-200 bg-indigo-50 p-4 sm:p-5">
      <h2 id="moved-title" className="text-lg font-bold text-gray-900">{t('moved.title')}</h2>
      <p className="mt-1.5 text-sm text-gray-700">{t('moved.text')}</p>
      <ol className="mt-2 list-decimal space-y-0.5 pl-5 text-sm text-gray-700">
        <li>{t('moved.step1')}</li>
        <li>
          {t('moved.step2')} <a href={__MOVED_TO__} className="whitespace-nowrap font-semibold text-indigo-700 underline">{host}</a>
        </li>
        <li>{t('moved.step3')}</li>
      </ol>
      <p className="mt-2 text-sm text-gray-500">{t('moved.installed')}</p>
      <div className="mt-3 flex flex-wrap gap-2">
        <button onClick={help.openBackup} className="btn-primary">{t('moved.backup')}</button>
        <a href={__MOVED_TO__} className="btn-secondary">{t('moved.open')}</a>
      </div>
    </section>
  );
}
