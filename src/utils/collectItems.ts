// «Що збираємо»: what a fundraiser buys, drawn as line art that fills with colour as the money comes in.
//
// The drawings are original, generic shapes (a pick-up, not a particular make), and every one is built
// from closed shapes (what fills) plus lines drawn on top (what keeps it readable once filled).

import type { CollectItem, CollectItemKind, ItemsLayout, OwnJar } from '../types';
import { generateId } from './id';

export type Box = [x: number, y: number, w: number, h: number];

export interface ItemShape {
  /** a closed path… */
  d?: string;
  /** …or a circle: cx, cy, r */
  c?: [number, number, number];
}

export interface ItemArt {
  /** the drawing's own coordinates */
  vb: Box;
  /** the area its silhouette covers: the puzzle is cut over this */
  box: Box;
  /** the silhouette: what fills, and what the outline traces */
  shapes: ItemShape[];
  /** glass, crosses, hatches: shaded a little darker than the fill */
  marks: string[];
  /** lines inside the silhouette */
  details: string[];
  circles: Array<[number, number, number]>;
  /** vehicles drive in from the left; everything else fills from the bottom up */
  dir: 'x' | 'y';
  /** the outline's width in the drawing's units, so that every item looks drawn with the same pen */
  pen: number;
}

const tyreTread = (() => {
  const out: string[] = [];
  for (let i = 0; i < 28; i++) {
    const a = (i / 28) * Math.PI * 2;
    const p = (r: number) => `${(60 + r * Math.cos(a)).toFixed(1)},${(60 + r * Math.sin(a)).toFixed(1)}`;
    out.push(`M${p(42)} L${p(50)}`);
  }
  return out;
})();

const lugs = (cx: number, cy: number, r: number, n: number, size: number): Array<[number, number, number]> =>
  Array.from({ length: n }, (_, i) => {
    const a = (i / n) * Math.PI * 2 - Math.PI / 2;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a), size];
  });

