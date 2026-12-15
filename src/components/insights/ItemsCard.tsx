import { useTranslation } from 'react-i18next';
import { useAppContext } from '../../context/AppContext';
import { itemName, itemsProgress, planItems, unitFills } from '../../utils/collectItems';

/** «Що збираємо» on the analytics page: each line and how far the money has got with it. */
export function ItemsCard() {
  const { t } = useTranslation('items');
  const { state, dispatch } = useAppContext();
  const { items = [], goal, aggregates } = state.app;
  const open = () => dispatch({ type: 'ITEMS_EDIT_OPENED' });

  if (items.length === 0) {
    return (
      <button onClick={open} className="w-full bg-white rounded-2xl border border-dashed border-gray-300 p-4 text-sm font-medium text-indigo-600 hover:border-indigo-400 transition-colors">
        {t('addFirst')}
      </button>
    );
  }

  const plan = planItems(items, goal);
  const lines = plan ? itemsProgress(items, plan, unitFills(plan, aggregates?.totalAmount ?? 0)) : [];

  return (
    <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-5">
      <div className="flex items-center justify-between gap-3 mb-3">
        <p className="text-xs font-semibold text-gray-400 uppercase tracking-wide">{t('title')}</p>
        <button onClick={open} className="shrink-0 text-xs font-medium text-indigo-600 hover:text-indigo-800 transition-colors">
          {t('manage')}
        </button>
      </div>
      {plan ? (
        <ul className="space-y-3">
          {lines.map(({ item, done, fraction }) => (
            <li key={item.id}>
              <div className="flex items-baseline justify-between gap-3 text-sm">
                <span className="min-w-0 font-medium text-gray-900">
                  {itemName(item, (k) => t(`kinds.${k}`))}
                  {item.qty > 1 && <span className="text-gray-500"> × {item.qty}</span>}
                </span>
                <span className="shrink-0 text-gray-600">{item.qty > 1 ? t('doneOf', { done, qty: item.qty }) : `${Math.floor(fraction * 100)}%`}</span>
              </div>
              <div className="mt-1.5 h-1.5 rounded-full bg-gray-100 overflow-hidden">
                <div className="h-full rounded-full bg-indigo-500" style={{ width: `${Math.min(100, fraction * 100)}%` }} />
              </div>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-sm text-gray-500">{t('noGoal')}</p>
      )}
    </div>
  );
}
