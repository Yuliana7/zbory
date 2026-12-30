import { useLayoutEffect, type RefObject } from 'react';

/** the preview never gets smaller than this share of its size, however far the controls are scrolled */
export const PREVIEW_MIN_SCALE = 0.3;
export const PREVIEW_PAD = 24;
export const PREVIEW_PAD_MIN = 8;

interface Parts {
  /** the pinned box. In the layout it is only as tall as the collapsed preview, or it would run out of
   * room to stay pinned near the end of the page; its contents overflow it. */
  box: RefObject<HTMLElement>;
  /** holds the rest of the full preview's height, so the controls start below the full preview */
  spacer: RefObject<HTMLElement>;
  background: RefObject<HTMLElement>;
  card: RefObject<HTMLElement>;
  nav: RefObject<HTMLElement>;
  /** the controls under the preview: their top edge is what the preview follows */
  panel: RefObject<HTMLElement>;
}

/**
 * On a single column the preview gives way to the controls like a reel to its comments: the preview's
 * bottom edge follows the top edge of the controls, down to PREVIEW_MIN_SCALE of its size.
 *
 * Only the position of that top edge counts, read on screen next to the preview's own, never the page's
 * scroll offset or the controls' height. Opening or closing a section changes the height below that edge
 * and nothing else, so the preview stays put. Both edges are read in the same frame, so Safari's toolbar
 * sliding in and out moves them together. Only transforms and opacity are written, never the card itself.
 */
export function useCollapsingPreview({ box, spacer, background, card, nav, panel }: Parts, cardHeight: number, enabled: boolean) {
  useLayoutEffect(() => {
    const boxEl = box.current;
    const spacerEl = spacer.current;
    const bgEl = background.current;
    const cardEl = card.current;
    const navEl = nav.current;
    const panelEl = panel.current;
    if (!enabled || !boxEl || !spacerEl || !bgEl || !cardEl || !navEl || !panelEl) return;

    const cardShift = PREVIEW_PAD_MIN - PREVIEW_PAD;
    let full = 0;
    let shrink = 0;
    // the room between the full preview and the controls, as the layout has it at rest
    let gap = 0;
    let last = NaN;

    const apply = () => {
      const room = panelEl.getBoundingClientRect().top - boxEl.getBoundingClientRect().top - gap;
      const p = shrink > 0 ? Math.min(1, Math.max(0, (full - room) / shrink)) : 0;
      if (p === last) return;
      last = p;
      bgEl.style.transform = `translateY(${-shrink * p}px)`;
      cardEl.style.transform = `translateY(${cardShift * p}px) scale(${1 - (1 - PREVIEW_MIN_SCALE) * p})`;
      navEl.style.opacity = String(Math.max(0, 1 - p / 0.12));
      navEl.style.visibility = p >= 0.12 ? 'hidden' : '';
    };

    const setHeight = (el: HTMLElement, px: number) => {
      const value = `${px}px`;
      if (el.style.height !== value) el.style.height = value;
    };

    const measure = () => {
      full = cardHeight + navEl.offsetHeight + 2 * PREVIEW_PAD;
      const collapsed = cardHeight * PREVIEW_MIN_SCALE + 2 * PREVIEW_PAD_MIN;
      shrink = full - collapsed;
      setHeight(boxEl, collapsed);
      setHeight(bgEl, full);
      setHeight(spacerEl, shrink);
      // the spacer ends where the full preview does. Offsets, not on-screen positions: neither the spacer
      // nor the controls pin, so this holds at any scroll.
      gap = panelEl.offsetTop - (spacerEl.offsetTop + spacerEl.offsetHeight);
      last = NaN;
      apply();
    };

    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(navEl);
    window.addEventListener('resize', measure);
    // read and written in the scroll event itself: waiting for the next frame left the preview a frame behind
    window.addEventListener('scroll', apply, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', apply);
      boxEl.style.height = bgEl.style.height = spacerEl.style.height = '';
      bgEl.style.transform = cardEl.style.transform = '';
      navEl.style.opacity = navEl.style.visibility = '';
    };
  }, [box, spacer, background, card, nav, panel, cardHeight, enabled]);
}
