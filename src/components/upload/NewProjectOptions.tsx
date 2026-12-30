import { useTranslation } from 'react-i18next';
import { DocumentIcon, EditIcon, KeyIcon } from '../../icons';
import { FileUpload } from './FileUpload';
import { AddJarByLink } from '../ownJars/AddJarByLink';
import { OptionRow } from './OptionRow';

interface NewProjectOptionsProps {
  onFileSelect: (file: File) => void;
  onMonobankClick: () => void;
  onManualClick: () => void;
  isLoading: boolean;
  /** a friendly jar was added by its link */
  onLinkAdded: () => void;
}

/** «Додати банку»: every way a jar comes in, one row each, short enough that all of them fit on a phone's
 * screen. Monobank brings all the user's jars, main and friendly; a file, the table and a link are followed
 * by the question which of the two it is. The longer story is in the guide. */
export function NewProjectOptions({ onFileSelect, onMonobankClick, onManualClick, isLoading, onLinkAdded }: NewProjectOptionsProps) {
  const { t } = useTranslation('upload');
  return (
    <div className="space-y-2.5">
      <OptionRow primary Icon={KeyIcon} title={t('monobank.button')} note={t('newOptions.monobankNote')} onClick={onMonobankClick} />
      <FileUpload
        onFileSelect={onFileSelect}
        isLoading={isLoading}
        fullWidth
        trigger={(open, busy) => <OptionRow Icon={DocumentIcon} title={t('newOptions.fileTitle')} note={t('newOptions.fileNote')} onClick={open} busy={busy} />}
      />
      <OptionRow Icon={EditIcon} title={t('newOptions.manualTitle')} note={t('newOptions.manualNote')} onClick={onManualClick} />
      <AddJarByLink onAdded={onLinkAdded} />
    </div>
  );
}
