import { useLayoutEffect } from 'react';
import { inView } from 'framer-motion';

const EASE_CSS = 'cubic-bezier(0.2, 0.8, 0.2, 1)';
const EASE_BACK = 'cubic-bezier(0.34, 1.56, 0.64, 1)';
const SHOWN = { opacity: 1, translate: '0 0', scale: '1', rotate: '0deg', filter: 'blur(0px)' };

// One entrance per section, so no two neighbouring sections arrive the same way.
// Each returns the starting keyframe for item i, plus timing.
export const SECTION_STYLES = 6;
const ENTRANCES = [
  // 0 rise: float up
  () => ({ from: { translate: '0 40px', scale: '0.98' }, duration: 600, gap: 80, easing: EASE_CSS }),
  // 1 slide: items come in from alternating sides
  (i) => ({ from: { translate: `${i % 2 ? 70 : -70}px 0` }, duration: 650, gap: 90, easing: EASE_CSS }),
  // 2 pop: spring up from small
  () => ({ from: { scale: '0.55' }, duration: 600, gap: 70, easing: EASE_BACK }),
  // 3 flip: unfold forward like a card being turned over
  () => ({ from: { rotate: 'x -85deg', translate: '0 30px' }, duration: 750, gap: 100, easing: EASE_CSS }),
  // 4 deal: dropped in at an angle, like cards dealt onto a table
  (i) => ({ from: { rotate: `${i % 2 ? 10 : -10}deg`, translate: '0 -50px', scale: '0.9' }, duration: 650, gap: 90, easing: EASE_BACK }),
  // 5 focus: sharpen out of a blur while growing
  () => ({ from: { filter: 'blur(14px)', scale: '1.12' }, duration: 700, gap: 80, easing: EASE_CSS }),
];

/**
 * Site-wide scroll reveal. Every card grid below the hero (and in the footer)
 * fades up into place, its items staggered, the first time it scrolls into view.
 *
 * Done once in Layout, so pages don't need any per-card wiring. It never
 * touches `transform` and leaves no inline styles behind, so the cards' CSS
 * hover effects (lift, spatial tilt) work during and after the reveal.
 *
 * Opt out on an element (and everything inside it) with data-no-reveal.
 */
export default function useScrollReveal(rootRef, routeKey, enabled = true) {
  useLayoutEffect(() => {
    const root = rootRef.current;
    if (!enabled || !root) return undefined;
    if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return undefined;

    // Skip the first section of each page: it's the hero and is already on screen.
    const scopes = [...root.querySelectorAll('main section')].slice(1);
    const styleOf = new Map(scopes.map((scope, i) => [scope, (i + 1) % SECTION_STYLES]));
    const footer = root.querySelector('footer');
    if (footer) scopes.push(footer);

    const grids = new Set();
    const gridStyle = new Map();
    scopes.forEach((scope) => {
      const candidates = scope.matches('.grid') ? [scope] : [];
      candidates.push(...scope.querySelectorAll('.grid'));
      candidates.forEach((g) => {
        // Only outermost grids, so nested grids don't double-animate
        if (g.parentElement?.closest('.grid') && scope.contains(g.parentElement.closest('.grid'))) return;
        if (g.closest('[data-no-reveal]')) return;
        // Grids hidden at this breakpoint (e.g. md:hidden) never come into view;
        // hiding their items would leave them invisible after a resize.
        if (!g.getClientRects().length) return;
        grids.add(g);
        gridStyle.set(g, styleOf.get(scope) ?? 0);
      });
    });

    const stops = [];
    const running = [];
    // Put back whatever inline opacity/translate the element had before we touched it
    const saved = new Map();
    const restore = (el) => {
      const prev = saved.get(el);
      if (!prev) return;
      el.style.opacity = prev.opacity;
      el.style.translate = prev.translate;
    };

    grids.forEach((grid) => {
      // Tell the CSS scroll-driven reveal (effects.css) to leave this grid to us
      grid.setAttribute('data-reveal-grid', '');
      stops.push(() => grid.removeAttribute('data-reveal-grid'));
      const items = [...grid.children].filter((el) => {
        if (el.hasAttribute('data-no-reveal')) return false;
        // Leave decorative absolutely-positioned layers (glows, badges) alone
        const pos = getComputedStyle(el).position;
        return pos !== 'absolute' && pos !== 'fixed';
      });
      if (!items.length) return;
      // Hide before first paint so there's no flash of content.
      // Uses the standalone `translate` property, never `transform`, so the
      // cards' own hover transforms (lift, spatial tilt) are never overridden.
      items.forEach((el) => {
        saved.set(el, { opacity: el.style.opacity, translate: el.style.translate });
        el.style.opacity = '0';
        el.style.translate = '0 28px';
      });
      const stop = inView(
        grid,
        () => {
          items.forEach((el, i) => {
            restore(el);
            // Native animation with fill: 'backwards': holds the hidden state
            // during the stagger delay, then removes itself completely when done,
            // so nothing is left behind in the element's inline style.
            const { from, duration, gap, easing } = ENTRANCES[gridStyle.get(grid) ?? 0](i);
            running.push(
              el.animate([{ ...SHOWN, opacity: 0, ...from }, SHOWN], {
                duration,
                delay: i * gap,
                easing,
                fill: 'backwards',
              })
            );
          });
        },
        { amount: 0.15 }
      );
      stops.push(() => {
        stop();
        items.forEach(restore);
      });
    });

    return () => {
      running.forEach((a) => a.cancel());
      stops.forEach((s) => s());
    };
  }, [rootRef, routeKey, enabled]);
}
