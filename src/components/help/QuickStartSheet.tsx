import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BottomSheet } from '../BottomSheet';
import { guideImage } from '../../utils/quickStart';
import { useHelp } from './HelpContext';

interface Step {
  title: string;
  text: string;
  image: string;
  alt: string;
}

/** «Короткий старт»: what the app does, in four steps with a screenshot each. Closing it at any step counts
 * as seen, so the offer on the start screen goes away. */
export function QuickStartSheet({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation('help');
  const help = useHelp();
  const steps = t('quickStart.steps', { returnObjects: true }) as Step[];
  const [i, setI] = useState(0);
  const step = steps[i];
  const last = i === steps.length - 1;

  return (
    <BottomSheet titleId="quick-start-title" onClose={onClose}>
      <h2 className="sr-only">{t('quickStart.title')}</h2>
      <div className="h-56 overflow-hidden rounded-xl border border-gray-200 bg-gray-100">
        <img src={guideImage(step.image)} alt={step.alt} className="h-full w-full object-cover object-top" />
      </div>
      <div>
        <p className="text-sm font-semibold text-indigo-600">{t('quickStart.step', { n: i + 1, total: steps.length })}</p>
        <h3 id="quick-start-title" className="mt-0.5 text-xl font-bold text-gray-900">{step.title}</h3>
        <p className="mt-2 text-gray-600">{step.text}</p>
        {last && (
          <p className="mt-2 text-sm text-gray-500">
            {t('quickStart.later')}{' '}
            <button onClick={() => { onClose(); help.openGuide(''); }} className="font-semibold text-indigo-600 hover:text-indigo-800">
              {t('quickStart.openGuide')}
            </button>
          </p>
        )}
      </div>
      <div className="flex justify-center gap-1.5" aria-hidden="true">
        {steps.map((_, j) => (
          <span key={j} className={`h-1.5 rounded-full transition-all ${j === i ? 'w-5 bg-indigo-600' : 'w-1.5 bg-gray-300'}`} />
        ))}
      </div>
      <div className="flex gap-3">
        <button onClick={i === 0 ? onClose : () => setI(i - 1)} className="flex-1 rounded-lg py-3 font-semibold text-indigo-600 hover:bg-indigo-50">
          {i === 0 ? t('quickStart.skip') : t('quickStart.back')}
        </button>
        <button onClick={last ? onClose : () => setI(i + 1)} className="btn-primary flex-1">
          {last ? t('quickStart.done') : t('quickStart.next')}
        </button>
      </div>
    </BottomSheet>
  );
}
