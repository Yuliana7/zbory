import { useTranslation } from 'react-i18next';
import { useAppContext } from '../../../context/AppContext';
import { planItems } from '../../../utils/collectItems';
import { PlusIcon } from '../../../icons';
import { ItemRow } from '../../items/ItemRow';
import { useItemList } from '../../items/itemList';
import { ScreenShell } from './ScreenShell';

const fmt = (n: number) => new Intl.NumberFormat('uk-UA').format(Math.round(n));

/** «Що збираємо»: what the project buys, and how many of each. Changes save as you leave a field. */
export function ItemsScreen({ onDone, backLabel }: { onDone: () => void; backLabel?: string }) {
  const { t } = useTranslation('items');
  const { t: tUpload } = useTranslation('upload');
  const { state, handleItemsChange } = useAppContext();
  const { app } = state;
  const list = useItemList(app.items ?? [], (items) => void handleItemsChange(items));
  const { rows } = list;

  const leave = () => {
    list.persist();
    onDone();
  };

  const goal = app.goal && app.goal > 0 ? app.goal : undefined;
  const plan = planItems(rows, goal);
  const allPriced = rows.length > 0 && rows.every((r) => r.price && r.price > 0);
  const pricedSum = rows.reduce((s, r) => s + (r.price && r.price > 0 ? r.price * Math.max(1, r.qty || 1) : 0), 0);
  // what the box under the list says; it isn't shown when there's nothing to say
  const summary: Array<{ key: string; text: string; small?: boolean }> = [];
  if (rows.length > 0) {
    if (!goal && !allPriced) summary.push({ key: 'noGoal', text: t('noGoal') });
    else if (!goal) summary.push({ key: 'priced', text: t('summaryPriced', { items: fmt(pricedSum) }) });
    else {
      summary.push({ key: 'sum', text: t('summary', { items: fmt(plan?.itemsTotal ?? 0), goal: fmt(goal) }) });
      if (plan && plan.other > 0) summary.push({ key: 'other', text: t('summaryOther', { amount: fmt(plan.other) }) });
      if (allPriced && pricedSum > goal) summary.push({ key: 'over', text: t('summaryOver') });
    }
    if (!allPriced) summary.push({ key: 'hint', text: t('priceHint'), small: true });
  }

  return (
    <ScreenShell
      stickyHeader
      title={t('title')}
      backLabel={backLabel ?? tUpload('focus.back')}
      onBack={leave}
      actions={
        <div className="flex items-center gap-2">
          <button
            onClick={list.openAdd}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-indigo-200 bg-white hover:bg-indigo-50 text-indigo-600 text-sm font-medium transition-colors"
          >
            <PlusIcon className="w-3.5 h-3.5" />
            {t('add')}
          </button>
          <button onClick={leave} className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors">
            {tUpload('focus.done')}
          </button>
        </div>
      }
    >
      <div onBlur={() => list.persist()} className="space-y-4">
        <p className="text-xs text-gray-500">{t('hint')}</p>
        {rows.length === 0 && <p className="py-4 text-center text-sm text-gray-500">{t('empty')}</p>}
        {rows.map((r) => (
          <ItemRow
            key={r.id}
            row={r}
            fresh={r.id === list.freshId}
            nameRef={r.id === list.freshId ? list.freshName : undefined}
            onPatch={(change) => list.patch(r.id, change)}
            onSwap={() => list.openSwap(r.id)}
            onRemove={() => list.remove(r.id)}
          />
        ))}

        {summary.length > 0 && (
          <div className="rounded-xl bg-indigo-50 p-3 text-sm text-gray-700 space-y-1">
            {summary.map((line) => (
              <p key={line.key} className={line.small ? 'text-xs text-gray-500' : undefined}>
                {line.text}
              </p>
            ))}
          </div>
        )}
      </div>
      {list.sheet}
    </ScreenShell>
  );
}
