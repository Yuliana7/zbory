import type { ComponentType } from 'react';
import type { IconProps } from '../../icons';
import { ChevronRightIcon, SpinnerIcon } from '../../icons';

/** One way in on «Додати банку»: an icon, what it is, and one line on when to use it — the whole row is the button. */
export function OptionRow({ Icon, title, note, onClick, primary = false, busy = false }: {
  Icon: ComponentType<IconProps>;
  title: string;
  note: string;
  onClick: () => void;
  primary?: boolean;
  busy?: boolean;
}) {
  return (
    <button
      onClick={onClick}
      disabled={busy}
      className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left transition-colors disabled:opacity-60 ${
        primary ? 'border-indigo-600 bg-indigo-600 text-white hover:bg-indigo-700' : 'border-gray-200 bg-white text-gray-900 hover:border-indigo-300 hover:bg-indigo-50'
      }`}
    >
      {busy ? <SpinnerIcon className="h-6 w-6 shrink-0 animate-spin" /> : <Icon className={`h-6 w-6 shrink-0 ${primary ? 'text-white' : 'text-indigo-600'}`} />}
      <span className="min-w-0 flex-1">
        <span className="block font-semibold">{title}</span>
        <span className={`block text-sm ${primary ? 'text-[#c7d2fe]' : 'text-gray-500'}`}>{note}</span>
      </span>
      <ChevronRightIcon className={`h-5 w-5 shrink-0 ${primary ? 'text-[#c7d2fe]' : 'text-gray-400'}`} />
    </button>
  );
}
