import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import type { OwnJar } from '../../types';
import { ownJarDonationCount } from '../../utils/ownJars';
import { copyText } from '../../utils/clipboard';
import { jarShareLink } from '../../utils/friendJars';
import { ArchiveIcon, CheckIcon, EditIcon, LinkIcon, TruckIcon } from '../../icons';
import { ActionsSheet } from '../upload/ActionsSheet';
import type { OwnJarEditor } from './OwnJarEditors';

/** «Редагувати» for one of the user's friendly jars. */
export function OwnJarActionsSheet({ jar, onEditor, onDelete, onClose }: { jar: OwnJar; onEditor: (editor: OwnJarEditor) => void; onDelete: () => void; onClose: () => void }) {
  const { t } = useTranslation('upload');
  const { t: tItems } = useTranslation('items');
  const { t: tInsights } = useTranslation('insights');
  const [copied, setCopied] = useState(false);
  const shortId = jar.shortId;
  return (
    <ActionsSheet
      title={jar.name || '—'}
      actions={[
        { key: 'donations', label: ownJarDonationCount(jar) > 0 ? t('ownJars.donationsEdit') : t('ownJars.donations'), Icon: EditIcon, onClick: () => onEditor('donations') },
        { key: 'items', label: tItems('ownJar.title'), Icon: TruckIcon, onClick: () => onEditor('items') },
        shortId
          ? {
              key: 'copy',
              label: copied ? tInsights('friendsPage.linkCopied') : tInsights('friendsPage.copyLink'),
              Icon: copied ? CheckIcon : LinkIcon,
              onClick: () => void copyText(jarShareLink(shortId)).then(setCopied),
            }
          : { key: 'link', label: t('ownJars.addLink'), Icon: LinkIcon, onClick: () => onEditor('link') },
        { key: 'archive', label: t('ownJars.toArchive'), Icon: ArchiveIcon, onClick: () => onEditor('archive') },
      ]}
      deleteLabel={t('ownJars.remove')}
      onDelete={onDelete}
      onClose={onClose}
    />
  );
}
