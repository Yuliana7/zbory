import type { CollectItem, FriendJar, MonobankJarRef, OwnJar, Raffle, RawDonation, SharedStyle } from '../types';
import { isOwnJar, listOwnJars, restoreOwnJars } from './ownJars';
import { addOwnNames, getOwnNames } from './ownName';
import { normalizeDonations } from './csvParser';
import { generateId } from './id';
import { cleanShare } from './dataAggregator';
import { getBackend } from './db';
import { withTimestamps } from './timestamps';

// Campaign library: named datasets persisted in IndexedDB so volunteers can
// keep every jar they've run and (later) merge files and compare campaigns.
// Meta and row data live in separate object stores — listing the library must
// not deserialize thousands of rows per campaign.

const META_STORE = 'meta';
const DATA_STORE = 'data';

export interface CampaignSummary {
  totalAmount: number;
  donationCount: number;
  firstDate: string; // ISO YYYY-MM-DD
  lastDate: string;
  currentBalance: number;
  /** donations by the month they came in («YYYY-MM» → UAH): the archive's year bars. Missing in metas
   * saved before it existed; listCampaigns fills it in once. */
  byMonth?: Record<string, number>;
  /** totalAmount and byMonth leave refunds out (as the analytics count). Missing in metas saved before:
   * listCampaigns recomputes those once. */
  clean?: true;
}

export interface CampaignMeta {
  id: string;
  name: string;
  fileName: string | null; // null = manual entry
  goal?: number;
  /** where the data came from, if it was imported from Monobank — shown in the list, never the token */
  monobankJar?: MonobankJarRef;
  /** when the statement was last read from Monobank (ms) */
  monobankSyncedAt?: number;
  /** the short id of the jar's share link, when the project was added by it: Monobank gives no history that
   * way, so this is not a `monobankJar` and the project can't be renewed from it */
  jarShortId?: string;
  createdAt: number;
  updatedAt: number;
  summary: CampaignSummary;
  /** closed and moved to the archive (ms): read-only from then on, filed under that year */
  archivedAt?: number;
  /** what the archive lists without opening the project, taken when it was archived */
  archive?: ArchiveSnapshot;
}

export interface ArchiveSnapshot {
  /** helper jars the project had */
  friendsCount: number;
  /** with no goal set: whether the user said, on closing, that it reached its goal (unset = not said) */
  goalReached?: boolean;
}

/** The short id of a project's share link, wherever it came from. */
export const shareIdOf = (p: { monobankJar?: MonobankJarRef; jarShortId?: string }) => p.monobankJar?.shortId ?? p.jarShortId;

interface CampaignData {
  id: string;
  rawData: RawDonation[];
  style?: SharedStyle;
  friends?: FriendJar[];
  raffles?: Raffle[];
  /** what the project buys («Що збираємо») */
  items?: CollectItem[];
  monobankJar?: MonobankJarRef;
}

// ─── Public API ───────────────────────────────────────────────────────────────

/** Derives the list-view summary from raw rows via the same pipeline the app uses. */
export function computeCampaignSummary(rawData: RawDonation[]): CampaignSummary {
  const { donations, withdrawals, currentBalance } = normalizeDonations(rawData);
  let raised = 0;
  let first = Infinity;
  let last = -Infinity;
  const byMonth: Record<string, number> = {};
  for (const d of donations) {
    raised += d.amount;
    const month = `${d.timestamp.getFullYear()}-${String(d.timestamp.getMonth() + 1).padStart(2, '0')}`;
    byMonth[month] = (byMonth[month] ?? 0) + d.amount;
    const t = d.timestamp.getTime();
    if (t < first) first = t;
    if (t > last) last = t;
  }
  const isoDate = (ms: number) => {
    const d = new Date(ms);
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  };
  // refunds out, as the analytics count: the months shrink in proportion to their donations
  const share = donations.length ? cleanShare(raised, withdrawals.reduce((s, w) => s + w.amount, 0), currentBalance) : 1;
  for (const m of Object.keys(byMonth)) byMonth[m] *= share;
  return {
    totalAmount: raised * share,
    donationCount: donations.length,
    firstDate: donations.length ? isoDate(first) : '',
    lastDate: donations.length ? isoDate(last) : '',
    currentBalance,
    byMonth,
    clean: true,
  };
}

