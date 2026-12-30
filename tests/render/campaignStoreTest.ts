import {
  saveCampaign,
  listCampaigns,
  getCampaignMeta,
  loadCampaignData,
  deleteCampaign,
  computeCampaignSummary,
  buildBackup,
  buildProjectBackup,
  parseBackup,
  restoreBackup,
} from '../../src/utils/campaignStore';
import { DEFAULT_SHARED_STYLE } from '../../src/utils/exportStack';
import { getOwnNames, isOwnName, setOwnNames } from '../../src/utils/ownName';
import type { RawDonation } from '../../src/types';

const assertEq = (label: string, actual: unknown, expected: unknown) => {
  const ok = actual === expected;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}: got ${actual}${ok ? '' : `, expected ${expected}`}`);
  if (!ok) process.exitCode = 1;
};

// Newest-first, like a Monobank CSV; includes a withdrawal that must not count as a donation
const raw: RawDonation[] = [
  { date: '05.07.2026 15:00', category: 'Часткове зняття', amount: '200.00', currency: 'UAH', additionalInfo: 'На білу картку', comment: '', balance: '444.11', balanceCurrency: 'UAH' },
  { date: '03.07.2026 12:26', category: 'За посиланням', amount: '333.00', currency: 'UAH', additionalInfo: 'Від: Наталія Булейко', comment: 'Поповнення рахунку банки', balance: '644.11', balanceCurrency: 'UAH' },
  { date: '02.07.2026 10:52', category: 'За посиланням', amount: '200.00', currency: 'UAH', additionalInfo: 'Від: Любомира-Анна Климкович', comment: '', balance: '311.11', balanceCurrency: 'UAH' },
  { date: '01.07.2026 09:53', category: 'За посиланням', amount: '111.11', currency: 'UAH', additionalInfo: 'Від: Марта-Марія Плечій', comment: '❤️', balance: '111.11', balanceCurrency: 'UAH' },
];

(async () => {
  // ── summary math ──
  const summary = computeCampaignSummary(raw);
  assertEq('summary: total (donations only)', summary.totalAmount.toFixed(2), '644.11');
  assertEq('summary: count excludes withdrawal', summary.donationCount, 3);
  assertEq('summary: first date', summary.firstDate, '2026-07-01');
  assertEq('summary: last date', summary.lastDate, '2026-07-03');
  assertEq('summary: current balance from newest row', summary.currentBalance, 444.11);

  // ── create ──
  const created = await saveCampaign({ name: '  На дрони  ', rawData: raw, fileName: 'jar.csv', goal: 10000 });
  assertEq('create: name trimmed', created.name, 'На дрони');
  assertEq('create: createdAt = updatedAt', created.createdAt, created.updatedAt);

  await new Promise((r) => setTimeout(r, 5)); // distinct updatedAt so list order is deterministic
  const second = await saveCampaign({ name: 'Другий збір', rawData: raw.slice(1), fileName: null });
  assertEq('create: second campaign has its own id', second.id !== created.id, true);

  // ── list: most recently updated first ──
  let list = await listCampaigns();
  assertEq('list: two campaigns', list.length, 2);
  assertEq('list: newest first', list[0].id, second.id);

  // ── load: full rows round-trip ──
  const data = await loadCampaignData(created.id);
  assertEq('load: row count', data?.rawData.length, 4);
  assertEq('load: rows intact', data?.rawData[3].additionalInfo, 'Від: Марта-Марія Плечій');
  assertEq('load: style null by default', data?.style, null);
  assertEq('load: unknown id → null', await loadCampaignData('nope'), null);

  // ── style: saved alongside the campaign, preserved on an update that doesn't pass one ──
  const style = { ...DEFAULT_SHARED_STYLE, bgImage: 'data:image/png;base64,abc', bgRotate: 45 };
  await saveCampaign({ id: created.id, name: 'На дрони', rawData: raw, fileName: 'jar.csv', style });
  const withStyle = await loadCampaignData(created.id);
  assertEq('style: round-trips', withStyle?.style?.bgRotate, 45);
  assertEq('style: bgImage round-trips', withStyle?.style?.bgImage, style.bgImage);

  await saveCampaign({ id: created.id, name: 'На дрони (перейменовано)', rawData: raw, fileName: 'jar.csv' });
  const afterRename = await loadCampaignData(created.id);
  assertEq('style: survives an update that omits it', afterRename?.style?.bgRotate, 45);

  // ── friends: helper jars saved with the campaign; omitted = keep, [] = clear ──
  assertEq('friends: empty by default', (await loadCampaignData(created.id))?.friends.length, 0);
  const friends = [{ id: 'f1', name: 'Оля', raised: 1500 }, { id: 'f2', name: 'Тарас', raised: 300 }];
  await saveCampaign({ id: created.id, name: 'На дрони', rawData: raw, fileName: 'jar.csv', friends });
  const withFriends = await loadCampaignData(created.id);
  assertEq('friends: round-trip count', withFriends?.friends.length, 2);
  assertEq('friends: round-trip amount', withFriends?.friends[0].raised, 1500);
  assertEq('friends: style untouched by a friends save', withFriends?.style?.bgRotate, 45);
  await saveCampaign({ id: created.id, name: 'Нова назва', rawData: raw, fileName: 'jar.csv' });
  assertEq('friends: survive an update that omits them', (await loadCampaignData(created.id))?.friends.length, 2);
  await saveCampaign({ id: created.id, name: 'Нова назва', rawData: raw, fileName: 'jar.csv', friends: [] });
  assertEq('friends: empty array clears them', (await loadCampaignData(created.id))?.friends.length, 0);

  // ── monobank jar link: saved with the campaign (id + title only), kept when omitted ──
  assertEq('monobankJar: null by default', (await loadCampaignData(created.id))?.monobankJar, null);
  await saveCampaign({ id: created.id, name: 'Нова назва', rawData: raw, fileName: 'jar.csv', monobankJar: { id: 'jar-1', title: 'Тестова банка' } });
  const withJar = await loadCampaignData(created.id);
  assertEq('monobankJar: round-trips id', withJar?.monobankJar?.id, 'jar-1');
  assertEq('monobankJar: round-trips title', withJar?.monobankJar?.title, 'Тестова банка');
  assertEq('monobankJar: nothing else (no token) is stored', Object.keys(withJar?.monobankJar ?? {}).sort().join(), 'id,title');
  await saveCampaign({ id: created.id, name: 'Нова назва', rawData: raw, fileName: 'jar.csv' });
  assertEq('monobankJar: survives an update that omits it', (await loadCampaignData(created.id))?.monobankJar?.id, 'jar-1');

  // ── update in place: keeps identity and createdAt, refreshes the rest ──
  await new Promise((r) => setTimeout(r, 5));
  const updated = await saveCampaign({ id: created.id, name: 'На дрони (оновлено)', rawData: raw.slice(0, 2), fileName: 'jar-v2.csv', goal: 20000 });
  assertEq('update: same id', updated.id, created.id);
  assertEq('update: createdAt preserved', updated.createdAt, created.createdAt);
  assertEq('update: updatedAt moved', updated.updatedAt > created.updatedAt, true);
  assertEq('update: summary recomputed', updated.summary.donationCount, 1);
  assertEq('update: goal replaced', (await getCampaignMeta(created.id))?.goal, 20000);
  list = await listCampaigns();
  assertEq('update: no duplicate in list', list.length, 2);
  assertEq('update: bumped to top of list', list[0].id, created.id);

  // ── delete removes meta and data ──
  await deleteCampaign(created.id);
  assertEq('delete: gone from list', (await listCampaigns()).length, 1);
  assertEq('delete: meta gone', await getCampaignMeta(created.id), null);
  assertEq('delete: data gone', await loadCampaignData(created.id), null);

  // ── raffles ──
  const raffleProject = await saveCampaign({ name: 'Розіграш', rawData: raw, fileName: null, raffles: [{ id: 'r', kind: 'donors', prize: 'iPhone', min: 200 }] });
  await saveCampaign({ id: raffleProject.id, name: 'Розіграш', rawData: raw, fileName: null });
  assertEq('raffles: a save without them keeps them', (await loadCampaignData(raffleProject.id))?.raffles[0]?.prize, 'iPhone');
  await saveCampaign({ id: raffleProject.id, name: 'Розіграш', rawData: raw, fileName: null, raffles: [] });
  assertEq('raffles: an empty list clears them', (await loadCampaignData(raffleProject.id))?.raffles.length, 0);
  await saveCampaign({ id: raffleProject.id, name: 'Розіграш', rawData: raw, fileName: null, raffles: [{ id: 'r', kind: 'jars', prize: 'Книга' }] });
  assertEq('raffles: in the backup', (await buildBackup()).projects.find((p) => p.meta.id === raffleProject.id)?.data.raffles?.[0]?.prize, 'Книга');
  await deleteCampaign(raffleProject.id);

  // ── backup ──
  const friend = { id: 'f', name: 'Оля', raised: 100, history: [{ at: 1, raised: 50 }, { at: 2, raised: 100 }] };
  const kept = await saveCampaign({ name: 'З друзями', rawData: raw, fileName: null, goal: 500, friends: [friend], monobankJar: { id: 'j', title: 'Банка' }, monobankSyncedAt: 123 });
  const backup = await buildBackup(999);
  const text = JSON.stringify(backup);
  assertEq('backup: every project', backup.projects.length, 2);
  assertEq('backup: reads back from text', parseBackup(text)?.projects.length, 2);
  assertEq('backup: not JSON', parseBackup('hello'), null);
  assertEq('backup: another JSON file', parseBackup('{"a":1}'), null);
  assertEq('backup: a future version', parseBackup(JSON.stringify({ ...backup, version: 2 })), null);
  assertEq('backup: broken rows', parseBackup(JSON.stringify({ ...backup, projects: [{ meta: backup.projects[0].meta, data: { rawData: [{ x: 1 }] } }] })), null);

  // lost everything: it all comes back, history included
  for (const c of await listCampaigns()) await deleteCampaign(c.id);
  let restored = await restoreBackup(parseBackup(text)!);
  assertEq('restore: all added', `${restored.added}/${restored.updated}/${restored.kept}`, '2/0/0');
  const back = await loadCampaignData(kept.id);
  const backMeta = await getCampaignMeta(kept.id);
  assertEq('restore: rows', back?.rawData.length, raw.length);
  assertEq('restore: helper history', back?.friends[0].history?.length, 2);
  assertEq('restore: jar and last renewal', `${back?.monobankJar?.id} ${backMeta?.monobankSyncedAt}`, 'j 123');
  assertEq('restore: keeps its saved time', backMeta?.updatedAt, kept.updatedAt);

  // same file again: nothing changes; a newer local project is never overwritten
  restored = await restoreBackup(parseBackup(text)!);
  assertEq('restore: again changes nothing', `${restored.added}/${restored.updated}/${restored.kept}`, '0/0/2');
  await new Promise((r) => setTimeout(r, 5));
  await saveCampaign({ id: kept.id, name: 'Новіша назва', rawData: raw, fileName: null });
  restored = await restoreBackup(parseBackup(text)!);
  assertEq('restore: a newer local copy stays', (await getCampaignMeta(kept.id))?.name, 'Новіша назва');
  const newer = parseBackup(text)!;
  const entry = newer.projects.find((p) => p.meta.id === kept.id)!;
  entry.meta.updatedAt = Date.now() + 1000;
  restored = await restoreBackup(newer);
  assertEq('restore: a newer backup replaces', `${restored.updated} ${(await getCampaignMeta(kept.id))?.name}`, '1 З друзями');

  // «Моє ім'я у виписках» travels in the full backup only, and a restore adds to the names here
  assertEq('names: none set, none in the backup', (await buildBackup()).ownNames, undefined);
  setOwnNames(['Олена Ковальчук', 'Олена К.']);
  const named = JSON.stringify(await buildBackup());
  assertEq('names: in the backup', parseBackup(named)?.ownNames?.join('|'), 'Олена Ковальчук|Олена К.');
  assertEq('names: not in one project\'s copy', (await buildProjectBackup(kept.id))?.ownNames, undefined);
  assertEq('names: not a list of text', parseBackup(JSON.stringify({ ...JSON.parse(named), ownNames: [1] })), null);
  setOwnNames([]);
  restored = await restoreBackup(parseBackup(named)!);
  assertEq('names: restored on a cleared device', `${restored.ownNames} ${isOwnName('ковальчук олена')}`, 'true true');
  setOwnNames(['Kovalchuk Olena']);
  restored = await restoreBackup(parseBackup(named)!);
  assertEq('names: joined, nothing dropped', getOwnNames().join('|'), 'Kovalchuk Olena|Олена Ковальчук|Олена К.');
  restored = await restoreBackup(parseBackup(named)!);
  assertEq('names: again adds nothing', `${restored.ownNames} ${getOwnNames().length}`, 'false 3');
  setOwnNames([]);
})();
