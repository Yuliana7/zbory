import type { ReactNode } from 'react';

/** A list section's small heading, with what acts on that section alone on the same line. */
export function SectionHeading({ id, title, action }: { id: string; title: string; action?: ReactNode }) {
  return (
    <div className="mb-3 flex items-center justify-between gap-3">
      <h3 id={id} className="px-1 text-xs font-semibold uppercase tracking-wide text-gray-500">
        {title}
      </h3>
      {action}
    </div>
  );
}
