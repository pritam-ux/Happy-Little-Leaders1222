import { useEffect } from 'react';

const TARGETS =
  'h1, h2, h3, h4, p, img, video, iframe, figure, blockquote, li, form, table, ' +
  '.btn, .btn-primary, .btn-secondary, .btn-cool, .btn-ghost, ' +
  '.chip, .chip-teal, .chip-gold, .chip-indigo, .eyebrow, ' +
  '.card, .glass, .glass-dark, .premium-card, .hover-lift';
const SKIP =
  '[data-reveal-grid] *, [data-no-reveal], [data-no-reveal] *, .fixed, .fixed *, ' +
  '[class*="animate-"], [class*="blur"], [class*="drop-shadow"], [class*="grayscale"], ' +
  ':is(.card, .glass, .glass-dark, .premium-card, .hover-lift, form, li, blockquote, figure, table) *';

/**
 * Scroll entrance for everything in <main> and <footer>, including content
 * that renders later (dashboard data, gallery items).
 *
 * Elements below the fold are marked data-fx="pre" (hidden); when they reach
 * the screen they switch to data-fx="in", which plays the entrance keyframes
 * in effects.css, and the attribute is removed when the animation ends.
 * Anything already on screen when it's first seen is left alone.
 */
export default function useRevealAll(rootRef) {
  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const seen = new WeakSet();
    const marked = new Set();

    const finish = (el) => {
      el.removeAttribute('data-fx');
      el.style.animationDelay = '';
      marked.delete(el);
    };

    const io = new IntersectionObserver(
      (entries) => {
        let order = 0;
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          const el = entry.target;
          io.unobserve(el);
          el.style.animationDelay = `${Math.min(order, 6) * 70}ms`;
          order += 1;
          el.setAttribute('data-fx', 'in');
          el.addEventListener('animationend', () => finish(el), { once: true });
          el.addEventListener('animationcancel', () => finish(el), { once: true });
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.05 }
    );

    const scan = () => {
      const vh = window.innerHeight;
      // Number the sections so effects.css can give each one its own entrance
      root.querySelectorAll('main section').forEach((section, i) => {
        if (!section.hasAttribute('data-fx-v')) section.setAttribute('data-fx-v', String(i % 6));
      });
      const found = root.querySelectorAll(`:is(main, footer) :is(${TARGETS}):not(${SKIP})`);
      for (const el of found) {
        if (seen.has(el)) continue;
        seen.add(el);
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height || r.top < vh) continue;
        el.setAttribute('data-fx', 'pre');
        marked.add(el);
        io.observe(el);
      }
    };

    let queued = 0;
    const mo = new MutationObserver(() => {
      if (queued) return;
      queued = requestAnimationFrame(() => {
        queued = 0;
        scan();
      });
    });
    scan();
    mo.observe(root, { childList: true, subtree: true });

    return () => {
      mo.disconnect();
      io.disconnect();
      cancelAnimationFrame(queued);
      marked.forEach(finish);
    };
  }, [rootRef]);
}
