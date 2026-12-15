import { renderToStaticMarkup } from 'react-dom/server';
import '../../src/i18n';
import type { CollectItem, OwnJar } from '../../src/types';
import {
  ITEM_ART,
  ITEM_KINDS,
  CONTENT_WIDTH,
  cleanItems,
  columnsFor,
  defaultItemsLayout,
  defaultShownIds,
  itemBoxes,
  itemName,
  mainHasOther,
  mainPlan,
  ownJarPart,
  labelFromQuery,
  searchKinds,
  lineLayout,
  itemsAvailable,
  itemsProgress,
  minePiece,
  planItems,
  puzzleFor,
  puzzleGrid,
  puzzleSize,
  unitFills,
} from '../../src/utils/collectItems';
import { PALETTES } from '../../src/utils/palettes';
import { itemColors } from '../../src/utils/itemColors';
import { ItemsProgressCard } from '../../src/components/templates/ItemsProgressCard';
import { ItemsPuzzleCard } from '../../src/components/templates/ItemsPuzzleCard';

let failures = 0;
const check = (label: string, ok: boolean) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`);
  if (!ok) failures++;
};
const near = (a: number, b: number) => Math.abs(a - b) < 1e-6;
const item = (kind: CollectItem['kind'], qty: number, price?: number, id = kind): CollectItem => ({ id, kind, qty, ...(price ? { price } : null) });

// ─── planning ────────────────────────────────────────────────────────────────
{
  const plan = planItems([item('pickup', 1)], 350000)!;
  check('one unpriced item takes the whole goal', plan.units.length === 1 && plan.units[0].price === 350000 && plan.other === 0);
}
{
  const plan = planItems([item('pickup', 1, 350000), item('tyres', 4)], 382000)!;
  check('unpriced units share what the priced ones leave', plan.units.length === 5 && plan.units.slice(1).every((u) => u.price === 8000));
}
{
  const plan = planItems([item('drone', 10, 120000)], 1300000)!;
  check('a goal beyond the priced items is «інше»', plan.itemsTotal === 1200000 && plan.other === 100000);
}
{
  const plan = planItems([item('drone', 2, 100000)])!;
  check('without a goal, prices make it', plan.itemsTotal === 200000 && plan.other === 0);
}
check('without a goal, an unpriced item can not be drawn', planItems([item('drone', 2)]) === null && !itemsAvailable([item('drone', 2)]));
check('nothing to draw without items', planItems([], 1000) === null && !itemsAvailable([], 1000) && !itemsAvailable(undefined, 1000));
{
  const plan = planItems([item('pickup', 1, 400000), item('tyres', 4)], 300000)!;
  check('priced lines over the goal: every unit shares the goal equally', plan.units.length === 5 && plan.units.every((u) => near(u.price, 60000)));
}
{
  const clean = cleanItems([item('drone', 2.7, -5), { id: 'x', kind: 'nope' as never, qty: 1 }, item('ugv', 0)]);
  check('clean: whole units, no bad price, unknown kinds dropped, at least one', clean.length === 2 && clean[0].qty === 2 && clean[0].price === undefined && clean[1].qty === 1);
}

// ─── filling ─────────────────────────────────────────────────────────────────
{
  const items = [item('drone', 10, 120000)];
  const plan = planItems(items, 1200000)!;
  const fills = unitFills(plan, 408000);
  check('money fills units one after another', fills[0] === 1 && fills[2] === 1 && near(fills[3], 0.4) && fills[4] === 0);
  const [line] = itemsProgress(items, plan, fills);
  check('a line counts its finished units and its share', line.done === 3 && near(line.fraction, 0.34));
  check('more than the goal: everything full', unitFills(plan, 5_000_000).every((f) => f === 1));
  check('nothing raised: everything empty', unitFills(plan, 0).every((f) => f === 0));
}
{
  const items = [item('pickup', 1, 350000, 'a'), item('tyres', 4, 8000, 'b')];
  const plan = planItems(items, 382000)!;
  const lines = itemsProgress(items, plan, unitFills(plan, 366000));
  check('lines fill in order: the pick-up first, then the tyres', lines[0].done === 1 && lines[1].done === 2 && near(lines[1].fraction, 0.5));
}

// ─── puzzle ──────────────────────────────────────────────────────────────────
{
  const grid = puzzleGrid(3, 2, [0, 0, 300, 200]);
  check('a 3×2 grid has 6 closed pieces', grid.length === 6 && grid.every((p) => p.d.startsWith('M') && p.d.endsWith('Z')));
  check('edge pieces have straight outer sides, inner edges have knobs', grid[0].d.split('C').length - 1 === 2 && grid[2].d.split('C').length - 1 === 3);
}
check('puzzle size: the line\'s cost in jars like this one', puzzleSize(50000, 5000) === 10);
check('puzzle size: within 4…80, 24 when unknown', puzzleSize(1000, 10000) === 4 && puzzleSize(10_000_000, 1000) === 80 && puzzleSize(undefined, 10000) === 24);
{
  // with no geometry to ask (as in Node), every piece of the box counts
  const pieces = puzzleFor(ITEM_ART.pickup, 35, null);
  check('a puzzle near the wanted size', Math.abs(pieces.length - 35) <= 8);
  check('a vehicle fills column by column', pieces.every((p, i) => i === 0 || p.col >= pieces[i - 1].col));
  // a fake silhouette: the left half of the box
  const half = puzzleFor(ITEM_ART.pickup, 20, (x) => x < 200);
  check('pieces off the drawing are left out', half.every((p) => p.x < 200));
  // four pieces in a row over a 100-wide box: the one nearest a quarter of the way in, if it lies wholly on the drawing
  const row4 = [5, 16, 16, 16].map((hit, i) => ({ hit, d: '', col: i, row: 0, x: i * 25, y: 0, w: 25, h: 100 }));
  const box = { box: [0, 0, 100, 100] as [number, number, number, number] };
  check('mine: a whole piece, a quarter of the way in', minePiece(row4, box) === 1);
  check('mine: no whole piece, the nearest one', minePiece(row4.map((p) => ({ ...p, hit: 9 })), { box: [0, 0, 120, 100] }) === 1 && minePiece([], box) === -1);
  const tyre = puzzleFor(ITEM_ART.tyres, 10, (x, y) => Math.hypot(x - 60, y - 60) <= 50);
  const t = tyre[minePiece(tyre, ITEM_ART.tyres)];
  check('mine: on a tyre, off the hub', Math.hypot(t.x + t.w / 2 - 60, t.y + t.h / 2 - 60) > 20);
}

// ─── layout ──────────────────────────────────────────────────────────────────
{
  const pickup = lineLayout('pickup', 1);
  check('a vehicle on its own spans the card', pickup.cols === 1 && pickup.cellW === CONTENT_WIDTH);
  const kits = lineLayout('medical', 12);
  check('twelve kits: two rows of six, small', kits.cols === 6 && kits.rows === 2 && kits.cellW <= 220);
  check('the big item is the tallest line', pickup.height > kits.height && pickup.height > lineLayout('tyres', 4).height);
  check('a single small item stays about half the card', lineLayout('drone', 1).cellW === 400);
  check('columns: a few in one row, many in at most three', columnsFor(5, false) === 5 && columnsFor(14, false) === 7 && columnsFor(25, false) === 9 && columnsFor(3, true) === 3);
}

// ─── boxes: three drawn, the rest in «Інше» ──────────────────────────────────
{
  const lines = [item('tyres', 8, 6000, 't'), item('pickup', 2, 450000, 'p'), item('tablet', 6, 20000, 'tb'), item('drone', 20, 30000, 'd'), item('laptop', 5, 50000, 'l')];
  check('default boxes: the three that cost most', defaultShownIds(lines, 2000000).join() === 'p,d,l');
  const b = itemBoxes(lines, 2000000, 1230000)!;
  check('boxes keep the list order, the rest goes to «Інше»', b.shown.map((l) => l.item.id).join() === 'p,d,l' && b.rest.map((l) => l.item.id).join() === 't,tb');
  check('money fills the boxes first: pick-ups done, 11 of 20 drones', b.shown[0].done === 2 && b.shown[1].done === 11 && b.shown[2].done === 0 && b.rest.every((l) => l.done === 0));
  const picked = itemBoxes(lines, 2000000, 1230000, ['t', 'gone'])!;
  check('a picked line is drawn, a removed one ignored', picked.shown.length === 1 && picked.shown[0].item.id === 't' && picked.shown[0].done === 8 && picked.rest.length === 4);
  check('no picked line left: back to the default three', itemBoxes(lines, 2000000, 0, ['gone'])!.shown.map((l) => l.item.id).join() === 'p,d,l');
  check('at most three boxes even if more are picked', itemBoxes(lines, 2000000, 0, ['t', 'p', 'tb', 'd'])!.shown.length === 3);
  check('layout: a vehicle first gets the big box, else the grid', defaultItemsLayout('pickup') === 'hero' && defaultItemsLayout('drone') === 'grid' && defaultItemsLayout(undefined) === 'grid');
}

// ─── drawings and cards ──────────────────────────────────────────────────────
check('every kind has a drawing', ITEM_KINDS.every((k) => ITEM_ART[k] && ITEM_ART[k].shapes.length > 0));
{
  const dark = itemColors(PALETTES.find((p) => p.id === 'dark-navy')!);
  const light = itemColors(PALETTES.find((p) => p.id === 'light-sky')!);
  check('colours: dark palette inks with its background, light with white', dark.ink === '#0f172a' && light.ink === '#ffffff');
  check('colours: on a photo the unpaid part is solid', itemColors(PALETTES[0], true).empty.startsWith('rgba('));
}
{
  const aggregates = { totalAmount: 218400, donationCount: 900, medianDonation: 200 } as never;
  const html = renderToStaticMarkup(<ItemsProgressCard aggregates={aggregates} goal={350000} items={[item('pickup', 1)]} />);
  check('progress card: amount, goal and the pick-up at 62%', html.includes('218') && html.includes('350') && html.includes('Пікап') && html.includes('62%') && html.includes('<svg'));
  check('progress card: what is left in typical donations', html.includes('донатів по') && html.includes('658'));
  const svgs = (h: string) => (h.match(/<svg/g) ?? []).length;
  const many = renderToStaticMarkup(<ItemsProgressCard aggregates={aggregates} goal={1200000} items={[item('drone', 10, 120000)]} />);
  check('progress card: one line spans the card and draws every unit', svgs(many) === 10 && many.includes('1 з 10 готово'));
  const user = [item('pickup', 1, 1800000, 'p'), item('medical', 12, 60000, 'm'), item('tyres', 4, 99750, 't')];
  const three = renderToStaticMarkup(<ItemsProgressCard aggregates={aggregates} goal={2919000} items={user} />);
  check('progress card: three lines are three boxes, no «Інше»', svgs(three) === 3 && three.includes('Аптечка') && three.includes(' × 12') && !three.includes('Інше'));
  const six = ['pickup', 'ugv', 'drone', 'tyres', 'medical', 'repair'].map((k, i) => item(k as CollectItem['kind'], 3, 1000 * (6 - i), `l${i}`));
  const boxed = renderToStaticMarkup(<ItemsProgressCard aggregates={aggregates} goal={63000} items={six} />);
  check('progress card: six lines are three boxes (the wide one draws its 3 pick-ups) and «Інше» with the rest listed', svgs(boxed) === 6 && boxed.includes('Інше') && boxed.includes('шина × 3, аптечка × 3, ремонт техніки × 3'));
  check('progress card: «НРК» keeps its capitals in the list', renderToStaticMarkup(<ItemsProgressCard aggregates={aggregates} goal={63000} items={six} itemIds={['l0', 'l2', 'l3']} />).includes('НРК × 3'));
  const hundred = renderToStaticMarkup(<ItemsProgressCard aggregates={aggregates} goal={200000} items={[item('pickup', 1, 100000, 'p'), item('medical', 40, 2500, 'm')]} />);
  check('progress card: a box of 40 kits is one picture «× 40»', svgs(hundred) === 2 && hundred.includes('× 40'));
  const extra = renderToStaticMarkup(<ItemsProgressCard aggregates={aggregates} goal={70000} items={six} />);
  check('progress card: goal beyond the items goes into «Інше»', extra.includes('і ще') && /7\s000 ₴/u.test(extra) && svgs(extra) === 6);
  const grid = renderToStaticMarkup(<ItemsProgressCard aggregates={aggregates} goal={63000} items={six} layout="grid" />);
  const hero = renderToStaticMarkup(<ItemsProgressCard aggregates={aggregates} goal={63000} items={six} layout="hero" />);
  check('progress card: the grid has two columns, «hero» three under the big one', grid.includes('repeat(2, minmax(0, 1fr))') && hero.includes('repeat(3, minmax(0, 1fr))'));
}
{
  const mainItems: CollectItem[] = [
    { id: 'p', kind: 'pickup', label: 'Пікап L200', qty: 1 },
    { id: 't', kind: 'tyres', label: 'Шини R16', qty: 4, price: 12500 },
    { id: 'l', kind: 'laptop', qty: 2 },
  ];
  const jar = { id: 'j', name: 'Моя банка', raised: 3150, target: 5000, jarId: '', addedAt: 0, mainItems, mainItemId: 't', mainOther: true, mainGoal: 200000, main: { shortId: 'x', goal: 350000, raised: 120000, title: 'Збір' } } as OwnJar;
  const part = ownJarPart(jar, 5000)!;
  check('part: the marked line, its cost and the jar\'s share', part.item.id === 't' && part.cost === 50000 && near(part.share!, 0.1) && part.mainGoal === 200000);
  check('part: the main goal from the link when none was typed', ownJarPart({ ...jar, mainGoal: undefined }, 5000)!.mainGoal === 350000);
  check('part: an unpriced line shares what the main goal leaves', ownJarPart({ ...jar, mainItemId: 'p' }, 5000)!.cost === 50000);
  check('part: none without a marked line, or a cost to find', ownJarPart({ ...jar, mainItemId: undefined }, 5000) === null && ownJarPart({ ...jar, mainItemId: 'p', mainGoal: undefined, main: undefined }, 5000) === null);
  const one = { mainItems: [{ id: 'n', kind: 'ugv' as const, qty: 1, price: 40000 }], mainGoal: 56000 };
  check('«Інше»: the lines cost less than the main goal', mainHasOther(one) && mainPlan(one)!.other === 16000 && !mainHasOther({ ...one, mainGoal: 40000 }));
  check('«Інше»: added by the user', mainHasOther({ ...one, mainGoal: 40000, mainOther: true }));
  const html = renderToStaticMarkup(<ItemsPuzzleCard jar={jar} goal={5000} />);
  check('puzzle card: the whole list, «та інше»', html.includes('Великий збір на:') && html.includes('Пікап L200, Шини R16, ноутбук та інше'));
  check('puzzle card: my part, the whole goal, its cost and my share', html.includes('Частина збору на «Шини R16 × 4»') && /200\s000 ₴/u.test(html) && /50\s000 ₴/u.test(html) && html.includes('10%') && html.includes('вартості'));
  check('puzzle card: what the main jar has raised, when linked', /120\s000 ₴/u.test(html) && html.includes('зібрано'));
}

// ─── names and search ────────────────────────────────────────────────────────
{
  const kinds: Record<string, string> = { pickup: 'Пікап', medical: 'Аптечка', drone: 'Дрон', generic: 'Предмет' };
  const name = (k: CollectItem['kind']) => kinds[k] ?? k;
  check('a line is called by its own name, else the drawing\'s', itemName({ kind: 'pickup', label: ' L200 для роти ' }, name) === 'L200 для роти' && itemName({ kind: 'pickup', label: '  ' }, name) === 'Пікап');
  const long = cleanItems([{ id: 'a', kind: 'medical', qty: 1, label: '  Аптечки\n  IFAK  ' + 'х'.repeat(80) }])[0];
  check('clean: a name is one line, trimmed, at most 60 characters', long.label!.startsWith('Аптечки IFAK х') && long.label!.length === 60);
  check('clean: an empty name is dropped', !('label' in cleanItems([{ id: 'a', kind: 'medical', qty: 1, label: '   ' }])[0]));
  const words = (k: CollectItem['kind']) => ({ medical: 'аптечки, ifak, турнікет, турнікети', drone: 'мавік, mavic, коптер', generic: 'starlink, старлінк' } as Record<string, string>)[k] ?? '';
  const found = searchKinds('турнік', name, words);
  check('search: another word finds the drawing, and says which', found.length === 1 && found[0].kind === 'medical' && found[0].via === 'турнікет');
  check('search: the drawing\'s own name, any case', searchKinds('ПІК', name, words)[0].kind === 'pickup' && !searchKinds('пік', name, words)[0].via);
  check('search: Starlink finds the parcel, Mavic the drone', searchKinds('Starlink', name, words)[0].kind === 'generic' && searchKinds('mavic', name, words)[0].kind === 'drone');
  check('search: nothing typed, every drawing', searchKinds('  ', name, words).length === ITEM_KINDS.length);
  check('search: nothing found, nothing listed', searchKinds('ґжщ', name, words).length === 0);
  check('a search as a name: capital first, spaces tidied', labelFromQuery('  турнікети  нові ') === 'Турнікети нові' && labelFromQuery('  ') === '');
  const aggregates = { totalAmount: 100000, donationCount: 10, medianDonation: 200 } as never;
  const html = renderToStaticMarkup(
    <ItemsProgressCard aggregates={aggregates} goal={400000} items={[{ id: 'p', kind: 'pickup', label: 'L200 для 3-ї роти', qty: 1, price: 300000 }, { id: 'a', kind: 'medical', label: 'Аптечки IFAK', qty: 10, price: 4000 }, { id: 's', kind: 'generic', label: 'Starlink Mini', qty: 2, price: 15000 }, { id: 't', kind: 'tyres', label: 'Шини R16', qty: 4, price: 7500 }]} />,
  );
  check('card: own names in the boxes, and as typed in «Інше»', html.includes('L200 для 3-ї роти') && html.includes('Аптечки IFAK') && html.includes('Starlink Mini') && html.includes('Шини R16 × 4'));
  check('card: a name wraps to two lines at most', html.includes('-webkit-line-clamp:2'));

}

// ─── edge cases found by the visual sweep ────────────────────────────────────
{
  const unpriced = planItems([item('ugv', 2, undefined, 'u'), item('laptop', 7, undefined, 'l')], 700000)!;
  check('edge: unpriced shares leave no «Інше: 0 ₴»', unpriced.other === 0);
  const zero = renderToStaticMarkup(<ItemsProgressCard aggregates={{ totalAmount: 0, donationCount: 10, medianDonation: 200 } as never} goal={700000} items={[item('ugv', 2, undefined, 'u'), item('laptop', 7, undefined, 'l')]} />);
  check('edge: no «Інше» line when nothing is left over', !zero.includes('Інше'));
  const almost = renderToStaticMarkup(<ItemsProgressCard aggregates={{ totalAmount: 999900, donationCount: 10, medianDonation: 200 } as never} goal={1000000} items={[item('pickup', 1, undefined, 'p')]} />);
  check('edge: no «≈ 1 донатів» when less than a typical donation is left', !almost.includes('донатів по'));
  const tiny = { id: 'j', name: 'Банка', raised: 300, jarId: '', addedAt: 0, mainItems: [item('pickup', 1, 2000000, 'p')], mainItemId: 'p' } as OwnJar;
  const html = renderToStaticMarkup(<ItemsPuzzleCard jar={tiny} goal={500} />);
  check('edge: a tiny share reads «<1%», not 1%', html.includes('&lt;1%') && !/>1%</.test(html));
  const over = { ...tiny, mainItems: [item('drone', 1, 3000, 'd')], mainItemId: 'd' } as OwnJar;
  check('edge: a goal above the cost reads 100%', renderToStaticMarkup(<ItemsPuzzleCard jar={over} goal={10000} />).includes('100%'));
  const long = { ...tiny, mainItems: Array.from({ length: 10 }, (_, i) => item('generic', 1, 1000, 'g' + i, `Предмет номер ${i} з дуже довгою назвою`)), mainItemId: 'g0' } as OwnJar;
  check('edge: the main list is held to three lines', /data-element="list" style="[^"]*-webkit-line-clamp:3/.test(renderToStaticMarkup(<ItemsPuzzleCard jar={long} goal={500} />)));
}

console.log(failures === 0 ? '\nAll collect-items checks passed.' : `\n${failures} check(s) FAILED`);
process.exitCode = failures === 0 ? 0 : 1;
