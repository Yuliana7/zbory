import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useAppContext } from '../../context/AppContext';
import { deleteCampaign, type CampaignMeta } from '../../utils/campaignStore';
import { formatCurrency } from '../../utils/dataAggregator';
import { ARCHIVE_PAGE_SIZE, matchesName } from '../../utils/archive';
import { pageOf } from '../../utils/friendJars';
import { GlobeIcon } from '../../icons';
import { Pager, SearchBox } from '../ListControls';
import { CampaignActionsSheet, type CampaignAction } from './CampaignActionsSheet';
import { RenewProjectsBar } from './RenewProjectsBar';
import { JarRow } from './JarRow';

const formatIsoDate = (iso: string) => {
  const [y, m, d] = iso.split('-');
  return y && m && d ? `${d}.${m}.${y}` : iso;
};

interface CampaignListProps {
  campaigns: CampaignMeta[];
  /** picking jars to compare, together with the friendly ones: the page keeps what's picked */
  selectable: boolean;
  selected: Set<string>;
  onToggle: (id: string) => void;
  onCampaignsChange: (campaigns: CampaignMeta[]) => void;
  /** "Редагувати" → one of the actions in the menu; the page opens the matching screen */
  onAction: (campaign: CampaignMeta, action: CampaignAction) => void;
}

/** Saved projects on this device. "Аналітика" goes straight to step 2 with
 * everything that was saved (rows, goal, helpers, style); "Редагувати" opens a
 * small menu for updating the project's data. */
export function CampaignList({ campaigns, selectable, selected, onToggle, onCampaignsChange, onAction }: CampaignListProps) {
  const { t } = useTranslation('campaigns');
  const { t: tCommon } = useTranslation();
  const [query, setQuery] = useState('');
  const [page, setPage] = useState(0);
  const found = campaigns.filter((c) => matchesName(c.name, query));
  const shown = pageOf(found, page, ARCHIVE_PAGE_SIZE);
  const { handleLoadCampaign, state } = useAppContext();
  const [menuFor, setMenuFor] = useState<CampaignMeta | null>(null);

  const handleDelete = async (campaign: CampaignMeta) => {
    if (!window.confirm(t('deleteConfirm', { name: campaign.name }))) return;
    await deleteCampaign(campaign.id);
    setMenuFor(null);
    onCampaignsChange(campaigns.filter((c) => c.id !== campaign.id));
  };

  return (
    <div className="animate-fade-in">
      {campaigns.length > ARCHIVE_PAGE_SIZE / 2 && (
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
      <RenewProjectsBar campaigns={campaigns} onCampaignsChange={onCampaignsChange} />
      {found.length === 0 && <p className="py-6 text-center text-sm text-gray-500">{tCommon('list.nothingFound', { query: query.trim() })}</p>}
      <ul className="space-y-3">
        {shown.items.map((campaign) => (
          <JarRow
            key={campaign.id}
            name={campaign.name}
            meta={
              <>
                {formatIsoDate(campaign.summary.firstDate)} — {formatIsoDate(campaign.summary.lastDate)}
                {' · '}
                {t('donations', { count: campaign.summary.donationCount })}
                {' · '}
                {formatCurrency(campaign.summary.totalAmount)}
              </>
            }
            raised={campaign.summary.totalAmount}
            goal={campaign.goal}
            note={
              campaign.monobankJar && (
                <p className="mt-1 inline-flex items-center gap-1 text-xs text-indigo-600">
                  <GlobeIcon className="w-3 h-3" />
                  <span className="truncate">{t('fromMonobank', { title: campaign.monobankJar.title })}</span>
                </p>
              )
            }
            selectable={selectable}
            selected={selected.has(campaign.id)}
            onToggle={() => onToggle(campaign.id)}
            onEdit={() => setMenuFor(campaign)}
            onOpen={() => handleLoadCampaign(campaign.id, { proceed: true })}
            disabled={state.isLoading}
          />
        ))}
      </ul>
      <div className="mt-4">
        <Pager page={shown.page} pages={shown.pages} size={ARCHIVE_PAGE_SIZE} shown={shown.items.length} total={found.length} onPage={setPage} />
      </div>
      {menuFor && (
        <CampaignActionsSheet
          campaign={menuFor}
          onClose={() => setMenuFor(null)}
          onDelete={() => handleDelete(menuFor)}
          onAction={(action) => {
            const campaign = menuFor;
            setMenuFor(null);
            onAction(campaign, action);
          }}
        />
      )}
    </div>
  );
}
