import { useCallback, useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { OwnJar } from '../../types';
import { useAppContext } from '../../context/AppContext';
import { useOwnJarsRenew } from '../../hooks/useOwnJarsRenew';
import { fmtUah, pageOf } from '../../utils/friendJars';
import { formatWhen } from '../../utils/friendsRefresh';
import { ownJarDonationCount, removeOwnJar, sortOwnJars } from '../../utils/ownJars';
import { ARCHIVE_PAGE_SIZE, matchesName } from '../../utils/archive';
import { Pager, SearchBox } from '../ListControls';
import { SectionHeading } from '../SectionHeading';
import { JarRow } from '../upload/JarRow';
import { OwnJarActionsSheet } from './OwnJarActionsSheet';
import { OwnJarEditors, type OwnJarEditor } from './OwnJarEditors';
import { OwnJarsRenewStatus } from './OwnJarsRenewStatus';
import { RefreshIcon, SpinnerIcon } from '../../icons';

interface OwnJarsTabProps {
  jars: OwnJar[];
  onJarsChange: (jars: OwnJar[]) => void;
  /** picking jars to compare, together with the main ones: the page keeps what's picked */
  selectable: boolean;
  selected: Set<string>;
  onToggle: (id: string) => void;
}

/** «Мої дружні банки»: the user's own friendly jars, which Monobank leaves out of their statement, under
 * their heading with «Оновити» for all of them. Each has the main jars' controls. Only active jars are
 * here: «В архів» files one under the year it was closed. */
export function OwnJarsTab({ jars, onJarsChange, selectable, selected, onToggle }: OwnJarsTabProps) {
  const { t } = useTranslation('upload');
  const { t: tCampaigns } = useTranslation('campaigns');
  const { t: tCommon } = useTranslation();
  const { dispatch } = useAppContext();
  const [menuFor, setMenuFor] = useState<string | null>(null);
  const [editing, setEditing] = useState<{ id: string; editor: OwnJarEditor } | null>(null);
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const jarsRef = useRef(jars);
  jarsRef.current = jars;

  const replace = useCallback(
    (changed: OwnJar[]) => onJarsChange(jarsRef.current.map((j) => changed.find((c) => c.id === j.id) ?? j)),
    [onJarsChange],
  );
  const onRead = useCallback((read: OwnJar[]) => onJarsChange(sortOwnJars(jarsRef.current.map((j) => read.find((r) => r.id === j.id) ?? j))), [onJarsChange]);
  const renew = useOwnJarsRenew(jars, onRead, { auto: true });

  const drop = (id: string) => onJarsChange(jarsRef.current.filter((j) => j.id !== id));
  const remove = async (jar: OwnJar) => {
    if (!window.confirm(t('ownJars.removeConfirm', { name: jar.name || '—' }))) return;
    await removeOwnJar(jar.id);
    setMenuFor(null);
    drop(jar.id);
  };

  const found = jars.filter((j) => matchesName(j.name, query));
  const shown = pageOf(found, page, ARCHIVE_PAGE_SIZE);
  const asOf = jars.filter((j) => !j.closed && j.syncedAt).map((j) => j.syncedAt!);
  const when = asOf.length > 0 ? formatWhen(Math.min(...asOf)) : null;
  const menuJar = jars.find((j) => j.id === menuFor);
  const editedJar = editing && jars.find((j) => j.id === editing.id);

  return (
    <div className="animate-fade-in">
      <SectionHeading
        id="home-own"
        title={t('view.own')}
        action={
          renew.available && (
            <div className="flex items-center gap-2 text-xs text-gray-500">
              {/* a phone has room for the button only; each jar's page says when it was read */}
              {when && !renew.renewing && <span className="hidden sm:inline">{t('ownJars.asOf', { when })}</span>}
              <button
                onClick={renew.renewing ? renew.stop : renew.renew}
                title={when ? t('ownJars.asOf', { when }) : undefined}
                className="flex items-center gap-1 px-1 font-medium text-indigo-600 hover:text-indigo-800 transition-colors"
              >
                {renew.renewing ? <SpinnerIcon className="w-3.5 h-3.5 animate-spin" /> : <RefreshIcon className="w-3.5 h-3.5" />}
                {renew.renewing ? t('ownJars.stop') : t('ownJars.renew')}
              </button>
            </div>
          )
        }
      />
      <OwnJarsRenewStatus renew={renew} className="mb-3" />

      {jars.length > ARCHIVE_PAGE_SIZE / 2 && (
        <div className="mb-3">
          <SearchBox
            value={query}
            onChange={(q) => {
              setQuery(q);
              setPage(0);
            }}
          />
        </div>
      )}
      {found.length === 0 && <p className="py-6 text-center text-sm text-gray-500">{tCommon('list.nothingFound', { query: query.trim() })}</p>}
      <ul className="space-y-3">
        {shown.items.map((jar) => {
          const donations = ownJarDonationCount(jar);
          return (
            <JarRow
              key={jar.id}
              name={jar.name || '—'}
              badge={jar.closed ? t('ownJars.closed') : undefined}
              meta={
                <>
                  {donations > 0 && `${tCampaigns('donations', { count: donations })} · `}
                  {fmtUah(jar.raised)} ₴
                </>
              }
              raised={jar.raised}
              goal={jar.target}
              note={
                jar.main?.title && (
                  <p className="mt-1 truncate text-xs text-gray-500">
                    {t('ownJars.mainFor')} «{jar.main.title}»
                  </p>
                )
              }
              selectable={selectable}
              selected={selected.has(jar.id)}
              onToggle={() => onToggle(jar.id)}
              onEdit={() => setMenuFor(jar.id)}
              onOpen={() => dispatch({ type: 'OWN_JAR_OPENED', payload: jar })}
            />
          );
        })}
      </ul>
      <div className="mt-4">
        <Pager page={shown.page} pages={shown.pages} size={ARCHIVE_PAGE_SIZE} shown={shown.items.length} total={found.length} onPage={setPage} />
      </div>

      {menuJar && (
        <OwnJarActionsSheet
          jar={menuJar}
          onEditor={(editor) => {
            setMenuFor(null);
            setEditing({ id: menuJar.id, editor });
          }}
          onDelete={() => void remove(menuJar)}
          onClose={() => setMenuFor(null)}
        />
      )}
      {editing && editedJar && (
        <OwnJarEditors jar={editedJar} editor={editing.editor} onChange={(j) => replace([j])} onArchived={(j) => drop(j.id)} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}
