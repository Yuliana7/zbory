// Main jar or friendly jar: they live in different stores (projects and own jars), so a jar filed as the
// wrong one is rebuilt as the other.

import type { OwnJar } from '../types';
import { deleteCampaign, loadCampaignData, saveCampaign, type CampaignMeta } from './campaignStore';
import { normalizeDonations } from './csvParser';
import { lookupJar, type FetchJarOptions } from './monobankJar';
import { ownJarDonationCount, ownJarFromRows, removeOwnJar, saveOwnJar } from './ownJars';

export type JarKind = 'main' | 'friendly';

/** A project that can only be a main jar: Monobank gave its statement, or it has what only main jars have. */
export async function isSurelyMain(meta: CampaignMeta): Promise<boolean> {
  if (meta.monobankJar) return true;
  const data = await loadCampaignData(meta.id);
  return !data || data.friends.length > 0 || data.raffles.length > 0 || data.items.length > 0;
}

/** An own jar that can only be friendly: Monobank says so, or it has a main fundraiser set. */
export const isSurelyFriendly = (jar: OwnJar) => !!(jar.monoId || jar.main || jar.mainItems?.length);

/** A main jar needs donations: everything about a project is worked out from them. */
export const canBeMain = (jar: OwnJar) => ownJarDonationCount(jar) > 0;

/** A closed project back among the active jars as one of the user's friendly jars. The new record is saved
 * before the old one goes. */
export async function projectToOwnJar(meta: CampaignMeta, now: number = Date.now(), opts: FetchJarOptions = {}): Promise<OwnJar | null> {
  const data = await loadCampaignData(meta.id);
  if (!data || normalizeDonations(data.rawData).donations.length === 0) return null;
  // added by its link: with the long id it can be renewed again. Without it the link is left out, and the
  // jar offers «Додати посилання».
  const longId = meta.jarShortId ? await lookupJar(meta.jarShortId, opts).then((f) => f.longId, () => null) : null;
  const jar: OwnJar = {
    ...ownJarFromRows(data.rawData, { name: meta.name, target: meta.goal }, now),
    addedAt: meta.createdAt,
    ...(longId ? { jarId: longId, shortId: meta.jarShortId } : null),
  };
  await saveOwnJar(jar);
  await deleteCampaign(meta.id);
  return jar;
}

/** The other way round: a friendly jar back as a main one, on its own donations. */
export async function ownJarToProject(jar: OwnJar): Promise<CampaignMeta | null> {
  if (!canBeMain(jar)) return null;
  const meta = await saveCampaign({ name: jar.name || '—', rawData: jar.statement!, fileName: null, goal: jar.target, jarShortId: jar.shortId });
  await removeOwnJar(jar.id);
  return meta;
}