export const ITEM_ART: Record<CollectItemKind, ItemArt> = {
  pickup: {
    vb: [0, 0, 400, 168],
    box: [16, 36, 369, 123],
    shapes: [
      { d: 'M16,130 L16,90 L168,90 L170,44 Q171,36 180,36 L262,36 Q271,36 277,42 L304,80 L362,86 Q380,88 383,102 L385,124 Q385,130 378,130 L345,130 A33,33 0 0 0 279,130 L121,130 A33,33 0 0 0 55,130 Z' },
      { c: [88, 134, 25] },
      { c: [312, 134, 25] },
    ],
    marks: ['M182,46 L230,46 L230,80 L182,80 Z', 'M238,46 L256,46 Q263,46 267,51 L290,80 L238,80 Z'],
    details: ['M22,104 L162,104', 'M236,84 L236,126', 'M172,84 L172,126', 'M248,96 L262,96', 'M292,72 L301,66 L305,73', 'M366,93 L380,97 L380,103 L369,101 Z', 'M16,96 L23,96 L23,110 L16,110'],
    circles: [[88, 134, 12], [312, 134, 12], [88, 134, 3], [312, 134, 3]],
    dir: 'x',
    pen: 2.6,
  },
  tyres: {
    vb: [0, 0, 120, 120],
    box: [10, 10, 100, 100],
    shapes: [{ c: [60, 60, 50] }],
    marks: [],
    details: tyreTread,
    circles: [[60, 60, 42], [60, 60, 26], [60, 60, 8], ...lugs(60, 60, 16, 5, 2.6)],
    dir: 'y',
    pen: 2.6,
  },
  drone: {
    vb: [0, 0, 160, 126],
    box: [11, 4, 138, 118],
    shapes: [
      { d: 'M66,42 Q66,36 72,36 L88,36 Q94,36 94,42 L94,84 Q94,90 88,90 L72,90 Q66,90 66,84 Z' },
      { d: 'M68,46 L34,22 L30,28 L66,52 Z' },
      { d: 'M92,46 L126,22 L130,28 L94,52 Z' },
      { d: 'M68,80 L34,104 L30,98 L66,74 Z' },
      { d: 'M92,80 L126,104 L130,98 L94,74 Z' },
      { c: [32, 25, 21] },
      { c: [128, 25, 21] },
      { c: [32, 101, 21] },
      { c: [128, 101, 21] },
    ],
    marks: [],
    details: ['M17,19 L47,31', 'M113,31 L143,19', 'M17,107 L47,95', 'M113,95 L143,107', 'M72,46 L88,46'],
    circles: [[32, 25, 4], [128, 25, 4], [32, 101, 4], [128, 101, 4], [80, 82, 5]],
    dir: 'y',
    pen: 2.6,
  },
  // a tracked ground robot (НРК): hull on tracks, with a camera on a mast
  ugv: {
    vb: [0, 0, 300, 150],
    box: [20, 18, 260, 122],
    shapes: [
      { d: 'M42,96 L258,96 A22,22 0 0 1 258,140 L42,140 A22,22 0 0 1 42,96 Z' },
      { d: 'M36,96 L58,62 L236,62 L264,96 Z' },
      { d: 'M188,63 L188,40 L198,40 L198,63 Z' },
      { d: 'M174,22 Q174,18 178,18 L214,18 Q218,18 218,22 L218,38 Q218,42 214,42 L178,42 Q174,42 174,38 Z' },
    ],
    marks: ['M84,68 L132,68 L132,80 L84,80 Z'],
    details: ['M46,84 L252,84', 'M70,62 L62,28'],
    circles: [...[52, 101, 150, 199, 248].map((x): [number, number, number] => [x, 118, 13]), ...[52, 101, 150, 199, 248].map((x): [number, number, number] => [x, 118, 3.5]), [205, 30, 6]],
    dir: 'x',
    pen: 2.4,
  },
  // an ambulance van for medical evacuation
  medevac: {
    vb: [0, 0, 400, 176],
    box: [16, 16, 370, 153],
    shapes: [
      { d: 'M16,140 L16,42 Q16,30 28,30 L262,30 Q274,30 281,38 L326,88 L370,96 Q386,99 386,114 L386,134 Q386,140 380,140 L346,140 A32,32 0 0 0 282,140 L118,140 A32,32 0 0 0 54,140 Z' },
      { d: 'M190,31 L190,20 Q190,16 194,16 L222,16 Q226,16 226,20 L226,31 Z' },
      { c: [86, 144, 25] },
      { c: [314, 144, 25] },
    ],
    marks: [
      'M270,42 L276,42 Q281,42 284,46 L315,86 L270,86 Z',
      'M188,44 L250,44 L250,76 L188,76 Z',
      'M108,56 L130,56 L130,74 L148,74 L148,96 L130,96 L130,114 L108,114 L108,96 L90,96 L90,74 L108,74 Z',
    ],
    details: ['M262,40 L262,134', 'M24,46 L24,132', 'M270,100 L284,100', 'M316,76 L325,70 L329,77', 'M368,104 L382,108 L382,115 L370,113 Z'],
    circles: [[86, 144, 12], [314, 144, 12], [86, 144, 3], [314, 144, 3]],
    dir: 'x',
    pen: 2.6,
  },
  // a toolbox: repairs of vehicles and equipment
  repair: {
    vb: [0, 0, 140, 124],
    box: [10, 14, 120, 100],
    shapes: [
      { d: 'M10,46 Q10,42 14,42 L126,42 Q130,42 130,46 L130,110 Q130,114 126,114 L14,114 Q10,114 10,110 Z' },
      { d: 'M44,43 L44,22 Q44,14 52,14 L88,14 Q96,14 96,22 L96,43 L86,43 L86,24 L54,24 L54,43 Z' },
    ],
    marks: ['M26,56 L38,56 L38,70 L26,70 Z', 'M102,56 L114,56 L114,70 L102,70 Z'],
    details: ['M10,62 L130,62', 'M60,62 L60,72 L80,72 L80,62', 'M44,98 L96,98'],
    circles: [],
    dir: 'y',
    pen: 2.6,
  },
  // a first-aid bag: medical equipment
  medical: {
    vb: [0, 0, 140, 124],
    box: [10, 12, 120, 102],
    shapes: [
      { d: 'M10,38 Q10,30 18,30 L122,30 Q130,30 130,38 L130,106 Q130,114 122,114 L18,114 Q10,114 10,106 Z' },
      { d: 'M48,31 L48,18 Q48,12 54,12 L86,12 Q92,12 92,18 L92,31 L83,31 L83,20 L57,20 L57,31 Z' },
    ],
    marks: ['M61,48 L79,48 L79,63 L94,63 L94,81 L79,81 L79,96 L61,96 L61,81 L46,81 L46,63 L61,63 Z'],
    details: [],
    circles: [],
    dir: 'y',
    pen: 2.6,
  },
  // an open laptop, seen from the front
  laptop: {
    vb: [0, 0, 170, 120],
    box: [8, 8, 154, 104],
    shapes: [
      { d: 'M28,15 Q28,8 35,8 L135,8 Q142,8 142,15 L142,84 L28,84 Z' },
      { d: 'M20,88 L150,88 L161,106 Q163,112 156,112 L14,112 Q7,112 9,106 Z' },
    ],
    marks: ['M37,17 L133,17 L133,76 L37,76 Z'],
    details: ['M24,95 L146,95', 'M22,100 L148,100', 'M68,106 L102,106', 'M28,86 L142,86'],
    circles: [[85, 12.5, 1.6]],
    dir: 'y',
    pen: 2.6,
  },
  // a tablet in a rugged case, lying wide, with a map on its screen
  tablet: {
    vb: [0, 0, 170, 120],
    box: [6, 12, 158, 96],
    shapes: [
      { d: 'M14,22 Q14,12 24,12 L146,12 Q156,12 156,22 L156,98 Q156,108 146,108 L24,108 Q14,108 14,98 Z' },
      { d: 'M6,20 Q6,12 14,12 L22,12 L22,30 L6,30 Z' },
      { d: 'M164,20 Q164,12 156,12 L148,12 L148,30 L164,30 Z' },
      { d: 'M6,100 Q6,108 14,108 L22,108 L22,90 L6,90 Z' },
      { d: 'M164,100 Q164,108 156,108 L148,108 L148,90 L164,90 Z' },
    ],
    marks: ['M28,24 L142,24 L142,96 L28,96 Z'],
    details: ['M28,66 Q56,48 78,64 Q100,80 142,52', 'M70,24 L60,96', 'M104,44 L110,38 M104,38 L110,44'],
    circles: [],
    dir: 'y',
    pen: 2.6,
  },
  // a parcel: for anything the library has no drawing of
  generic: {
    vb: [0, 0, 150, 130],
    box: [14, 22, 122, 100],
    shapes: [{ d: 'M14,40 L74,22 L136,40 L136,104 L76,122 L14,104 Z' }],
    marks: [],
    details: ['M14,40 L76,58 L136,40', 'M76,58 L76,122', 'M44,31 L106,49 L106,70', 'M44,31 L44,50'],
    circles: [],
    dir: 'y',
    pen: 2.6,
  },
};

