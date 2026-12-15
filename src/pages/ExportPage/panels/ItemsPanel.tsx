import { useTranslation } from 'react-i18next';
import type { CollectItem, ItemsLayout } from '../../../types';
import { MAX_ITEM_BOXES, cleanItems, defaultItemsLayout, itemName, planItems, shownIdsFor } from '../../../utils/collectItems';
import { Collapsible } from '../shared';

interface ItemsPanelProps {
  open: boolean;
  onToggle: () => void;
  items: CollectItem[];
  goal?: number;
  /** what the card stores; unset = the three that cost most */
  itemIds?: string[];
  layout?: ItemsLayout;
  onChange: (patch: { itemIds?: string[]; itemsLayout?: ItemsLayout }) => void;
}

const fmt = (n: number) => new Intl.NumberFormat('uk-UA').format(Math.round(n));

/** «Що збираємо» card: which lines get a box of their own (up to three, the rest go in «Інше») and how the
 * boxes are laid out. */
export function ItemsPanel({ open, onToggle, items, goal, itemIds, layout, onChange }: ItemsPanelProps) {
  const { t } = useTranslation('export');
  const { t: tItems } = useTranslation('items');
  const lines = cleanItems(items);
  const plan = planItems(lines, goal);
  const shown = shownIdsFor(lines, goal, itemIds);
  const current = layout ?? defaultItemsLayout(lines.find((l) => shown.includes(l.id))?.kind);
  const cost = (id: string) => plan?.units.filter((u) => u.itemId === id).reduce((s, u) => s + u.price, 0) ?? 0;
  const name = (l: CollectItem) => itemName(l, (k) => tItems(`kinds.${k}`)) + (l.qty > 1 ? ` × ${l.qty}` : '');
  const rest = lines.filter((l) => !shown.includes(l.id));

  const toggle = (id: string) => {
    const next = shown.includes(id) ? shown.filter((x) => x !== id) : [...shown, id];
    if (next.length === 0 || next.length > MAX_ITEM_BOXES) return;
    onChange({ itemIds: next });
  };

  return (
    <Collapsible
      label={t('items.label')}
      badge={t('items.badge', { shown: shown.length, total: lines.length })}
      badgeColor="indigo"
      open={open}
      onToggle={onToggle}
    >
      <div className="text-xs font-medium text-gray-500 mb-2">{t('items.layoutLabel')}</div>
      <div className="flex rounded-lg border border-gray-200 overflow-hidden shadow-sm w-fit mb-4">
        {(['grid', 'hero'] as ItemsLayout[]).map((l) => (
          <button
            key={l}
            onClick={() => onChange({ itemsLayout: l })}
            aria-pressed={current === l}
            className={`flex items-center gap-2 px-4 py-2 text-xs font-medium transition-colors ${current === l ? 'bg-indigo-600 text-white' : 'bg-white text-gray-600 hover:bg-gray-50'}`}
          >
            <LayoutIcon layout={l} />
            {l === 'grid' ? t('items.layoutGrid') : t('items.layoutHero')}
          </button>
        ))}
      </div>

      {lines.length > 1 && (
        <>
          <div className="text-xs font-medium text-gray-500">{t('items.pickLabel')}</div>
          <p className="mt-1 mb-2 text-xs text-gray-400">{t('items.pickHint')}</p>
          <ul className="space-y-1">
            {lines.map((l) => {
              const on = shown.includes(l.id);
              const blocked = (!on && shown.length >= MAX_ITEM_BOXES) || (on && shown.length === 1);
              return (
                <li key={l.id}>
                  <label className={`flex items-center gap-3 px-1 py-2 rounded-lg ${blocked ? 'opacity-50' : 'hover:bg-gray-50 cursor-pointer'}`}>
                    <input
                      type="checkbox"
                      checked={on}
                      disabled={blocked}
                      onChange={() => toggle(l.id)}
                      className="w-5 h-5 shrink-0 accent-indigo-600"
                    />
                    <span className="min-w-0 flex-1 truncate text-sm text-gray-800">{name(l)}</span>
                    <span className="shrink-0 text-xs text-gray-400">{fmt(cost(l.id))} ₴</span>
                  </label>
                </li>
              );
            })}
          </ul>
          {rest.length > 0 && <p className="mt-2 text-xs text-gray-500">{t('items.restLabel', { list: rest.map(name).join(', ') })}</p>}
        </>
      )}
    </Collapsible>
  );
}

/** A small picture of the layout: four squares, or one wide bar over three. */
function LayoutIcon({ layout }: { layout: ItemsLayout }) {
  return (
    <svg viewBox="0 0 16 16" className="w-4 h-4" fill="currentColor" aria-hidden="true">
      {layout === 'grid' ? (
        <>
          <rect x="1" y="1" width="6" height="6" rx="1" />
          <rect x="9" y="1" width="6" height="6" rx="1" />
          <rect x="1" y="9" width="6" height="6" rx="1" />
          <rect x="9" y="9" width="6" height="6" rx="1" />
        </>
      ) : (
        <>
          <rect x="1" y="1" width="14" height="8" rx="1" />
          <rect x="1" y="11" width="4" height="4" rx="1" />
          <rect x="6" y="11" width="4" height="4" rx="1" />
          <rect x="11" y="11" width="4" height="4" rx="1" />
        </>
      )}
    </svg>
  );
}
