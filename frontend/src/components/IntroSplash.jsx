import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import Sunburst from './Sunburst.jsx';

const TITLE = 'Happy Little Leaders';
const HOLD_MS = 3100;
const IRIS = [0.76, 0, 0.24, 1];

const SPARKS = Array.from({ length: 14 }, (_, i) => {
  const angle = (i / 14) * Math.PI * 2 + 0.2;
  const dist = 34 + (i % 3) * 7;
  return { x: Math.cos(angle) * dist, y: Math.sin(angle) * dist, size: 8 + (i % 4) * 4, delay: 1.0 + i * 0.03 };
});

/**
 * Opening scene, shown once per browser session: night turns to day as the
 * logo's sun rises, the school name drops in letter by letter, then the
 * whole scene irises shut to reveal the site. Click, tap or any key skips it.
 *
 * onReveal fires when the scene starts to leave (mount the page then, so its
 * own entrance plays as it's uncovered); onDone fires once it's fully gone.
 */
export default function IntroSplash({ onReveal, onDone }) {
  const [show, setShow] = useState(true);
  const left = useRef(false);

  const leave = useCallback(() => {
    if (left.current) return;
    left.current = true;
    onReveal();
    setShow(false);
  }, [onReveal]);

  useEffect(() => {
    const timer = setTimeout(leave, HOLD_MS);
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', leave);
    return () => {
      clearTimeout(timer);
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', leave);
    };
  }, [leave]);

  return (
    <AnimatePresence onExitComplete={onDone}>
      {show && (
        <motion.div
          key="intro"
          role="presentation"
          onClick={leave}
          className="fixed inset-0 z-[90] grid cursor-pointer place-items-center overflow-hidden"
          data-no-reveal
          data-no-fx
          initial={{ backgroundColor: '#0F2D4A', clipPath: 'circle(150% at 50% 50%)' }}
          animate={{ backgroundColor: '#FF6A00', transition: { duration: 1.1, delay: 0.35, ease: 'easeInOut' } }}
          exit={{ clipPath: 'circle(0% at 50% 50%)', transition: { duration: 0.85, ease: IRIS } }}
        >
          {/* Warm glow spreading up from the horizon */}
          <motion.div
            aria-hidden="true"
            className="absolute inset-x-0 bottom-0 h-[140vh]"
            style={{ background: 'radial-gradient(60% 50% at 50% 100%, #FFC21A 0%, rgba(255, 194, 26, 0) 70%)' }}
            initial={{ y: '100%', opacity: 0 }}
            animate={{ y: '10%', opacity: 1 }}
            transition={{ duration: 1.4, delay: 0.2, ease: [0.2, 0.8, 0.2, 1] }}
          />

          <motion.div
            className="relative flex flex-col items-center px-6 text-center"
            exit={{ scale: 1.5, opacity: 0, transition: { duration: 0.6, ease: 'easeIn' } }}
          >
            {/* Sun rises from below the screen, carrying the logo */}
            <motion.div
              className="relative aspect-square w-[min(78vw,54vh)]"
              initial={{ y: '90vh' }}
              animate={{ y: 0 }}
              transition={{ type: 'spring', stiffness: 46, damping: 11, delay: 0.25 }}
            >
              <Sunburst className="absolute inset-0" delay={0.3} />
              {SPARKS.map((s, i) => (
                <motion.span
                  key={i}
                  aria-hidden="true"
                  className="absolute left-1/2 top-1/2 rounded-full bg-white"
                  style={{ width: s.size, height: s.size, marginLeft: -s.size / 2, marginTop: -s.size / 2 }}
                  initial={{ x: 0, y: 0, scale: 0, opacity: 0 }}
                  animate={{ x: `${s.x}vmin`, y: `${s.y}vmin`, scale: [0, 1, 0], opacity: [0, 1, 0] }}
                  transition={{ duration: 1.1, delay: s.delay, ease: 'easeOut' }}
                />
              ))}
              <motion.img
                src="/logo.png"
                alt=""
                className="absolute left-1/2 top-1/2 h-[46%] w-[46%] rounded-full border-4 border-white object-cover"
                style={{ x: '-50%', y: '-50%', boxShadow: '0 18px 40px -12px rgba(15, 45, 74, 0.6)' }}
                initial={{ scale: 0, rotate: -200 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 150, damping: 11, delay: 0.95 }}
              />
            </motion.div>

            <h1
              className="mt-2 font-display text-[clamp(2rem,7vw,4.5rem)] font-extrabold leading-none text-ink"
              aria-label={TITLE}
            >
              {TITLE.split('').map((ch, i) => (
                <motion.span
                  key={i}
                  aria-hidden="true"
                  className="inline-block"
                  initial={{ y: -80, opacity: 0, rotate: i % 2 ? 25 : -25 }}
                  animate={{ y: 0, opacity: 1, rotate: 0 }}
                  transition={{ type: 'spring', stiffness: 320, damping: 13, delay: 1.35 + i * 0.045 }}
                >
                  {ch === ' ' ? ' ' : ch}
                </motion.span>
              ))}
            </h1>

            {/* Ribbon unrolls from its centre, as on the logo */}
            <motion.div
              className="mt-4 rounded-full bg-gold px-6 py-1.5 font-display text-lg font-extrabold text-ink sm:text-2xl"
              style={{ boxShadow: '0 5px 0 #0F2D4A' }}
              initial={{ scaleX: 0, opacity: 0 }}
              animate={{ scaleX: 1, opacity: 1 }}
              transition={{ type: 'spring', stiffness: 260, damping: 16, delay: 2.35 }}
            >
              <motion.span
                className="inline-block"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.3, delay: 2.55 }}
              >
                Born to Win
              </motion.span>
            </motion.div>
          </motion.div>

          <motion.span
            className="absolute bottom-6 text-sm font-semibold text-ink/70"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1.6 }}
          >
            Tap anywhere to skip
          </motion.span>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
