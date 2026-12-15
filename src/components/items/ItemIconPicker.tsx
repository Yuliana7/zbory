import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { CollectItemKind } from '../../types';
import { ITEM_KINDS, labelFromQuery, searchKinds, type KindMatch } from '../../utils/collectItems';
import type { ItemColors } from '../../utils/itemColors';
import { ItemDrawing } from '../templates/ItemDrawing';
import { XIcon } from '../../icons';

/** Outline only, in the text colour: follows the app's light and dark theme. */
const ICON_COLORS: ItemColors = { line: 'currentColor', fill: 'transparent', empty: 'transparent', ink: 'currentColor', mark: 'transparent' };

/** A drawing of the library as a small icon. */
export function ItemIcon({ kind, className = 'w-10 h-8' }: { kind: CollectItemKind | 'other'; className?: string }) {
  return (
    <span className={`flex items-center justify-center ${className}`}>
      <ItemDrawing kind={kind} fill={0} colors={ICON_COLORS} pen={1.8} style={{ width: '100%', height: '100%' }} />
    </span>
  );
}

interface ItemIconPickerProps {
  /** «add» starts with the search focused, and the search can name the line; «swap» only changes the drawing */
  mode: 'add' | 'swap';
  current?: CollectItemKind;
  /** `label` is set when the search gave the line its name («турнік» → «Турнікет») */
  onPick: (kind: CollectItemKind, label?: string) => void;
  /** offers «Інше» at the end: for a list that needn't name everything (a friendly jar's main fundraiser) */
  onOther?: () => void;
  onClose: () => void;
}

/**
 * A sheet of every drawing, with a search that also knows other words for them («турнікет», «мавік»). The
 * drawing is only a picture: when the user found it by another word, that word becomes the line's name.
 */
export function ItemIconPicker({ mode, current, onPick, onOther, onClose }: ItemIconPickerProps) {
  const { t } = useTranslation('items');
  const [query, setQuery] = useState('');
  const name = (k: CollectItemKind) => (k === 'generic' ? t('picker.generic') : t(`kinds.${k}`));
  const matches = searchKinds(query, name, (k) => t(`keywords.${k}`));
  const searching = query.trim() !== '';
  const others = searching ? ITEM_KINDS.filter((k) => !matches.some((m) => m.kind === k)) : [];

  /** What a pick names the line: the word that found it, or what was typed when it is picked from the rest. */
  const labelFor = (m: KindMatch | undefined): string | undefined => {
    if (mode !== 'add' || !searching) return undefined;
    if (!m) return labelFromQuery(query);
    return m.via ? labelFromQuery(m.via) : undefined;
  };
  const firstLabel = labelFor(matches[0]);

  /** `m` is how the search found it; none for a drawing picked from the rest */
  const tile = (kind: CollectItemKind, m?: KindMatch) => (
    <button
      key={kind}
      onClick={() => onPick(kind, labelFor(m))}
      aria-pressed={kind === current}
      className={`flex flex-col items-center gap-1.5 rounded-xl border px-1.5 pt-2.5 pb-2 text-center text-xs leading-tight transition-colors ${
        (searching && m) || kind === current ? 'border-indigo-400 bg-indigo-50 text-indigo-900' : 'border-gray-200 bg-white text-gray-700 hover:bg-gray-50'
      }`}
    >
      <ItemIcon kind={kind} className="w-14 h-10 text-indigo-600" />
      <span>{name(kind)}</span>
      {kind === 'generic' && !m?.via && <span className="text-[11px] text-indigo-600">{t('picker.genericHint')}</span>}
      {m?.via && <span className="text-[11px] text-indigo-600">{m.via}</span>}
    </button>
  );

  const otherTile = onOther && mode === 'add' && (
    <button
      key="other"
      onClick={onOther}
      className="flex flex-col items-center gap-1.5 rounded-xl border border-gray-200 bg-white px-1.5 pt-2.5 pb-2 text-center text-xs leading-tight text-gray-700 hover:bg-gray-50 transition-colors"
    >
      <ItemIcon kind="other" className="w-14 h-10 text-indigo-600" />
      <span>{t('picker.other')}</span>
      <span className="text-[11px] text-indigo-600">{t('picker.otherHint')}</span>
    </button>
  );

  return (
    <div className="screen-overlay z-[200] bg-black/40 flex items-end sm:items-center justify-center" onClick={onClose}>
      <div
        role="dialog"
        aria-label={mode === 'add' ? t('picker.addTitle') : t('picker.swapTitle')}
        className="w-full sm:w-[28rem] max-h-[85svh] flex flex-col rounded-t-2xl sm:rounded-2xl bg-white shadow-xl px-4 pt-2 pb-[max(1rem,env(safe-area-inset-bottom))]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="mx-auto mb-2 h-1.5 w-10 rounded-full bg-gray-200 sm:hidden" />
        <div className="flex items-center justify-between gap-3 mb-3">
          <p className="text-base font-semibold text-gray-900">{mode === 'add' ? t('picker.addTitle') : t('picker.swapTitle')}</p>
          <button onClick={onClose} aria-label={t('picker.close')} className="p-1.5 rounded-lg text-gray-400 hover:text-gray-600 hover:bg-gray-100">
            <XIcon className="w-4 h-4" />
          </button>
        </div>
        <input
          type="search"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t('picker.search')}
          autoFocus={mode === 'add'}
          enterKeyHint="search"
          className="w-full px-3 py-2.5 rounded-xl border border-gray-200 bg-white text-base text-gray-900 placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent"
        />
        <div className="mt-3 overflow-y-auto -mx-1 px-1 pb-1">
          {searching ? (
            <>
              {matches.length > 0 && <div className="grid grid-cols-3 gap-2">{matches.map((m) => tile(m.kind, m))}</div>}
              {mode === 'add' && firstLabel && <p className="mt-2 text-xs text-gray-500">{t('picker.labelNote', { label: firstLabel })}</p>}
              {(others.length > 0 || otherTile) && (
                <>
                  <p className="mt-4 mb-2 text-xs text-gray-500">{t('picker.others')}</p>
                  <div className="grid grid-cols-3 gap-2">
                    {others.map((k) => tile(k))}
                    {otherTile}
                  </div>
                </>
              )}
            </>
          ) : (
            <div className="grid grid-cols-3 gap-2">
              {ITEM_KINDS.map((k) => tile(k, { kind: k }))}
              {otherTile}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