export interface SaveCampaignInput {
  id?: string; // existing id = update in place (keeps createdAt)
  name: string;
  rawData: RawDonation[];
  fileName: string | null;
  goal?: number;
  /** Omit to keep whatever style was previously saved for this campaign */
  style?: SharedStyle;
  /** Omit to keep the saved helpers; an empty array clears them */
  friends?: FriendJar[];
  /** Omit to keep the saved raffles; an empty array clears them */
  raffles?: Raffle[];
  /** Omit to keep the saved items; an empty array clears them */
  items?: CollectItem[];
  /** Omit to keep the saved Monobank jar link */
  monobankJar?: MonobankJarRef;
  /** Omit to keep the saved time of the last Monobank read */
  monobankSyncedAt?: number;
  /** Omit to keep the saved share link */
  jarShortId?: string;
}

export async function saveCampaign(input: SaveCampaignInput): Promise<CampaignMeta> {
  const kv = getBackend();
  const now = Date.now();
  const existingMeta = input.id ? ((await kv.get(META_STORE, input.id)) as CampaignMeta | undefined) : undefined;
  const existingData = input.id ? ((await kv.get(DATA_STORE, input.id)) as CampaignData | undefined) : undefined;

  const meta: CampaignMeta = {
    id: existingMeta?.id ?? input.id ?? generateId(),
    name: input.name.trim(),
    fileName: input.fileName,
    goal: input.goal,
    monobankJar: input.monobankJar ?? existingData?.monobankJar,
    monobankSyncedAt: input.monobankSyncedAt ?? existingMeta?.monobankSyncedAt,
    ...(input.jarShortId ?? existingMeta?.jarShortId ? { jarShortId: input.jarShortId ?? existingMeta?.jarShortId } : null),
    createdAt: existingMeta?.createdAt ?? now,
    updatedAt: now,
    summary: computeCampaignSummary(input.rawData),
    // a save (the cards' style, say) never takes a project out of the archive
    ...(existingMeta?.archivedAt ? { archivedAt: existingMeta.archivedAt, archive: existingMeta.archive } : null),
  };

  await kv.put(DATA_STORE, {
    id: meta.id,
    rawData: withTimestamps(input.rawData), // projects saved before rows had a Unix time get it now
    style: input.style ?? existingData?.style,
    friends: input.friends ?? existingData?.friends,
    raffles: input.raffles ?? existingData?.raffles,
    items: input.items ?? existingData?.items,
    monobankJar: input.monobankJar ?? existingData?.monobankJar,
  } satisfies CampaignData);
  await kv.put(META_STORE, meta);
  return meta;
}

/** All campaigns, most recently updated first. */
export async function listCampaigns(): Promise<CampaignMeta[]> {
  const kv = getBackend();
  const all = (await kv.getAll(META_STORE)) as CampaignMeta[];
  // projects saved before the summary had its months, or left refunds out, get it once from their rows.
  // Not a change the user made: updatedAt (what a backup compares) stays.
  for (const [i, meta] of all.entries()) {
    if (meta.summary.clean) continue;
    const data = (await kv.get(DATA_STORE, meta.id)) as CampaignData | undefined;
    if (!data) continue;
    all[i] = { ...meta, summary: computeCampaignSummary(data.rawData) };
    await kv.put(META_STORE, all[i]);
  }
  return all.sort((a, b) => b.updatedAt - a.updatedAt);
}

export async function getCampaignMeta(id: string): Promise<CampaignMeta | null> {
  return ((await getBackend().get(META_STORE, id)) as CampaignMeta | undefined) ?? null;
}

