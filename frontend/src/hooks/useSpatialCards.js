import { useEffect } from 'react';
import { frame } from 'framer-motion';

const SELECTOR = '.premium-card, .hover-lift, [data-spatial]';

/**
 * visionOS-style "spatial" cards, site-wide.
 *
 * Any card with .premium-card, .hover-lift or [data-spatial] tilts toward the
 * mouse, lifts forward, and gets a soft light sheen that follows the pointer.
 *
 * One delegated pointermove listener drives every card: it only writes CSS
 * custom properties (--rx, --ry, --sx, --sy); the actual transform, shadow and
 * sheen live in index.css under .spatial-on. Reads and writes are batched into
 * Motion's frame loop so there's no layout thrashing.
 *
 * Mouse only: touch and pen devices, and people who prefer reduced motion,
 * keep the plain cards.
 */
export default function useSpatialCards(rootRef, enabled = true) {
  useEffect(() => {
    const root = rootRef.current;
    if (!enabled || !root) return undefined;
    const finePointer = window.matchMedia('(hover: hover) and (pointer: fine)');
    const reduce = window.matchMedia('(prefers-reduced-motion: reduce)');
    if (!finePointer.matches || reduce.matches) return undefined;

    root.classList.add('spatial-on');
    let active = null;
    let last = null;

    const release = (el) => {
      el.classList.remove('is-tilting');
      for (const prop of ['--rx', '--ry', '--sx', '--sy']) el.style.removeProperty(prop);
    };

    const update = () => {
      if (!active || !last) return;
      const el = active;
      const { x, y } = last;
      frame.read(() => {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height) return;
        const px = (x - r.left) / r.width; // 0..1
        const py = (y - r.top) / r.height;
        // Big cards tilt less, so tall program cards don't swing wildly
        const max = Math.min(7, 2400 / Math.max(r.width, r.height));
        frame.render(() => {
          if (el !== active) return;
          el.style.setProperty('--ry', `${((px - 0.5) * 2 * max).toFixed(2)}deg`);
          el.style.setProperty('--rx', `${((0.5 - py) * 2 * max).toFixed(2)}deg`);
          el.style.setProperty('--sx', `${(px * 100).toFixed(1)}%`);
          el.style.setProperty('--sy', `${(py * 100).toFixed(1)}%`);
        });
      });
    };

    const onMove = (e) => {
      if (e.pointerType !== 'mouse') return;
      let el = e.target.closest?.(SELECTOR) ?? null;
      // Cards holding an iframe (the Google Maps cards) don't tilt: pointer events
      // stop at the iframe, so the tilt would freeze or never start depending on
      // which side the mouse came in from. index.css gives them a plain :hover lift.
      if (el && el.querySelector('iframe')) el = null;
      if (el !== active) {
        if (active) release(active);
        active = el;
        if (el) el.classList.add('is-tilting');
      }
      last = { x: e.clientX, y: e.clientY };
      update();
    };
    const onLeave = () => {
      if (active) release(active);
      active = null;
    };

    root.addEventListener('pointermove', onMove, { passive: true });
    root.addEventListener('pointerleave', onLeave);
    window.addEventListener('blur', onLeave);
    // The card under a still mouse moves when the page scrolls
    window.addEventListener('scroll', update, { passive: true });

    return () => {
      onLeave();
      root.classList.remove('spatial-on');
      root.removeEventListener('pointermove', onMove);
      root.removeEventListener('pointerleave', onLeave);
      window.removeEventListener('blur', onLeave);
      window.removeEventListener('scroll', update);
    };
  }, [rootRef, enabled]);
}
