// Whether the «Вперше тут?» offer was taken or put away on this device. It is offered on the empty start
// screen until then; the footer's «Короткий старт» opens the steps at any time.

const KEY = 'zbory.quickStartSeen';

export function quickStartSeen(): boolean {
  try {
    return localStorage.getItem(KEY) === '1';
  } catch {
    return false;
  }
}

export function markQuickStartSeen(): void {
  try {
    localStorage.setItem(KEY, '1');
  } catch {
    /* private mode: it is offered again next time */
  }
}

/** Where the guide's screenshots are served (see guideScreenshots() in vite.config.ts). */
export const guideImage = (file: string) => `${import.meta.env.BASE_URL}guide/${file}`;

/** The feedback form (Tally). The footer adds ?version= for its hidden field. */
export const FEEDBACK_URL = 'https://tally.so/r/X5EgL4';
export const RELEASES_URL = 'https://github.com/Yuliana7/zbory/releases';
