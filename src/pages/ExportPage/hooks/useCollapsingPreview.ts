import { useLayoutEffect, type RefObject } from 'react';

/** the preview never gets smaller than this share of its size, however far the controls are scrolled */
export const PREVIEW_MIN_SCALE = 0.3;
export const PREVIEW_PAD = 24;
export const PREVIEW_PAD_MIN = 8;

interface Parts {
  /** the pinned box. In the layout it is only as tall as the collapsed preview, or it would run out of
   * room to stay pinned near the end of the page; its contents overflow it. */
  box: RefObject<HTMLElement>;
  /** holds the rest of the full preview's height. Its bottom edge is where the controls start (less the
   * gap), so it is what the preview follows. */
  spacer: RefObject<HTMLElement>;
  background: RefObject<HTMLElement>;
  card: RefObject<HTMLElement>;
  nav: RefObject<HTMLElement>;
}

const tracksOnCompositor = () =>
  typeof CSS !== 'undefined' &&
  CSS.supports('view-timeline: --a block') &&
  CSS.supports('timeline-scope: --a') &&
  CSS.supports('view-timeline-inset: 10px auto') &&
  CSS.supports('animation-range: exit 0% exit 100%');

/**
 * On a single column the preview gives way to the controls like a reel to its comments: its bottom edge
 * follows the top edge of the controls, down to PREVIEW_MIN_SCALE of its size.
 *
 * What it follows is the spacer above the controls, through a view timeline (see .preview-track in
 * index.css): the spacer's height is fixed, so neither the controls' height nor the page's can move the
 * preview, and the timeline is measured from the top of the screen, so Safari's toolbar can't either.
 * The browser runs it on the compositor, in step with the scroll. Setting transforms from scroll events
 * instead lagged a frame behind the finger on an iPhone and felt sticky; a scroll() timeline over page
 * offsets made the preview jump when a section opened. Browsers without view timelines get the scroll
 * events.
 */
export function useCollapsingPreview({ box, spacer, background, card, nav }: Parts, cardHeight: number, enabled: boolean) {
  useLayoutEffect(() => {
    const boxEl = box.current;
    const spacerEl = spacer.current;
    const bgEl = background.current;
    const cardEl = card.current;
    const navEl = nav.current;
    if (!enabled || !boxEl || !spacerEl || !bgEl || !cardEl || !navEl) return;

    const onCompositor = tracksOnCompositor();
    const root = boxEl.parentElement!;
    const cardShift = PREVIEW_PAD_MIN - PREVIEW_PAD;
    let collapsed = 0;
    let shrink = 0;

    // the fallback: how far the spacer's bottom edge has risen past the full preview's
    const apply = () => {
      const room = spacerEl.getBoundingClientRect().bottom - boxEl.getBoundingClientRect().top - collapsed;
      const p = shrink > 0 ? Math.min(1, Math.max(0, 1 - room / shrink)) : 0;
      bgEl.style.transform = `translateY(${-shrink * p}px)`;
      cardEl.style.transform = `translateY(${cardShift * p}px) scale(${1 - (1 - PREVIEW_MIN_SCALE) * p})`;
      navEl.style.opacity = String(Math.max(0, 1 - p / 0.12));
      navEl.style.visibility = p >= 0.12 ? 'hidden' : '';
    };

    // Written only when a value really changes: Safari fires resize as its toolbar slides in and out
    const setVar = (name: string, value: string) => {
      if (root.style.getPropertyValue(name) !== value) root.style.setProperty(name, value);
    };
    const setHeight = (el: HTMLElement, px: number) => {
      const value = `${px}px`;
      if (el.style.height !== value) el.style.height = value;
    };

    const measure = () => {
      const full = cardHeight + navEl.offsetHeight + 2 * PREVIEW_PAD;
      collapsed = cardHeight * PREVIEW_MIN_SCALE + 2 * PREVIEW_PAD_MIN;
      shrink = full - collapsed;
      setHeight(boxEl, collapsed);
      setHeight(bgEl, full);
      setHeight(spacerEl, shrink);
      // the spacer starts leaving at the collapsed preview's bottom edge, where the pinned box ends
      setVar('--collapse-inset', `calc(${getComputedStyle(boxEl).top} + ${collapsed}px)`);
      setVar('--collapse-bg', `${-shrink}px`);
      setVar('--collapse-card-y', `${cardShift}px`);
      setVar('--collapse-scale', String(PREVIEW_MIN_SCALE));
      if (!onCompositor) apply();
    };

    if (onCompositor) root.classList.add('preview-track');
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(navEl);
    window.addEventListener('resize', measure);
    if (!onCompositor) window.addEventListener('scroll', apply, { passive: true });

    return () => {
      observer.disconnect();
      window.removeEventListener('resize', measure);
      window.removeEventListener('scroll', apply);
      root.classList.remove('preview-track');
      boxEl.style.height = bgEl.style.height = spacerEl.style.height = '';
      bgEl.style.transform = cardEl.style.transform = '';
      navEl.style.opacity = navEl.style.visibility = '';
    };
  }, [box, spacer, background, card, nav, cardHeight, enabled]);
}
