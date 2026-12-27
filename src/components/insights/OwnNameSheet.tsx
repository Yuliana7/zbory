import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { BottomSheet } from '../BottomSheet';
import { PlusIcon, XIcon } from '../../icons';
import { getOwnNames, setOwnNames } from '../../utils/ownName';
import { useOwnNamesVersion } from '../../hooks/useOwnNamesVersion';

const field = 'min-w-0 flex-1 rounded-lg border border-gray-200 bg-white px-3 py-2 text-base text-gray-900 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100';

/** The user's own name as their statements show it: those top-ups count like «Власний внесок», never as a donor. */
export function OwnNameSheet({ onClose }: { onClose: () => void }) {
  const { t } = useTranslation('insights');
  const [names, setNames] = useState<string[]>(() => (getOwnNames().length ? getOwnNames() : ['']));

  const change = (i: number, value: string) => setNames((list) => list.map((n, j) => (j === i ? value : n)));
  const remove = (i: number) => setNames((list) => (list.length > 1 ? list.filter((_, j) => j !== i) : ['']));
  const save = () => {
    setOwnNames(names);
    onClose();
  };

  return (
    <BottomSheet titleId="own-name-title" onClose={onClose}>
      <div>
        <h3 id="own-name-title" className="text-lg font-bold text-gray-900">
          {t('ownName.title')}
        </h3>
        <p className="mt-1 text-sm text-gray-600">{t('ownName.why')}</p>
      </div>

      <div className="space-y-2">
        {names.map((name, i) => (
          <div key={i} className="flex items-center gap-2">
            <input
              value={name}
              onChange={(e) => change(i, e.target.value)}
              placeholder={t('ownName.placeholder')}
              aria-label={t('ownName.fieldLabel', { n: i + 1 })}
              autoComplete="name"
              className={field}
            />
            {(names.length > 1 || name) && (
              <button
                onClick={() => remove(i)}
                aria-label={t('ownName.remove', { name: name || t('ownName.fieldLabel', { n: i + 1 }) })}
                className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-gray-200 text-gray-500 hover:text-gray-800"
              >
                <XIcon className="h-4 w-4" />
              </button>
            )}
          </div>
        ))}
        <button onClick={() => setNames((list) => [...list, ''])} className="flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:text-indigo-800">
          <PlusIcon className="h-4 w-4" />
          {t('ownName.addSpelling')}
        </button>
        <p className="text-xs text-gray-500">{t('ownName.hint')}</p>
      </div>

      <div className="flex flex-col gap-2">
        <button onClick={save} className="btn-primary">
          {t('ownName.save')}
        </button>
        <button onClick={onClose} className="btn-secondary">
          {t('ownName.cancel')}
        </button>
      </div>
    </BottomSheet>
  );
}

/** Under the donors: whose top-ups are the user's own, and the way to say so. */
export function OwnNameLine() {
  const { t } = useTranslation('insights');
  useOwnNamesVersion();
  const [open, setOpen] = useState(false);
  const names = getOwnNames();
  return (
    <>
      <p className="mt-3 text-xs text-amber-800">
        {names.length > 0 && <>{t('ownName.set', { names: names.join(', ') })} · </>}
        <button onClick={() => setOpen(true)} className="font-semibold underline underline-offset-2 hover:text-amber-950">
          {names.length > 0 ? t('ownName.change') : t('ownName.ask')}
        </button>
      </p>
      {open && <OwnNameSheet onClose={() => setOpen(false)} />}
    </>
  );
}
