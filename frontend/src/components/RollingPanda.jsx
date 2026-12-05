import { useCallback, useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useAnimationControls, useReducedMotion } from 'framer-motion';

const MARGIN = 16; // matches left-4
const RIGHT_RESERVE = 88; // keep clear of the FloatingActions column on the right
const CHEERS = ['Wheee!', 'Weee!', 'Yay!', 'Zoom!', 'Hehe!'];

function useSize() {
  const get = () => (typeof window !== 'undefined' && window.innerWidth < 640 ? 56 : 72);
  const [size, setSize] = useState(get);
  useEffect(() => {
    const onResize = () => setSize(get());
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  return size;
}

function PandaBall({ dizzy }) {
  return (
    <svg viewBox="0 0 100 100" className="w-full h-full overflow-visible">
      {/* ears */}
      <circle cx="22" cy="20" r="13" fill="#0F2D4A" />
      <circle cx="78" cy="20" r="13" fill="#0F2D4A" />
      <circle cx="22" cy="20" r="6" fill="#FF9999" />
      <circle cx="78" cy="20" r="6" fill="#FF9999" />
      {/* body */}
      <circle cx="50" cy="54" r="44" fill="#FFFFFF" stroke="#0F2D4A" strokeWidth="3" />
      {/* eye patches */}
      <ellipse cx="34" cy="48" rx="11" ry="14" fill="#0F2D4A" transform="rotate(-25 34 48)" />
      <ellipse cx="66" cy="48" rx="11" ry="14" fill="#0F2D4A" transform="rotate(25 66 48)" />
      {dizzy ? (
        <g stroke="#fff" strokeWidth="2.5" strokeLinecap="round">
          <path d="M30 45 L38 53 M38 45 L30 53" />
          <path d="M62 45 L70 53 M70 45 L62 53" />
        </g>
      ) : (
        <g className="panda-blink">
          <circle cx="36" cy="49" r="4.5" fill="#fff" />
          <circle cx="64" cy="49" r="4.5" fill="#fff" />
          <circle cx="37" cy="48" r="1.6" fill="#0F2D4A" />
          <circle cx="65" cy="48" r="1.6" fill="#0F2D4A" />
        </g>
      )}
      {/* nose + mouth */}
      <ellipse cx="50" cy="63" rx="5" ry="3.5" fill="#0F2D4A" />
      <path d="M44 70 Q50 76 56 70" stroke="#0F2D4A" strokeWidth="2.5" fill="none" strokeLinecap="round" />
      {/* cheeks */}
      <circle cx="24" cy="66" r="5" fill="#FF9999" opacity="0.6" />
      <circle cx="76" cy="66" r="5" fill="#FF9999" opacity="0.6" />
      {/* belly spot so the roll is visible */}
      <circle cx="50" cy="88" r="4" fill="#FFC21A" />
    </svg>
  );
}

/**
 * A little panda that sits at the bottom-left of the screen.
 * Click (or press Enter/Space) and it rolls to a new spot along the bottom,
 * spinning the right amount for the distance travelled.
 */
export default function RollingPanda() {
  const reduce = useReducedMotion();
  const size = useSize();
  const controls = useAnimationControls(); // position + squash
  const spin = useAnimationControls(); // rotation only
  const pos = useRef({ x: 0, rotate: 0 });
  const [rolling, setRolling] = useState(false);
  const [cheer, setCheer] = useState(null);
  const [dizzy, setDizzy] = useState(false);

  const maxX = useCallback(
    () => Math.max(0, window.innerWidth - size - MARGIN * 2 - RIGHT_RESERVE),
    [size]
  );

  // Keep the panda on-screen when the window shrinks
  useEffect(() => {
    const onResize = () => {
      const clamped = Math.min(pos.current.x, maxX());
      if (clamped !== pos.current.x) {
        pos.current.x = clamped;
        controls.set({ x: clamped });
      }
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [controls, maxX]);

  const roll = async () => {
    if (rolling) return;
    setRolling(true);
    setDizzy(false);

    if (reduce) {
      // No rolling for reduced-motion users: a small, quick hop instead
      await controls.start({ y: [0, -12, 0], transition: { duration: 0.35 } });
      setRolling(false);
      return;
    }

    const limit = maxX();
    const from = pos.current.x;
    // Pick a spot at least a third of the track away so every click feels like a real roll
    let to = from;
    for (let i = 0; i < 8 && Math.abs(to - from) < Math.max(limit / 3, size); i++) {
      to = Math.random() * limit;
    }
    const distance = to - from;
    // Rolling without slipping: one full turn per circumference travelled
    const rotate = pos.current.rotate + (distance / (Math.PI * size)) * 360;
    const duration = Math.min(2.2, 0.7 + Math.abs(distance) / 600);

    setCheer(CHEERS[Math.floor(Math.random() * CHEERS.length)]);
    pos.current = { x: to, rotate };

    const rollTransition = { duration, ease: [0.25, 0.8, 0.35, 1] };
    await Promise.all([
      controls.start({ x: to, transition: rollTransition }),
      spin.start({ rotate, transition: rollTransition }),
    ]);
    // Little squash on landing
    await controls.start({
      scaleY: [1, 0.82, 1.06, 1],
      scaleX: [1, 1.12, 0.96, 1],
      transition: { duration: 0.45 },
    });

    setCheer(null);
    setRolling(false);
    if (Math.abs(distance) > limit * 0.6) {
      setDizzy(true);
      setTimeout(() => setDizzy(false), 1400);
    }
  };

  return (
    <motion.div
      className="fixed inset-bottom-safe z-40"
      style={{ left: MARGIN, width: size, height: size }}
      animate={controls}
      initial={{ x: 0 }}
    >
      {/* Speech bubble: lives outside the spinning element so it stays upright */}
      <AnimatePresence>
        {cheer && (
          <motion.span
            key={cheer}
            aria-hidden="true"
            className="absolute left-1/2 -top-9 whitespace-nowrap rounded-full bg-white px-3 py-1 text-xs font-bold text-brand-600 shadow-soft"
            initial={{ opacity: 0, y: 6, scale: 0.8, x: '-50%' }}
            animate={{ opacity: 1, y: 0, scale: 1, x: '-50%' }}
            exit={{ opacity: 0, y: -6, x: '-50%' }}
          >
            {cheer}
          </motion.span>
        )}
      </AnimatePresence>

      <motion.button
        type="button"
        onClick={roll}
        aria-label="Roll the panda"
        title="Click me!"
        className="block w-full h-full rounded-full cursor-pointer drop-shadow-md focus:outline-none focus-visible:ring-4 focus-visible:ring-gold/70"
        whileHover={rolling ? undefined : { rotate: [0, -8, 8, 0], transition: { duration: 0.5 } }}
        whileTap={rolling ? undefined : { scale: 0.92 }}
      >
        <motion.span className="block w-full h-full" animate={spin} initial={{ rotate: 0 }}>
          <span className={`block w-full h-full ${rolling ? '' : 'animate-float'}`} style={{ animationDuration: '3s' }}>
            <PandaBall dizzy={dizzy} />
          </span>
        </motion.span>
      </motion.button>
    </motion.div>
  );
}
