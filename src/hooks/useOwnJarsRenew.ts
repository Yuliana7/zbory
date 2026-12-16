import { useCallback, useEffect, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { OwnJar } from '../types';
import { isReadFromMonobank, ownJarsStale, renewOwnJarsOfficial, saveOwnJar, withRead } from '../utils/ownJars';
import type { JarErrorKind } from '../utils/monobankJar';
import { MonobankError, fetchJars, type MonoJar } from '../utils/monobankApi';
import { forgetToken, loadToken, saveToken } from '../utils/monobankToken';

/** what the last «Оновити» couldn't do the official way */
interface RenewNote {
  fellBack: string | null;
  unread: string[];
  closed: string[];
}

/**
 * «Оновити» for the user's friendly jars, all of them in the list or the one open on its page: jars tied to
 * their Monobank from one client-info call (with the saved token, or one given just now), the rest — and
 * those, if that call can't be made — through their public links. `onRead` gets the jars that were read.
 * `auto` brings jars nobody has read for a while up to date by itself, once; such a quiet run keeps the
 * notes about the fallback to itself.
 */
export function useOwnJarsRenew(jars: OwnJar[], onRead: (jars: OwnJar[]) => void, { auto = false } = {}) {
  const { t } = useTranslation('upload');
  const [renewing, setRenewing] = useState(false);
  const [error, setError] = useState<JarErrorKind | null>(null);
  const [note, setNote] = useState<RenewNote | null>(null);
  const [wait, setWait] = useState(0);
  const [askToken, setAskToken] = useState(false);
  const jarsRef = useRef(jars);
  jarsRef.current = jars;
  const ctl = useRef<AbortController | null>(null);

  const renew = useCallback(async (opts: { token?: string; quiet?: boolean } = {}) => {
    const list = jarsRef.current;
    if (list.length === 0) return;
    ctl.current?.abort();
    const controller = new AbortController();
    ctl.current = controller;
    setRenewing(true);
    setError(null);
    setNote(null);
    try {
      const tied = list.some((j) => j.monoId && !j.closed);
      const token = opts.token ?? loadToken();
      let mono: MonoJar[] | null = null;
      let why: string | null = null;
      if (tied && token) {
        try {
          mono = await fetchJars(token, { signal: controller.signal, onWait: setWait });
        } catch (err) {
          if (controller.signal.aborted) return;
          const kind = err instanceof MonobankError ? err.kind : 'unexpected';
          if (kind === 'invalid-token') forgetToken();
          why = t(`monobank.errors.${kind}`);
        } finally {
          setWait(0);
        }
      } else if (tied) why = t('ownJars.noToken');
      const res = await renewOwnJarsOfficial(list, mono, { signal: controller.signal });
      if (controller.signal.aborted) return;
      // only jars still here (one removed while the reads ran stays removed), over what the user changed meanwhile
      const before = new Map(list.map((j) => [j.id, j]));
      const read = jarsRef.current.flatMap((current) => {
        const got = res.jars.find((j) => j.id === current.id);
        return got && got !== before.get(current.id) ? [withRead(current, got)] : [];
      });
      await Promise.all(read.map(saveOwnJar));
      if (read.length > 0) onRead(read);
      if (res.failed > 0) setError(res.firstError ?? 'unexpected');
      if (!opts.quiet || res.closedNow.length > 0) {
        setNote({
          fellBack: res.fellBack ? why : null,
          unread: res.unread.map((j) => j.name || '—'),
          closed: res.closedNow.map((j) => j.name || '—'),
        });
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) setError('unexpected');
    } finally {
      if (ctl.current === controller) {
        ctl.current = null;
        setRenewing(false);
      }
    }
  }, [onRead, t]);

  const autoRenewed = useRef(false);
  useEffect(() => {
    if (!auto || autoRenewed.current || jars.length === 0) return;
    // in a timer, so StrictMode's trial unmount cancels it instead of aborting the only automatic read
    const timer = setTimeout(() => {
      autoRenewed.current = true;
      if (ownJarsStale(jars, Date.now())) void renew({ quiet: true });
    }, 0);
    return () => clearTimeout(timer);
  }, [auto, jars, renew]);
  useEffect(() => () => ctl.current?.abort(), []);

  return {
    /** Monobank can be asked about at least one of them */
    available: jars.some((j) => isReadFromMonobank(j) && !j.closed),
    renewing,
    wait,
    error,
    note,
    renew: () => void renew(),
    stop: () => ctl.current?.abort(),
    askToken,
    openTokenSheet: () => setAskToken(true),
    closeTokenSheet: () => setAskToken(false),
    submitToken: (token: string, remember: boolean) => {
      if (remember) saveToken(token);
      setAskToken(false);
      void renew({ token: token.trim() });
    },
  };
}

export type OwnJarsRenew = ReturnType<typeof useOwnJarsRenew>;
