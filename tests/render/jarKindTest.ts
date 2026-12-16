import type { OwnJar } from '../../src/types';
import { manualRowsToRawDonations, rawDonationsToManualRows, releaseDerivedBalances } from '../../src/utils/csvExporter';
import { archiveCampaign, getCampaignMeta, saveCampaign, shareIdOf } from '../../src/utils/campaignStore';
import { canBeMain, isSurelyFriendly, isSurelyMain, ownJarToProject, projectToOwnJar } from '../../src/utils/jarKind';
import { listOwnJars, ownJarFromRows, ownJarsStale, saveOwnJar, setOwnJarStatement, withStatementHistory } from '../../src/utils/ownJars';

let failures = 0;
const check = (label: string, ok: boolean, extra = '') => {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${ok ? '' : ` ${extra}`}`);
  if (!ok) failures++;
};

const NOW = new Date(2026, 10, 12, 15, 0).getTime();
const row = (id: string, date: string, amount: string) => ({ id, date, time: '', name: '', amount, comment: '', balance: '' });
const typed = manualRowsToRawDonations([row('a', '2026-11-01', '100'), row('b', '2026-11-03', '250')]);
const offline = (async () => new Response('{}', { status: 500 })) as unknown as typeof fetch;
const lookup = (async () => new Response(JSON.stringify({ longId: 'LongIdMadeUp0000000000000001' }))) as unknown as typeof fetch;

(async () => {
  // ── a friendly jar from rows ──
  const jar = ownJarFromRows(typed, { name: ' Моя ', target: 1000 }, NOW);
  check('from rows: name, goal, and the rows’ total', jar.name === 'Моя' && jar.target === 1000 && jar.raised === 350);
  check('from rows: nothing to renew', !ownJarsStale([jar], NOW));
  const more = await setOwnJarStatement(jar, manualRowsToRawDonations([row('a', '2026-11-01', '500')]), NOW);
  check('typed donations set the amount of a jar with no link', more.raised === 500);
  const linked = await setOwnJarStatement({ ...jar, jarId: 'L', raised: 900 }, typed, NOW);
  check('and never that of a jar Monobank is read for', linked.raised === 900);

  // ── editing typed rows ──
  const again = releaseDerivedBalances(rawDonationsToManualRows(typed));
  check('edit: balances that only add the rows up are blank again', again.every((r) => r.balance === ''));
  const earlier = ownJarFromRows(manualRowsToRawDonations([...again, row('c', '2026-10-30', '50')]), { name: 'x' }, NOW);
  check('edit: an earlier day added later counts in full', earlier.raised === 400, String(earlier.raised));
  const bank = rawDonationsToManualRows([{ ...typed[0], balance: '40' }, typed[1]]);
  check('edit: a bank’s own balances stay', releaseDerivedBalances(bank) === bank);

  // ── history ──
  const h = withStatementHistory(jar, NOW).history!;
  check('history: a point per day, adding up', h.map((p) => p.raised).join() === '100,350');
  const readLater: OwnJar = { ...jar, jarId: 'L', raised: 900, history: [{ at: NOW, raised: 350 }, { at: NOW + 1, raised: 900 }] };
  check('history: goes on with what the app recorded', withStatementHistory(readLater, NOW).history!.map((p) => p.raised).join() === '100,350,350,900');
  const partial: OwnJar = { ...jar, jarId: 'L', raised: 900, history: [{ at: NOW, raised: 900 }] };
  check('history: part of the donations draws no false jump', withStatementHistory(partial, NOW) === partial);

  // ── the kind, changed on the way back from the archive ──
  const p = await saveCampaign({ name: 'Насправді дружня', rawData: typed, fileName: 'a.csv', goal: 700, jarShortId: 'MadeUp0001' });
  await archiveCampaign(p.id, NOW);
  const meta = (await getCampaignMeta(p.id))!;
  check('project: keeps its share link', shareIdOf(meta) === 'MadeUp0001');
  const resaved = await saveCampaign({ id: p.id, name: meta.name, rawData: typed, fileName: null });
  check('project: a save without the link keeps it', resaved.jarShortId === 'MadeUp0001');
  check('project: from a file, it may be either', !(await isSurelyMain(meta)));
  const own = (await projectToOwnJar(meta, NOW, { fetch: lookup }))!;
  check('project → friendly: active, with everything it had', !own.archivedAt && own.name === 'Насправді дружня' && own.raised === 350 && own.target === 700 && own.shortId === 'MadeUp0001' && own.jarId !== '');
  check('project → friendly: moved, not copied', (await getCampaignMeta(p.id)) === null && (await listOwnJars()).some((j) => j.id === own.id));
  const back = (await ownJarToProject(own))!;
  check('friendly → project: active, with everything it had', !back.archivedAt && back.name === own.name && back.goal === 700 && back.summary.totalAmount === 350 && shareIdOf(back) === 'MadeUp0001');
  check('friendly → project: moved, not copied', !(await listOwnJars()).some((j) => j.id === own.id));
  const noLink = (await projectToOwnJar(back, NOW, { fetch: offline }))!;
  check('project → friendly, lookup down: no half link', noLink.jarId === '' && noLink.shortId === undefined);

  const bare: OwnJar = { ...jar, id: 'bare', statement: undefined };
  await saveOwnJar(bare);
  check('no donations: can’t be main, and stays', !canBeMain(bare) && (await ownJarToProject(bare)) === null && (await listOwnJars()).some((j) => j.id === 'bare'));
  check('surely friendly: Monobank’s word or a main jar', isSurelyFriendly({ ...jar, monoId: 'm' }) && isSurelyFriendly({ ...jar, main: { shortId: 's' } }) && !isSurelyFriendly(jar));
  const withFriends = await saveCampaign({ name: 'm', rawData: typed, fileName: null, friends: [{ id: 'f', name: 'f', raised: 1 }] });
  check('surely main: it has helpers', await isSurelyMain(withFriends));

  console.log(failures === 0 ? '\nAll jar kind checks passed.' : `\n${failures} check(s) FAILED`);
  process.exitCode = failures === 0 ? 0 : 1;
})();