/** «Інше»: a stack of boxes for everything a card has no room to draw. It is never filled. */
export const OTHER_ART: ItemArt = {
  vb: [0, 0, 160, 130],
  box: [8, 18, 144, 106],
  shapes: [
    { d: 'M8,74 L78,74 L78,124 L8,124 Z' },
    { d: 'M84,74 L152,74 L152,124 L84,124 Z' },
    { d: 'M44,18 L118,18 L118,68 L44,68 Z' },
  ],
  marks: [],
  details: ['M36,74 L36,88 L50,88 L50,74', 'M111,74 L111,88 L125,88 L125,74', 'M74,18 L74,32 L88,32 L88,18', 'M16,114 L32,114', 'M92,114 L108,114', 'M52,58 L68,58'],
  circles: [],
  dir: 'y',
  pen: 2.6,
};

/** The order the picker lists them in: the neutral one, for things with no drawing, comes last. */
export const ITEM_KINDS: CollectItemKind[] = ['pickup', 'tyres', 'drone', 'ugv', 'medevac', 'repair', 'medical', 'laptop', 'tablet', 'generic'];

/** The longest name a line can have: two lines on a card. */
export const MAX_LABEL_LENGTH = 60;

/** What a line is called: its own name, or the drawing's. */
export const itemName = (item: Pick<CollectItem, 'kind' | 'label'>, kindName: (kind: CollectItemKind) => string): string =>
  item.label?.trim() || kindName(item.kind);

