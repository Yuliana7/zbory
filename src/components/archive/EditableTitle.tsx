import { useState } from 'react';
import { useTranslation } from 'react-i18next';

/** An archived jar's name, renamed from the page's «⋯» menu: names that came from a file («Jar_statement_…»)
 * can be made readable. Saved on «Зберегти» or Enter; Escape or «Скасувати» leaves it. */
export function EditableTitle({ name, onRename, editing, onDone, className }: { name: string; onRename: (name: string) => Promise<void>; editing: boolean; onDone: () => void; className: string }) {
  const { t } = useTranslation('archive');
  const [draft, setDraft] = useState(name);
  const [saving, setSaving] = useState(false);
  const [wasEditing, setWasEditing] = useState(editing);
  // each time it opens, it starts from the current name
  if (editing !== wasEditing) {
    setWasEditing(editing);
    if (editing) setDraft(name);
  }

  if (!editing) return <h2 className={`min-w-0 ${className}`}>{name || '—'}</h2>;

  const save = async () => {
    const clean = draft.trim();
    if (!clean || clean === name) return onDone();
    setSaving(true);
    await onRename(clean);
    setSaving(false);
    onDone();
  };

  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        void save();
      }}
      className="space-y-2"
    >
      <label className="block">
        <span className="sr-only">{t('import.name')}</span>
        <input
          autoFocus
          value={draft}
          disabled={saving}
          onChange={(e) => setDraft(e.target.value)}
          onKeyDown={(e) => e.key === 'Escape' && onDone()}
          className="w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-base font-semibold text-gray-900 focus:border-indigo-400 focus:outline-none focus:ring-2 focus:ring-indigo-100"
        />
      </label>
      <div className="flex gap-2">
        <button type="submit" disabled={saving || !draft.trim()} className="btn-primary px-4 py-2 text-sm disabled:opacity-50">
          {t('rename.save')}
        </button>
        <button type="button" onClick={onDone} disabled={saving} className="btn-secondary px-4 py-2 text-sm">
          {t('close.cancel')}
        </button>
      </div>
    </form>
  );
}