export async function loadCampaignData(id: string): Promise<{ rawData: RawDonation[]; style: SharedStyle | null; friends: FriendJar[]; raffles: Raffle[]; items: CollectItem[]; monobankJar: MonobankJarRef | null } | null> {
  const data = (await getBackend().get(DATA_STORE, id)) as CampaignData | undefined;
  if (!data) return null;
  return { rawData: data.rawData, style: data.style ?? null, friends: data.friends ?? [], raffles: data.raffles ?? [], items: data.items ?? [], monobankJar: data.monobankJar ?? null };
}

/** Closes a project: it moves to the archive under this year, with a few numbers the archive lists
 * without opening it. Its data stays exactly as it is. */
/** Files a project in the archive under `archivedAt` — the day it closed (its last donation, as a rule),
 * which can be long before today. The change itself is stamped `now`, so a backup sees it as the newest. */
export async function archiveCampaign(id: string, archivedAt: number = Date.now(), opts: { goalReached?: boolean } = {}, now: number = Date.now()): Promise<CampaignMeta | null> {
  const kv = getBackend();
  const meta = (await kv.get(META_STORE, id)) as CampaignMeta | undefined;
  const data = (await kv.get(DATA_STORE, id)) as CampaignData | undefined;
  if (!meta || !data) return null;
  const archive: ArchiveSnapshot = { friendsCount: data.friends?.length ?? 0, ...(opts.goalReached !== undefined ? { goalReached: opts.goalReached } : null) };
  const archived: CampaignMeta = { ...meta, archivedAt, archive, updatedAt: Math.max(now, archivedAt) };
  await kv.put(META_STORE, archived);
  return archived;
}

/** A closed project with no goal: the user's word on whether it reached its goal (undefined takes it back). */
export async function setArchivedGoalReached(id: string, goalReached: boolean | undefined, now: number = Date.now()): Promise<CampaignMeta | null> {
  const kv = getBackend();
  const meta = (await kv.get(META_STORE, id)) as CampaignMeta | undefined;
  if (!meta?.archive) return null;
  const { goalReached: _was, ...rest } = meta.archive;
  const next: CampaignMeta = { ...meta, archive: goalReached === undefined ? rest : { ...rest, goalReached }, updatedAt: now };
  await kv.put(META_STORE, next);
  return next;
}

/** A new name for a saved project (a closed one too: its name isn't part of the record it keeps). */
export async function renameCampaign(id: string, name: string, now: number = Date.now()): Promise<CampaignMeta | null> {
  const kv = getBackend();
  const meta = (await kv.get(META_STORE, id)) as CampaignMeta | undefined;
  const clean = name.trim();
  if (!meta || !clean) return null;
  const next: CampaignMeta = { ...meta, name: clean, updatedAt: now };
  await kv.put(META_STORE, next);
  return next;
}

/** «Повернути в активні»: the project is active again, as it was. */
export async function unarchiveCampaign(id: string, now: number = Date.now()): Promise<CampaignMeta | null> {
  const kv = getBackend();
  const meta = (await kv.get(META_STORE, id)) as CampaignMeta | undefined;
  if (!meta) return null;
  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  const { archivedAt, archive, ...rest } = meta;
  const active: CampaignMeta = { ...rest, updatedAt: now };
  await kv.put(META_STORE, active);
  return active;
}

export async function deleteCampaign(id: string): Promise<void> {
  const kv = getBackend();
  await kv.remove(DATA_STORE, id);
  await kv.remove(META_STORE, id);
}

// ─── Backup ───────────────────────────────────────────────────────────────────

const BACKUP_FORMAT = 'zbory-backup';
const BACKUP_VERSION = 1;

/** Every project with everything saved for it. The Monobank token is not part of a project, so it never gets in here. */
export interface ProjectBackup {
  format: typeof BACKUP_FORMAT;
  version: number;
  exportedAt: number;
  projects: Array<{ meta: CampaignMeta; data: CampaignData }>;
  /** «Мої дружні банки»; missing in backups made before they existed */
  ownJars?: OwnJar[];
  /** «Моє ім'я у виписках»: only in the full backup, never in one project's copy (that may go to someone else) */
  ownNames?: string[];
}

