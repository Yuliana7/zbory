import { useTranslation } from 'react-i18next';
import { CheckIcon, LockIcon, MoreIcon, XIcon } from '../../icons';
import { EditableTitle } from './EditableTitle';

interface ArchivedHeaderProps {
  name: string;
  onRename: (name: string) => Promise<void>;
  renaming: boolean;
  onRenamed: () => void;
  /** what the line under the name says before the goal, joined with « · » like the archive's rows */
  facts: string[];
  /** the goal's outcome; undefined when it isn't known */
  reached: boolean | undefined;
  onMenu: () => void;
}

/** A closed jar's name with its «⋯» menu, and one quiet line under it in the archive list's style: the lock,
 * what it was, when it closed and whether its goal was reached. */
export function ArchivedHeader({ name, onRename, renaming, onRenamed, facts, reached, onMenu }: ArchivedHeaderProps) {
  const { t } = useTranslation('archive');
  return (
    <div className="space-y-1.5">
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <EditableTitle
            name={name}
            onRename={onRename}
            editing={renaming}
            onDone={onRenamed}
            className="text-2xl sm:text-3xl font-bold leading-tight text-gray-900 [overflow-wrap:anywhere]"
          />
        </div>
        {!renaming && (
          <button
            onClick={onMenu}
            aria-label={t('page.menu')}
            aria-haspopup="dialog"
            className="shrink-0 flex h-10 w-10 items-center justify-center rounded-lg border border-indigo-200 bg-white text-indigo-600 hover:bg-indigo-50 transition-colors"
          >
            <MoreIcon className="h-5 w-5" />
          </button>
        )}
      </div>
      {/* the goal's outcome goes on as its own piece: on a narrow screen it wraps whole, with no dot left behind */}
      <p className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-sm text-gray-600">
        <span className="inline-flex items-center gap-1.5">
          <LockIcon className="h-3.5 w-3.5 shrink-0" />
          {facts.join(' · ')}
        </span>
        {reached !== undefined && (
          <span className={`inline-flex items-center gap-1 whitespace-nowrap ${reached ? 'font-semibold text-green-700' : ''}`}>
            {reached ? <CheckIcon className="h-3.5 w-3.5" /> : <XIcon className="h-3.5 w-3.5" />}
            {reached ? t('goalStatus.reached') : t('goalStatus.notReached')}
          </span>
        )}
      </p>
    </div>
  );
}
