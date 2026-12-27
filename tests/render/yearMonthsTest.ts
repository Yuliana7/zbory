import { yearMonths } from '../../src/utils/yearMonths';

let failures = 0;
const check = (label: string, ok: boolean) => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}`);
  if (!ok) failures++;
};

const at = (iso: string, amount: number) => ({ timestamp: new Date(`${iso}T12:00:00`), amount });

const { months, quarters } = yearMonths(2026, [
  { id: 'a', kind: 'main', donations: [at('2026-03-10', 100), at('2026-03-20', 50), at('2026-10-01', 1000)] },
  { id: 'own:b', kind: 'friendly', donations: [at('2026-03-15', 30)], days: [{ date: '2026-11-02', amount: 200 }] },
  // money known only by day, from a friendly jar with no statement
  { id: 'own:c', kind: 'friendly', donations: [], days: [{ date: '2026-10-05', amount: 400 }, { date: '2026-10-06', amount: 0 }] },
]);

check('months: January to December', months.length === 12 && months[0].key === '2026-01' && months[11].key === '2026-12');
check('months: an empty month is there with nothing in it', months[0].main === 0 && months[0].friendly === 0);
check('months: main and friendly apart', months[2].main === 150 && months[2].friendly === 30);
check('months: days without donations count', months[9].main === 1000 && months[9].friendly === 400 && months[10].friendly === 200);
const total = months.reduce((s, m) => s + m.main + m.friendly, 0);
check('months: the bars come to everything', total === 1780);

check('quarters: only those with money', quarters.map((q) => q.quarter).join() === '1,4');
check('quarters: amount, donations and jars', quarters[0].amount === 180 && quarters[0].donations === 3 && quarters[0].jars === 2);
check('quarters: money by day adds no donations', quarters[1].amount === 1600 && quarters[1].donations === 1 && quarters[1].jars === 3);

// a jar closed this year that started the year before
const early = yearMonths(2026, [{ id: 'x', kind: 'main', donations: [at('2025-11-20', 10), at('2026-01-05', 5)] }]);
check('months: a start in the year before comes first', early.months[0].key === '2025-11' && early.months.length === 14 && early.months[0].main === 10);
check('quarters: and gets its own quarter', early.quarters[0].year === 2025 && early.quarters[0].quarter === 4);

check('no jars: an empty year', yearMonths(2026, []).months.length === 12 && yearMonths(2026, []).quarters.length === 0);

console.log(failures === 0 ? '\nAll year-month checks passed.' : `\n${failures} check(s) FAILED`);
process.exitCode = failures === 0 ? 0 : 1;
