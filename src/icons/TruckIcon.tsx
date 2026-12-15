import type { IconProps } from './types';

/** A pick-up in profile: «Що збираємо». */
export function TruckIcon({ className }: IconProps) {
  return (
    <svg className={className} fill="none" viewBox="0 0 24 24" stroke="currentColor" aria-hidden="true">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 16V12h8V7h5l3 4h1.5a.5.5 0 01.5.5V16h-2M3 16h2m4 0h6M7 18a2 2 0 100-4 2 2 0 000 4zm10 0a2 2 0 100-4 2 2 0 000 4z" />
    </svg>
  );
}
