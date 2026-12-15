import { useLayoutEffect, useRef, type ReactNode, type RefObject } from 'react';
import { useTranslation } from 'react-i18next';
import type { CollectItem } from '../../types';
import { MAX_LABEL_LENGTH } from '../../utils/collectItems';
import { INPUT } from './itemList';
import { TrashIcon } from '../../icons';
import { ItemIcon } from './ItemIconPicker';

const fmt = (n: number) => new Intl.NumberFormat('uk-UA').format(Math.round(n));
const digits = (v: string) => Number(v.replace(/\D/g, ''));

interface ItemRowProps {
  row: CollectItem;
  fresh: boolean;
  nameRef?: RefObject<HTMLTextAreaElement>;
  onPatch: (change: Partial<CollectItem>) => void;
  onSwap: () => void;
  onRemove: () => void;
  /** a stronger frame: e.g. the line a friendly jar pays for */
  selected?: boolean;
  /** what goes under the icon and the name: quantity and price, a choice… */
  children?: ReactNode;
}

interface ItemRowLayoutProps extends Omit<ItemRowProps, 'children'> {
  /** a line of its own under the numbers: e.g. the «Збираю на це» button */
  aside?: ReactNode;
}

/** One line of a list: the icon (tap to swap it) with the name beside it and delete on the right, then the
 * quantity and the price, then `aside` (a button) if given. A line just added is marked «Новий». */
export function ItemRow({ row, fresh, nameRef, onPatch, onSwap, onRemove, selected, aside, children }: ItemRowLayoutProps & { children?: ReactNode }) {
  const { t } = useTranslation('items');
  const kindName = t(`kinds.${row.kind}`);
  const label = 'text-xs font-medium text-gray-500';
  // the name field grows with its text (up to the 60 characters a name can have), so nothing hides behind a scrollbar
  const ownRef = useRef<HTMLTextAreaElement>(null);
  const nameEl = nameRef ?? ownRef;
  const nameValue = row.label ?? (row.kind === 'generic' ? '' : kindName);
  useLayoutEffect(() => {
    const el = nameEl.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = `${el.scrollHeight + el.offsetHeight - el.clientHeight}px`;
  }, [nameValue, nameEl]);
  return (
    <div
      className={`relative rounded-xl border p-3 transition-colors ${
        fresh
          ? 'border-indigo-300 bg-indigo-50/60 shadow-[inset_3px_0_0_0_theme(colors.indigo.500)]'
          : selected
            ? 'border-indigo-300 bg-indigo-50/40'
            : 'border-gray-200'
      }`}
    >
      {fresh && <span className="absolute -top-2 left-3 rounded-full bg-indigo-600 px-1.5 py-px text-[10px] font-semibold leading-tight text-white">{t('rowNew')}</span>}
      {/* the icon with the name beside it; then the quantity and the price; then `aside` */}
      {/* delete sits in the corner, level with the label, so the name runs to the edge under it */}
      <button
        onClick={onRemove}
        aria-label={t('remove')}
        title={t('remove')}
        className="absolute right-1.5 top-1.5 p-1.5 rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors"
      >
        <TrashIcon className="w-4 h-4" />
      </button>
      <div className="flex items-end gap-3">
        <button
          onClick={onSwap}
          aria-label={`${t('swapIcon')}: ${kindName}`}
          title={t('swapIcon')}
          className="relative h-[3.75rem] w-16 shrink-0 rounded-xl border border-gray-200 bg-gray-50 hover:bg-indigo-50 hover:border-indigo-300 flex items-center justify-center transition-colors"
        >
          <ItemIcon kind={row.kind} className="w-12 h-10 text-indigo-600" />
          <span className="absolute right-1 bottom-1 w-4 h-4 rounded-full bg-indigo-600 text-white text-[9px] leading-4 text-center" aria-hidden="true">
            ⇄
          </span>
        </button>
        <label className="block min-w-0 flex-1">
          <span className={`block mb-1 pr-7 ${label}`}>{t('labelLabel')}</span>
          <textarea
            ref={nameEl}
            value={nameValue}
            onChange={(e) => onPatch({ label: e.target.value.replace(/\n/g, ' ').slice(0, MAX_LABEL_LENGTH) })}
            onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), e.currentTarget.blur())}
            placeholder={row.kind === 'generic' ? t('labelPlaceholder') : kindName}
            rows={1}
            maxLength={MAX_LABEL_LENGTH}
            enterKeyHint="done"
            className={`${INPUT} resize-none overflow-hidden leading-snug`}
          />
        </label>
      </div>
      <div className="mt-2.5 flex items-end gap-2">
        <label className="block w-[4.5rem] shrink-0">
          <span className={`block mb-1 ${label}`}>{t('qtyLabel')}</span>
          <input type="text" inputMode="numeric" value={row.qty || ''} onChange={(e) => onPatch({ qty: digits(e.target.value) })} className={INPUT} />
        </label>
        <label className="block min-w-0 flex-1">
          <span className={`block mb-1 truncate ${label}`} data-price-label>
            {t('priceLabel')}
          </span>
          <input
            type="text"
            inputMode="numeric"
            value={row.price ? fmt(row.price) : ''}
            onChange={(e) => {
              const price = digits(e.target.value);
              onPatch({ price: price > 0 ? price : undefined });
            }}
            placeholder={t('pricePlaceholder')}
            className={INPUT}
          />
        </label>
      </div>
      {aside && <div className="mt-2.5">{aside}</div>}
      {children}
    </div>
  );
}