/** For search: lower case, ʼ and ' alike, no extra spaces. */
const norm = (s: string) => s.toLocaleLowerCase('uk').replace(/[ʼ’`]/g, "'").replace(/\s+/g, ' ').trim();

export interface KindMatch {
  kind: CollectItemKind;
  /** the word that matched when it isn't the kind's own name («турнікет» for the first-aid bag) */
  via?: string;
}

/**
 * The drawings that fit what the user typed: a word of the query starts one of the kind's names or synonyms
 * (`words` gives them, comma-separated, from the strings). The kind's own name ranks first; no query, all kinds.
 */
export function searchKinds(query: string, names: (kind: CollectItemKind) => string, words: (kind: CollectItemKind) => string): KindMatch[] {
  const q = norm(query);
  if (!q) return ITEM_KINDS.map((kind) => ({ kind }));
  const terms = q.split(' ');
  const hit = (w: string) => terms.some((t) => norm(w).split(' ').some((part) => part.startsWith(t)));
  const out: Array<KindMatch & { rank: number }> = [];
  for (const kind of ITEM_KINDS) {
    if (hit(names(kind))) out.push({ kind, rank: 0 });
    else {
      const via = words(kind).split(',').map((w) => w.trim()).find((w) => w && hit(w));
      if (via) out.push({ kind, via, rank: 1 });
    }
  }
  return out.sort((a, b) => a.rank - b.rank).map(({ kind, via }) => (via ? { kind, via } : { kind }));
}

/** A drawing's own name inside a list: «Шина» → «шина», but «НРК» stays as it is. */
export const inList = (name: string) => (/^\p{Lu}\p{Ll}/u.test(name) ? name[0].toLocaleLowerCase('uk') + name.slice(1) : name);

/** Names for a list on a card: the user's own as typed, the drawings' own in lower case. */
export const listName = (item: Pick<CollectItem, 'kind' | 'label'>, kindName: (kind: CollectItemKind) => string) =>
  item.label?.trim() || inList(kindName(item.kind));

/** A query as a name for the card: «турнікети» → «Турнікети». */
export const labelFromQuery = (query: string) => {
  const q = query.replace(/\s+/g, ' ').trim().slice(0, MAX_LABEL_LENGTH);
  return q ? q[0].toLocaleUpperCase('uk') + q.slice(1) : '';
};

export const newCollectItem = (kind: CollectItemKind = 'pickup'): CollectItem => ({ id: generateId(), kind, qty: 1 });

/** Whole units, at least one, a price only when it is a real one, a name only when there is one. */
export const cleanItems = (items: CollectItem[]): CollectItem[] =>
  items
    .filter((i) => ITEM_KINDS.includes(i.kind))
    .map((i) => {
      const qty = Math.max(1, Math.floor(i.qty || 1));
      const price = i.price && i.price > 0 ? Math.round(i.price) : undefined;
      const label = i.label?.replace(/\s+/g, ' ').trim().slice(0, MAX_LABEL_LENGTH);
      return { id: i.id, kind: i.kind, ...(label ? { label } : null), qty, ...(price ? { price } : null) };
    });

export interface ItemUnit {
  itemId: string;
  kind: CollectItemKind;
  /** what this one unit costs, UAH */
  price: number;
}

export interface ItemsPlan {
  /** every unit, in the order the money fills them */
  units: ItemUnit[];
  /** what the items cost together */
  itemsTotal: number;
  /** the goal beyond the items (fuel, repairs…): filled after them, shown as «інше» */
  other: number;
}

/**
 * Prices every unit. Priced lines keep their price; the goal left after them is shared equally by the
 * unpriced units. With no goal, every line needs a price. If the priced lines already use up the goal,
 * the unpriced ones can't be priced from it, so all units share the goal equally instead.
 */
export function planItems(items: CollectItem[], goal?: number): ItemsPlan | null {
  const clean = cleanItems(items);
  if (clean.length === 0) return null;
  const priced = clean.reduce((s, i) => s + (i.price ? i.price * i.qty : 0), 0);
  const unpriced = clean.reduce((s, i) => s + (i.price ? 0 : i.qty), 0);
  const total = goal && goal > 0 ? goal : priced;
  if (total <= 0) return null;

  let each: (i: CollectItem) => number;
  if (unpriced === 0) each = (i) => i.price!;
  else if (total - priced > 0) each = (i) => i.price ?? (total - priced) / unpriced;
  else {
    const all = clean.reduce((s, i) => s + i.qty, 0);
    each = () => total / all;
  }
  const units: ItemUnit[] = clean.flatMap((i) => Array.from({ length: i.qty }, () => ({ itemId: i.id, kind: i.kind, price: each(i) })));
  const itemsTotal = units.reduce((s, u) => s + u.price, 0);
  // whole hryvnias: unpriced shares leave fractions behind, and «Інше: 0 ₴» is no line to show
  return { units, itemsTotal, other: Math.max(0, Math.round(total - itemsTotal)) };
}

/** Whether a project's items can be drawn: there are some, and a goal or their prices say what they cost. */
export const itemsAvailable = (items: CollectItem[] | undefined, goal?: number) => !!items?.length && planItems(items, goal) !== null;

/** How full each unit is (0…1): the money fills them one after another, in order. */
export function unitFills(plan: ItemsPlan, raised: number): number[] {
  let left = Math.max(0, raised);
  return plan.units.map((u) => {
    const f = u.price > 0 ? Math.min(1, left / u.price) : 1;
    left = Math.max(0, left - u.price);
    return f;
  });
}

export interface ItemProgress {
  item: CollectItem;
  /** units fully paid for */
  done: number;
  /** how far the whole line is, 0…1 */
  fraction: number;
}

/** Each line's progress, from the units' fills. */
export function itemsProgress(items: CollectItem[], plan: ItemsPlan, fills: number[]): ItemProgress[] {
  return cleanItems(items).map((item) => {
    const mine = plan.units.map((u, i) => (u.itemId === item.id ? fills[i] : null)).filter((f): f is number => f !== null);
    return { item, done: mine.filter((f) => f >= 1).length, fraction: mine.length ? mine.reduce((s, f) => s + f, 0) / mine.length : 0 };
  });
}

// ─── Boxes: what a card draws, and what goes in «Інше» ───────────────────────

/** A card draws at most this many item lines; the rest are listed in one «Інше» box. */
export const MAX_ITEM_BOXES = 3;

export interface ItemBoxes {
  /** priced in the order the card fills: the drawn lines first, then the rest */
  plan: ItemsPlan;
  /** the lines drawn, each in its own box, in the list's order */
  shown: ItemProgress[];
  /** the lines listed in «Інше» */
  rest: ItemProgress[];
}

/** What each line costs in all. */
function lineCosts(plan: ItemsPlan): Map<string, number> {
  const out = new Map<string, number>();
  for (const u of plan.units) out.set(u.itemId, (out.get(u.itemId) ?? 0) + u.price);
  return out;
}

/** The lines a card draws by default: the three that cost most, ties in the list's order. */
export function defaultShownIds(items: CollectItem[], goal?: number): string[] {
  const plan = planItems(items, goal);
  if (!plan) return [];
  const cost = lineCosts(plan);
  return cleanItems(items)
    .map((item, i) => ({ id: item.id, cost: cost.get(item.id) ?? 0, i }))
    .sort((a, b) => b.cost - a.cost || a.i - b.i)
    .slice(0, MAX_ITEM_BOXES)
    .map((x) => x.id);
}

/** The lines `picked` names that still exist (at most three), or the default three when none do. */
export function shownIdsFor(items: CollectItem[], goal: number | undefined, picked: string[] | undefined): string[] {
  const ids = new Set(cleanItems(items).map((i) => i.id));
  const valid = (picked ?? []).filter((id) => ids.has(id)).slice(0, MAX_ITEM_BOXES);
  return valid.length ? valid : defaultShownIds(items, goal);
}

/**
 * Splits the lines into the boxes a card draws and the «Інше» list, and fills them in that order: the money
 * goes to the drawn lines first (in the list's order), then to the rest. Prices don't depend on the order.
 */
export function itemBoxes(items: CollectItem[], goal: number | undefined, raised: number, picked?: string[]): ItemBoxes | null {
  const clean = cleanItems(items);
  const shownIds = new Set(shownIdsFor(clean, goal, picked));
  const shownItems = clean.filter((i) => shownIds.has(i.id));
  const ordered = [...shownItems, ...clean.filter((i) => !shownIds.has(i.id))];
  const plan = planItems(ordered, goal);
  if (!plan) return null;
  const lines = itemsProgress(ordered, plan, unitFills(plan, raised));
  return { plan, shown: lines.slice(0, shownItems.length), rest: lines.slice(shownItems.length) };
}

/** The layout a card starts with: a vehicle first gets the big box, anything else sits in the grid. */
export const defaultItemsLayout = (first: CollectItemKind | undefined): ItemsLayout =>
  first && ITEM_ART[first].dir === 'x' ? 'hero' : 'grid';

// ─── Layout: how the drawings share the card ─────────────────────────────────

/** The width a card's content has (1080 less the side padding). */
export const CONTENT_WIDTH = 920;
export const GAP_X = 24;
export const GAP_Y = 20;

export interface LineLayout {
  cols: number;
  rows: number;
  /** each drawing's width at its natural size, px */
  cellW: number;
  /** the line's drawings at their natural size, px: what it would take with room to spare */
  height: number;
}

/** How many to a row: vehicles are wide, the rest about square. Many small things go in long rows, so they
 * stay a band under the big item instead of a wall that pushes it aside. */
export function columnsFor(count: number, wide: boolean): number {
  if (count <= 1) return 1;
  if (wide) return count <= 3 ? count : count <= 8 ? 4 : 5;
  return count <= 6 ? count : count <= 16 ? Math.ceil(count / 2) : count <= 30 ? Math.ceil(count / 3) : 10;
}

/**
 * One line of drawings at its natural size: the columns, how wide each drawing is and how tall the line is.
 * A vehicle on its own spans the card; anything else alone stays about half as wide, and small things in a
 * row stay small. The card shrinks every line by the same factor when they don't fit, so a pick-up stays
 * the big picture and a dozen first-aid kits stay a band beneath it.
 */
export function lineLayout(kind: CollectItemKind, count: number): LineLayout {
  const art = ITEM_ART[kind];
  const wide = art.dir === 'x';
  const cols = Math.min(columnsFor(count, wide), Math.max(1, count));
  const rows = Math.ceil(count / cols);
  const room = (CONTENT_WIDTH - (cols - 1) * GAP_X) / cols;
  const cellW = Math.min(room, wide ? CONTENT_WIDTH : count === 1 ? 400 : 220);
  const aspect = art.vb[2] / art.vb[3];
  return { cols, rows, cellW, height: rows * (cellW / aspect) + (rows - 1) * GAP_Y };
}

// ─── Puzzle: a drawing cut into pieces, one piece per friendly jar ───────────

export interface PuzzlePiece {
  d: string;
  col: number;
  row: number;
  x: number;
  y: number;
  w: number;
  h: number;
  /** of 16 points spread over the piece's square, how many lie on the drawing */
  hit: number;
}

const pt = (p: number[]) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`;

/** A jigsaw grid over `box`: each inner edge has a knob that bulges into one of its two pieces. */
export function puzzleGrid(cols: number, rows: number, box: Box): Omit<PuzzlePiece, 'hit'>[] {
  const [X, Y, W, H] = box;
  const cw = W / cols, ch = H / rows, r = Math.min(cw, ch) * 0.17;
  // which way an edge's knob points: fixed per edge, so both pieces that share it agree
  const hs = (c: number, row: number) => ((c + row) % 2 ? 1 : -1);
  const vs = (c: number, row: number) => ((c * 3 + row) % 2 ? 1 : -1);
  const seg = (A: number[], B: number[], n: number[] | null) => {
    if (!n) return ` L${pt(B)}`;
    const M = [(A[0] + B[0]) / 2, (A[1] + B[1]) / 2];
    const len = Math.hypot(B[0] - A[0], B[1] - A[1]);
    const t = [(B[0] - A[0]) / len, (B[1] - A[1]) / len];
    const P1 = [M[0] - t[0] * r, M[1] - t[1] * r], P2 = [M[0] + t[0] * r, M[1] + t[1] * r];
    const C1 = [P1[0] + n[0] * r * 1.7 - t[0] * r * 1.1, P1[1] + n[1] * r * 1.7 - t[1] * r * 1.1];
    const C2 = [P2[0] + n[0] * r * 1.7 + t[0] * r * 1.1, P2[1] + n[1] * r * 1.7 + t[1] * r * 1.1];
    return ` L${pt(P1)} C${pt(C1)} ${pt(C2)} ${pt(P2)} L${pt(B)}`;
  };
  const out: Omit<PuzzlePiece, 'hit'>[] = [];
  for (let c = 0; c < cols; c++) {
    for (let row = 0; row < rows; row++) {
      const x = X + c * cw, y = Y + row * ch;
      const TL = [x, y], TR = [x + cw, y], BR = [x + cw, y + ch], BL = [x, y + ch];
      const d =
        `M${pt(TL)}` +
        seg(TL, TR, row > 0 ? [0, hs(c, row - 1)] : null) +
        seg(TR, BR, c < cols - 1 ? [vs(c, row), 0] : null) +
        seg(BR, BL, row < rows - 1 ? [0, hs(c, row)] : null) +
        seg(BL, TL, c > 0 ? [vs(c - 1, row), 0] : null) +
        ' Z';
      out.push({ d, col: c, row, x, y, w: cw, h: ch });
    }
  }
  return out;
}

export type InsideTest = (x: number, y: number) => boolean;

/** The pieces that are really part of the drawing (not just empty corners of its box), in the order the
 * drawing fills: column by column for a vehicle, row by row from the bottom for the rest. */
export function puzzleOnArt(cols: number, rows: number, art: ItemArt, inside: InsideTest | null): PuzzlePiece[] {
  const pieces = puzzleGrid(cols, rows, art.box).map((p) => {
    let hit = 16;
    if (inside) {
      hit = 0;
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) if (inside(p.x + (p.w * (i + 0.5)) / 4, p.y + (p.h * (j + 0.5)) / 4)) hit++;
    }
    return { ...p, hit };
  });
  return pieces
    .filter((p) => p.hit >= 3)
    .sort((a, b) => (art.dir === 'x' ? a.col - b.col || b.row - a.row : b.row - a.row || a.col - b.col));
}

/** A grid whose pieces on the drawing come as close as can be to `wanted` (pieces of about square shape). */
export function puzzleFor(art: ItemArt, wanted: number, inside: InsideTest | null): PuzzlePiece[] {
  const [, , w, h] = art.box;
  let best: PuzzlePiece[] = [];
  for (let rows = 2; rows <= 12; rows++) {
    const cols = Math.max(2, Math.round((rows * w) / h));
    const pieces = puzzleOnArt(cols, rows, art, inside);
    if (best.length === 0 || Math.abs(pieces.length - wanted) < Math.abs(best.length - wanted)) best = pieces;
    if (pieces.length > wanted * 1.6) break;
  }
  return best;
}

/** How many pieces a friendly jar's puzzle has: what its line costs in jars like this one, within reason. */
export function puzzleSize(cost: number | undefined, jarGoal: number | undefined): number {
  if (!cost || !jarGoal || jarGoal <= 0) return 24;
  return Math.min(80, Math.max(4, Math.round(cost / jarGoal)));
}

/** Which piece is the jar's: a piece wholly on the drawing (so it reads as part of it), the one nearest a
 * point up and to the left of the middle. That keeps it off a tyre's hub and a drone's body, where a piece
 * says little, and on the side of a vehicle. */
export function minePiece(pieces: PuzzlePiece[], art: Pick<ItemArt, 'box'>): number {
  if (pieces.length === 0) return -1;
  const [x, y, w, h] = art.box;
  const tx = x + w * 0.25, ty = y + h * 0.3;
  const whole = pieces.some((p) => p.hit === 16);
  let best = 0, bestD = Infinity;
  pieces.forEach((p, i) => {
    if (whole && p.hit !== 16) return;
    const d = Math.hypot(p.x + p.w / 2 - tx, p.y + p.h / 2 - ty);
    if (d < bestD) {
      best = i;
      bestD = d;
    }
  });
  return best;
}

// ─── A friendly jar's part of the main fundraiser ───────────────────────────

export interface OwnJarPart {
  /** the line this jar helps pay for */
  item: CollectItem;
  /** what that line costs: its price × quantity, or without a price its share of what the main goal leaves */
  cost: number;
  /** the jar's goal against that cost (0…1+); null without a goal */
  share: number | null;
  /** the main fundraiser's goal, as the user gave it or as its link says */
  mainGoal?: number;
}

type MainList = Pick<OwnJar, 'mainItems' | 'mainItemId' | 'mainGoal' | 'main' | 'mainOther'>;

const mainGoalOf = (jar: MainList) => jar.mainGoal ?? (jar.main?.goal && jar.main.goal > 0 ? jar.main.goal : undefined);

/** The main fundraiser's list priced like a project's: unpriced lines share what the main goal leaves, and
 * what the priced ones leave of it is «Інше». Null when nothing can be priced. */
export const mainPlan = (jar: MainList) => planItems(jar.mainItems ?? [], mainGoalOf(jar));

/** Whether the list ends with «та інше»: the user added it, or the lines cost less than the main goal. */
export const mainHasOther = (jar: MainList) => !!jar.mainOther || (mainPlan(jar)?.other ?? 0) > 0;

/** The line a friendly jar pays for and what its goal is of it; null until it has a line with a cost. */
export function ownJarPart(jar: MainList, goal?: number): OwnJarPart | null {
  const item = cleanItems(jar.mainItems ?? []).find((i) => i.id === jar.mainItemId);
  const plan = mainPlan(jar);
  // without a price the line's cost is its share of the main goal, so there has to be one
  if (!item || !plan || (!item.price && !mainGoalOf(jar))) return null;
  const cost = plan.units.filter((u) => u.itemId === item.id).reduce((s, u) => s + u.price, 0);
  if (!(cost > 0)) return null;
  const mainGoal = mainGoalOf(jar);
  return { item, cost, share: goal && goal > 0 ? goal / cost : null, ...(mainGoal ? { mainGoal } : null) };
}
