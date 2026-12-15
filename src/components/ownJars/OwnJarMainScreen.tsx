import { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { CollectItem, OwnJar } from '../../types';
import type { OwnJarMain } from '../../utils/ownJars';
import { mainPlan, ownJarPart } from '../../utils/collectItems';
import { CheckIcon, PlusIcon, TrashIcon } from '../../icons';
import { ItemRow } from '../items/ItemRow';
import { INPUT, useItemList } from '../items/itemList';
import { ItemIcon } from '../items/ItemIconPicker';
import { ScreenShell } from '../upload/screens/ScreenShell';

const fmt = (n: number) => new Intl.NumberFormat('uk-UA').format(Math.round(n));
const digits = (v: string) => Number(v.replace(/\D/g, ''));

/**
 * What the main fundraiser a friendly jar feeds buys, as the user lists it, so the card shows the whole
 * picture. Quantities and prices are optional; one line can be switched to «Збираю на це», and the puzzle is
 * cut from it. «Інше» stands for what isn't listed: the user adds it from the icon sheet, and it appears by
 * itself, with the amount, when the lines cost less than the main goal. Everything saves as it changes.
 */
export function OwnJarMainScreen({ jar, onSave, onClose }: { jar: OwnJar; onSave: (main: OwnJarMain) => void; onClose: () => void }) {
  const { t } = useTranslation('items');
  const linkedGoal = jar.main?.goal && jar.main.goal > 0 ? jar.main.goal : undefined;
  const [mineId, setMineId] = useState(jar.mainItemId);
  const [other, setOther] = useState(!!jar.mainOther);
  const [mainGoal, setMainGoal] = useState<number | undefined>(jar.mainGoal ?? linkedGoal);
  const latest = useRef<OwnJarMain>({ mainItems: jar.mainItems ?? [], mainItemId: jar.mainItemId, mainOther: !!jar.mainOther, mainGoal: jar.mainGoal ?? linkedGoal });
  const commit = (change: Partial<OwnJarMain>) => {
    latest.current = { ...latest.current, ...change };
    onSave(latest.current);
  };
  const list = useItemList(jar.mainItems ?? [], (mainItems: CollectItem[]) => commit({ mainItems }), () => setOtherOn(true));
  const { rows } = list;

  /** one line at a time is the jar's: switching one on switches the other off */
  const toggleMine = (id: string) => {
    list.persist();
    const next = mineId === id ? undefined : id;
    setMineId(next);
    commit({ mainItemId: next });
  };
  const setOtherOn = (on: boolean) => {
    setOther(on);
    commit({ mainOther: on });
  };
  const leave = () => {
    list.persist();
    onClose();
  };

  const mine = rows.find((r) => r.id === mineId);
  const listNow = { mainItems: rows, mainItemId: mineId, mainGoal, mainOther: other };
  const part = ownJarPart(listNow, jar.target);
  // the lines cost less than the main goal: the rest is «Інше», shown with its amount
  const restAmount = mainPlan(listNow)?.other ?? 0;

  return (
    <div className="fixed inset-0 z-[150] overflow-y-auto bg-gray-50 px-4 pb-[env(safe-area-inset-bottom)]">
      <ScreenShell
        title={t('ownJar.title')}
        backLabel={t('ownJar.back')}
        onBack={leave}
        actions={
          <button onClick={leave} className="px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-sm font-semibold transition-colors">
            {t('picker.done')}
          </button>
        }
      >
        <div onBlur={() => list.persist()} className="space-y-4">
          <p className="text-xs text-gray-500">{t('ownJar.hint')}</p>

          <label className="block">
            <span className="block text-xs font-medium text-gray-500 mb-1">{t('ownJar.mainGoalLabel')}</span>
            <input
              type="text"
              inputMode="numeric"
              value={mainGoal ? fmt(mainGoal) : ''}
              onChange={(e) => setMainGoal(digits(e.target.value) || undefined)}
              onBlur={() => commit({ mainGoal })}
              className={INPUT}
            />
            <span className="block mt-1 text-xs text-gray-400">{t('ownJar.mainGoalHint')}</span>
          </label>

          <button
            onClick={list.openAdd}
            className="flex items-center gap-1.5 px-3 py-2 rounded-lg border border-dashed border-indigo-300 text-indigo-600 hover:bg-indigo-50 text-sm font-medium transition-colors"
          >
            <PlusIcon className="w-3.5 h-3.5" />
            {t('add')}
          </button>

          {rows.map((r) => {
            const isMine = r.id === mineId;
            return (
              <ItemRow
                key={r.id}
                row={r}
                fresh={r.id === list.freshId}
                nameRef={r.id === list.freshId ? list.freshName : undefined}
                selected={isMine}
                onPatch={(change) => list.patch(r.id, change)}
                onSwap={() => list.openSwap(r.id)}
                onRemove={() => list.remove(r.id)}
                aside={
                  <button
                    onClick={() => toggleMine(r.id)}
                    aria-pressed={isMine}
                    className={`h-[42px] w-full flex items-center justify-center gap-1.5 whitespace-nowrap rounded-lg border px-3 text-sm font-medium transition-colors ${
                      isMine ? 'border-indigo-600 bg-indigo-600 text-white hover:bg-indigo-700' : 'border-indigo-300 bg-white text-indigo-600 hover:bg-indigo-50'
                    }`}
                  >
                    {isMine && <CheckIcon className="w-4 h-4" />}
                    {t('ownJar.mine')}
                  </button>
                }
              >
                {isMine && (
                  <p className="mt-2.5 rounded-lg bg-indigo-50 p-2.5 text-sm text-gray-700">
                    {!part ? (
                      t('ownJar.needCost')
                    ) : (
                      <>
                        {part.share !== null
                          ? t('ownJar.summary', { goal: fmt(jar.target!), pct: part.share < 0.005 ? '<1' : Math.round(part.share * 100), cost: fmt(part.cost) })
                          : t('ownJar.summaryNoGoal', { cost: fmt(part.cost) })}
                        {!r.price && <span className="block mt-1 text-xs text-gray-500">{t('ownJar.summaryShare', { cost: fmt(part.cost) })}</span>}
                      </>
                    )}
                  </p>
                )}
              </ItemRow>
            );
          })}

          {(other || restAmount > 0) && (
            <div className="rounded-xl border border-gray-200 p-3 flex items-center gap-3">
              <span className="w-16 h-16 shrink-0 rounded-xl border border-gray-200 bg-gray-50 flex items-center justify-center">
                <ItemIcon kind="other" className="w-12 h-10 text-indigo-600" />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block text-base text-gray-900">{t('ownJar.otherRow')}</span>
                <span className="block text-xs text-gray-500">{restAmount > 0 ? t('ownJar.otherAmount', { amount: fmt(restAmount) }) : t('ownJar.otherHint')}</span>
              </span>
              {other && restAmount === 0 && (
                <button onClick={() => setOtherOn(false)} aria-label={t('ownJar.removeOther')} title={t('ownJar.removeOther')} className="p-1.5 rounded-lg text-gray-300 hover:text-red-500 hover:bg-red-50 transition-colors">
                  <TrashIcon className="w-4 h-4" />
                </button>
              )}
            </div>
          )}

          {rows.length > 0 && !mine && <p className="text-sm text-gray-500">{t('ownJar.pickMine')}</p>}
        </div>
        {list.sheet}
      </ScreenShell>
    </div>
  );
}
