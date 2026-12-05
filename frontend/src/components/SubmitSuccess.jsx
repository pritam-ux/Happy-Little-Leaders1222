import { useEffect, useMemo, useRef } from 'react';
import { createPortal } from 'react-dom';
import { motion, AnimatePresence } from 'framer-motion';

const COLORS = ['#FF6A00', '#FF8F1F', '#FFC21A', '#FFB000', '#F25C00', '#FFD23F'];
const EASE = [0.2, 0.8, 0.2, 1];
const AUTO_CLOSE_MS = 4500;

/**
 * Centre-screen "submitted!" celebration: the backdrop blurs in, a card
 * springs up, a check mark draws itself inside a ring and confetti bursts out.
 * Closes on its own after a few seconds, or on Done / Escape / backdrop click.
 *
 * Rendered in a portal on <body> so transformed ancestors (tilting cards,
 * the page fade wrapper) can't break its position: fixed centring.
 */
export default function SubmitSuccess({ open, title, message, onClose }) {
  const doneRef = useRef(null);

  // Fresh confetti each time it opens
  const confetti = useMemo(
    () =>
      Array.from({ length: 22 }, (_, i) => {
        const angle = (i / 22) * Math.PI * 2 + Math.random() * 0.4;
        const dist = 110 + Math.random() * 90;
        return {
          x: Math.cos(angle) * dist,
          y: Math.sin(angle) * dist - 30,
          rotate: Math.random() * 540 - 270,
          color: COLORS[i % COLORS.length],
          size: 6 + Math.random() * 6,
          round: i % 3 === 0,
          delay: 0.25 + Math.random() * 0.15,
        };
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [open]
  );

  useEffect(() => {
    if (!open) return undefined;
    const timer = setTimeout(onClose, AUTO_CLOSE_MS);
    const onKey = (e) => e.key === 'Escape' && onClose();
    window.addEventListener('keydown', onKey);
    doneRef.current?.focus({ preventScroll: true });
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', onKey);
    };
  }, [open, onClose]);

  return createPortal(
    <AnimatePresence>
      {open && (
        <motion.div
          key="submit-success"
          className="fixed inset-0 z-[100] grid place-items-center p-4"
          data-no-reveal
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0, transition: { duration: 0.25 } }}
          transition={{ duration: 0.3 }}
        >
          {/* Backdrop */}
          <div
            className="absolute inset-0 bg-ink/40 backdrop-blur-sm"
            onClick={onClose}
            aria-hidden="true"
          />

          <motion.div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="submit-success-title"
            aria-describedby="submit-success-msg"
            className="relative w-full max-w-sm rounded-3xl bg-white px-6 pt-10 pb-6 text-center"
            style={{ boxShadow: '0 40px 80px -30px rgba(15, 45, 74,0.45), 0 12px 30px -12px rgba(255, 106, 0,0.35)' }}
            initial={{ scale: 0.6, y: 40, opacity: 0 }}
            animate={{ scale: 1, y: 0, opacity: 1 }}
            exit={{ scale: 0.85, y: 20, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 320, damping: 22 }}
          >
            {/* Colour strip across the top */}
            <div
              aria-hidden="true"
              className="absolute inset-x-0 top-0 h-1.5 rounded-t-3xl"
              style={{ background: 'linear-gradient(90deg, #FF6A00 0%, #FFC21A 100%)' }}
            />

            {/* Check mark with confetti burst behind it */}
            <div className="relative mx-auto h-24 w-24">
              {confetti.map((c, i) => (
                <motion.span
                  key={i}
                  aria-hidden="true"
                  className="absolute left-1/2 top-1/2"
                  style={{
                    width: c.size,
                    height: c.round ? c.size : c.size * 1.8,
                    marginLeft: -c.size / 2,
                    marginTop: -c.size / 2,
                    background: c.color,
                    borderRadius: c.round ? '50%' : 2,
                  }}
                  initial={{ x: 0, y: 0, scale: 0, rotate: 0, opacity: 1 }}
                  animate={{ x: c.x, y: [0, c.y, c.y + 60], scale: [0, 1, 0.8], rotate: c.rotate, opacity: [1, 1, 0] }}
                  transition={{ duration: 1.4, delay: c.delay, ease: 'easeOut', times: [0, 0.45, 1] }}
                />
              ))}

              {/* Pulsing halo */}
              <motion.div
                aria-hidden="true"
                className="absolute inset-0 rounded-full"
                style={{ background: 'radial-gradient(circle, rgba(255, 176, 0,0.35), transparent 70%)' }}
                initial={{ scale: 0.5, opacity: 0 }}
                animate={{ scale: [0.5, 1.6], opacity: [0.9, 0] }}
                transition={{ duration: 1.2, delay: 0.35, ease: 'easeOut' }}
              />

              <motion.svg
                viewBox="0 0 96 96"
                className="relative h-24 w-24"
                initial={{ scale: 0.4, rotate: -30 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 14, delay: 0.1 }}
                aria-hidden="true"
              >
                <defs>
                  <linearGradient id="submit-success-grad" x1="0" y1="0" x2="1" y2="1">
                    <stop offset="0%" stopColor="#FFB000" />
                    <stop offset="100%" stopColor="#F25C00" />
                  </linearGradient>
                </defs>
                <motion.circle
                  cx="48"
                  cy="48"
                  r="42"
                  fill="url(#submit-success-grad)"
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  style={{ transformOrigin: '48px 48px' }}
                  transition={{ duration: 0.45, ease: EASE, delay: 0.1 }}
                />
                <motion.path
                  d="M28 49 L42 63 L69 35"
                  fill="none"
                  stroke="#fff"
                  strokeWidth="8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  initial={{ pathLength: 0 }}
                  animate={{ pathLength: 1 }}
                  transition={{ duration: 0.45, ease: 'easeOut', delay: 0.45 }}
                />
              </motion.svg>
            </div>

            <motion.h3
              id="submit-success-title"
              className="heading mt-5 text-2xl"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: EASE, delay: 0.55 }}
            >
              {title}
            </motion.h3>
            <motion.p
              id="submit-success-msg"
              className="mt-2 text-sm text-ink/70"
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: EASE, delay: 0.65 }}
            >
              {message}
            </motion.p>

            <motion.div
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ duration: 0.4, ease: EASE, delay: 0.75 }}
            >
              <button ref={doneRef} type="button" onClick={onClose} className="btn-primary mt-6 w-full">
                Done
              </button>
            </motion.div>

            {/* Countdown bar showing when it will close on its own */}
            <motion.div
              aria-hidden="true"
              className="absolute inset-x-6 bottom-2 h-1 origin-left rounded-full bg-gradient-to-r from-brand to-gold"
              initial={{ scaleX: 1 }}
              animate={{ scaleX: 0 }}
              transition={{ duration: AUTO_CLOSE_MS / 1000, ease: 'linear' }}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>,
    document.body
  );
}
