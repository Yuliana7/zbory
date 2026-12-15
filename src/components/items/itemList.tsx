import { useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { CollectItem, CollectItemKind } from '../../types';
import { cleanItems, newCollectItem } from '../../utils/collectItems';
import { ItemIconPicker } from './ItemIconPicker';

export const INPUT =
  'w-full px-3 py-2 rounded-lg border border-gray-200 bg-white text-base text-gray-900 ' +
  'focus:outline-none focus:ring-2 focus:ring-indigo-400 focus:border-transparent placeholder:text-gray-400';
/**
 * A list of item lines being edited: the rows, the icon sheet (to add a line or swap one's drawing), the
 * line just added (marked and brought into view, its name ready to type), and saving. A name that is just
 * the drawing's own isn't stored, so it follows the drawing if that changes.
 */
export function useItemList(initial: CollectItem[], save: (items: CollectItem[]) => void, onOther?: () => void) {
  const { t } = useTranslation('items');
  const kindName = (k: CollectItemKind) => t(`kinds.${k}`);
  const [rows, setRows] = useState<CollectItem[]>(initial);
  const clean = (list: CollectItem[]) => cleanItems(list.map((r) => (r.label?.trim() === kindName(r.kind) ? { ...r, label: undefined } : r)));
  const saved = useRef(JSON.stringify(clean(initial)));
  const [picker, setPicker] = useState<{ mode: 'add' } | { mode: 'swap'; id: string } | null>(null);
  const [freshId, setFreshId] = useState<string | null>(null);
  const freshName = useRef<HTMLTextAreaElement>(null);
  useEffect(() => {
    const el = freshName.current;
    if (!freshId || !el) return;
    el.scrollIntoView({ block: 'center', behavior: 'smooth' });
    el.focus({ preventScroll: true });
    el.select();
  }, [freshId]);

  const persist = (list: CollectItem[] = rows) => {
    const next = clean(list);
    const text = JSON.stringify(next);
    if (text === saved.current) return;
    saved.current = text;
    save(next);
  };
  const patch = (id: string, change: Partial<CollectItem>, saveNow = false) => {
    const next = rows.map((r) => (r.id === id ? { ...r, ...change } : r));
    setRows(next);
    if (saveNow) persist(next);
  };
  const remove = (id: string) => {
    const next = rows.filter((r) => r.id !== id);
    setRows(next);
    persist(next);
  };
  /** adds a line (from the sheet), returns it */
  const add = (item: CollectItem) => {
    const next = [...rows, item];
    setFreshId(item.id);
    setRows(next);
    persist(next);
  };
  const pick = (kind: CollectItemKind, label?: string) => {
    if (!picker) return;
    setPicker(null);
    if (picker.mode === 'add') add({ ...newCollectItem(kind), ...(label ? { label } : null) });
    else {
      const next = rows.map((r) => (r.id === picker.id ? { ...r, kind } : r));
      setRows(next);
      persist(next);
    }
  };
  const sheet = picker && (
    <ItemIconPicker
      mode={picker.mode}
      current={picker.mode === 'swap' ? rows.find((r) => r.id === picker.id)?.kind : undefined}
      onPick={pick}
      onOther={
        onOther &&
        (() => {
          setPicker(null);
          onOther();
        })
      }
      onClose={() => setPicker(null)}
    />
  );
  return {
    rows,
    persist,
    patch,
    remove,
    freshId,
    freshName,
    sheet,
    openAdd: () => setPicker({ mode: 'add' }),
    openSwap: (id: string) => setPicker({ mode: 'swap', id }),
  };
}

