import type { ComponentType } from 'react';
import { useTranslation } from 'react-i18next';
import type { CampaignMeta } from '../../utils/campaignStore';
import { CheckCircleIcon, DownloadIcon, EditIcon, GiftIcon, GlobeIcon, PlusIcon, TruckIcon, UsersIcon, ArchiveIcon } from '../../icons';
import type { IconProps } from '../../icons/types';
import { ActionsSheet } from './ActionsSheet';

/** What "Редагувати" can do to a saved project; each one opens a full-screen flow. */
export type CampaignAction = 'monobank' | 'csv' | 'edit' | 'goal' | 'friends' | 'raffles' | 'items' | 'rename' | 'download' | 'close';

interface CampaignActionsSheetProps {
  campaign: CampaignMeta;
  onAction: (action: CampaignAction) => void;
  onDelete: () => void;
  onClose: () => void;
}

/** «Редагувати» for a saved project. */
export function CampaignActionsSheet({ campaign, onAction, onDelete, onClose }: CampaignActionsSheetProps) {
  const { t } = useTranslation('campaigns');

  const items: Array<{ action: CampaignAction; label: string; Icon: ComponentType<IconProps> }> = [
    {
      action: 'monobank',
      label: campaign.monobankJar ? t('actions.monobankUpdate') : t('actions.monobankLink'),
      Icon: GlobeIcon,
    },
    { action: 'csv', label: t('actions.csv'), Icon: PlusIcon },
    { action: 'edit', label: t('actions.edit'), Icon: EditIcon },
    { action: 'goal', label: t('actions.goal'), Icon: CheckCircleIcon },
    { action: 'friends', label: t('actions.friends'), Icon: UsersIcon },
    { action: 'raffles', label: t('actions.raffles'), Icon: GiftIcon },
    { action: 'items', label: t('actions.items'), Icon: TruckIcon },
    { action: 'rename', label: t('actions.rename'), Icon: EditIcon },
    { action: 'download', label: t('actions.download'), Icon: DownloadIcon },
    { action: 'close', label: t('actions.close'), Icon: ArchiveIcon },
  ];

  return (
    <ActionsSheet
      title={campaign.name}
      actions={items.map(({ action, ...item }) => ({ ...item, key: action, onClick: () => onAction(action) }))}
      deleteLabel={t('delete')}
      onDelete={onDelete}
      onClose={onClose}
    />
  );
}