export async function buildBackup(now: number = Date.now()): Promise<ProjectBackup> {
  const kv = getBackend();
  const metas = await listCampaigns();
  const projects: ProjectBackup['projects'] = [];
  for (const meta of metas) {
    const data = (await kv.get(DATA_STORE, meta.id)) as CampaignData | undefined;
    if (data) projects.push({ meta, data });
  }
  const ownJars = await listOwnJars();
  const ownNames = getOwnNames();
  return {
    format: BACKUP_FORMAT,
    version: BACKUP_VERSION,
    exportedAt: now,
    projects,
    ...(ownJars.length ? { ownJars } : null),
    ...(ownNames.length ? { ownNames } : null),
  };
}

/** One project as a backup file of its own: the archive's «Повна копія збору». «Відновити з копії»
 * reads it like any other backup. */
export async function buildProjectBackup(id: string, now: number = Date.now()): Promise<ProjectBackup | null> {
  const kv = getBackend();
  const meta = (await kv.get(META_STORE, id)) as CampaignMeta | undefined;
  const data = (await kv.get(DATA_STORE, id)) as CampaignData | undefined;
  if (!meta || !data) return null;
  return { format: BACKUP_FORMAT, version: BACKUP_VERSION, exportedAt: now, projects: [{ meta, data }] };
}

const isRow = (r: unknown) => {
  const row = r as RawDonation | null;
  return typeof row?.date === 'string' && typeof row.amount === 'string';
};

/** Reads a backup file's text; null if it is not a backup this version of the app can use. */
export function parseBackup(text: string): ProjectBackup | null {
  let body: Partial<ProjectBackup> | null;
  try {
    body = JSON.parse(text);
  } catch {
    return null;
  }
  if (body?.format !== BACKUP_FORMAT || body.version !== BACKUP_VERSION || !Array.isArray(body.projects)) return null;
  const valid = body.projects.every(
    (p) => typeof p?.meta?.id === 'string' && typeof p.meta.name === 'string' && typeof p.meta.updatedAt === 'number' && Array.isArray(p.data?.rawData) && p.data.rawData.every(isRow),
  );
  if (!valid || (body.ownJars !== undefined && !(Array.isArray(body.ownJars) && body.ownJars.every(isOwnJar)))) return null;
  if (body.ownNames !== undefined && !(Array.isArray(body.ownNames) && body.ownNames.every((n) => typeof n === 'string'))) return null;
  return body as ProjectBackup;
}

export interface RestoreResult {
  added: number;
  updated: number;
  /** already here, in the same or a newer state */
  kept: number;
  /** friendly jars brought in (added or updated) */
  ownJars: number;
  /** the backup brought a spelling of the user's own name this device didn't have */
  ownNames: boolean;
}

/** Brings a backup in without losing anything newer: a project the device doesn't have is added, and one
 * it has is replaced only if the backup's copy was saved later. */
export async function restoreBackup(backup: ProjectBackup): Promise<RestoreResult> {
  const kv = getBackend();
  const result: RestoreResult = { added: 0, updated: 0, kept: 0, ownJars: 0, ownNames: false };
  for (const { meta, data } of backup.projects) {
    const existing = (await kv.get(META_STORE, meta.id)) as CampaignMeta | undefined;
    if (existing && existing.updatedAt >= meta.updatedAt) {
      result.kept += 1;
      continue;
    }
    await kv.put(DATA_STORE, { ...data, id: meta.id });
    // the list's numbers are worked out from the rows, not taken from the file
    await kv.put(META_STORE, { ...meta, summary: computeCampaignSummary(data.rawData) });
    result[existing ? 'updated' : 'added'] += 1;
  }
  if (backup.ownJars?.length) {
    const jars = await restoreOwnJars(backup.ownJars);
    result.ownJars = jars.added + jars.updated;
  }
  // after the projects: a new name re-reads who is a donor in what was just restored
  if (backup.ownNames?.length) result.ownNames = addOwnNames(backup.ownNames);
  return result;
}
