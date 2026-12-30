/**
 * The user's own name, as it shows up in their jars' statements («Від: <name>») when they top up a jar from
 * something other than their Monobank card. Such a donation is the owner's own, like «З чорної картки»: it is
 * in the amount, but the owner is never a donor (see SELF_DONATION in csvParser).
 *
 * Kept on this device with the other preferences, and in the full backup (campaignStore). `null` = never set, so Monobank's client-info may fill it
 * in; an empty list = the user cleared it, and it stays cleared.
 */

const KEY = 'zbory.ownNames';

const storage = (): Storage | null => {
  try {
    return typeof localStorage === 'undefined' ? null : localStorage;
  } catch {
    return null;
  }
};

const read = (): string[] | null => {
  try {
    const raw = storage()?.getItem(KEY);
    if (raw == null) return null;
    const list: unknown = JSON.parse(raw);
    return Array.isArray(list) ? list.filter((n): n is string => typeof n === 'string') : null;
  } catch {
    return null;
  }
};

let names: string[] | null = read();
// bumped on every change, for whatever was worked out with the old names
let version = 0;
const listeners = new Set<() => void>();
export const ownNamesVersion = () => version;
export function onOwnNamesChange(listener: () => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
let keys = new Set((names ?? []).map(ownNameKey).filter(Boolean));

/** The same person whatever the order of the words (Monobank may give the surname first), case or apostrophe. */
export function ownNameKey(name: string): string {
  return name
    .toLowerCase()
    .replace(/[ʼ’`']/g, "'")
    .replace(/[^\p{L}\p{N}' ]+/gu, ' ')
    .split(/\s+/)
    .filter(Boolean)
    .sort()
    .join(' ');
}

export const getOwnNames = (): string[] => names ?? [];

/** Whether the user has said what their name is (or cleared it): Monobank no longer fills it in. */
export const ownNamesSet = (): boolean => names !== null;

export function setOwnNames(next: string[]): void {
  names = [...new Set(next.map((n) => n.trim().replace(/\s+/g, ' ')).filter(Boolean))];
  keys = new Set(names.map(ownNameKey).filter(Boolean));
  version += 1;
  listeners.forEach((l) => l());
  try {
    storage()?.setItem(KEY, JSON.stringify(names));
  } catch {
    // private mode: it holds for this session
  }
}

/** Names from a backup join the ones here (a restore never drops a spelling); true if any was new. */
export function addOwnNames(more: string[]): boolean {
  const have = new Set(getOwnNames().map(ownNameKey));
  const fresh = more.filter((n) => typeof n === 'string' && n.trim() && !have.has(ownNameKey(n)));
  if (fresh.length === 0) return false;
  setOwnNames([...getOwnNames(), ...fresh]);
  return true;
}

/** The name Monobank gives for the token's owner: taken only while the user hasn't set one themselves. */
export function rememberOwnName(name: unknown): void {
  if (names === null && typeof name === 'string' && name.trim()) setOwnNames([name]);
}

export const isOwnName = (name: string): boolean => keys.size > 0 && keys.has(ownNameKey(name));
