import { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';

/* ---------- Tiny SVG critters (brand palette) ---------- */

function Butterfly() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
      <g className="critter-flap" style={{ transformOrigin: '32px 32px' }}>
        <path d="M32 30 C20 8, 2 12, 8 28 C12 38, 26 36, 32 32 Z" fill="#FF6A00" />
        <path d="M32 34 C22 38, 10 46, 18 54 C24 58, 30 46, 32 36 Z" fill="#FF8F1F" />
        <path d="M32 30 C44 8, 62 12, 56 28 C52 38, 38 36, 32 32 Z" fill="#F25C00" />
        <path d="M32 34 C42 38, 54 46, 46 54 C40 58, 34 46, 32 36 Z" fill="#FFB000" />
        <circle cx="16" cy="24" r="3" fill="#FFF8F0" opacity="0.8" />
        <circle cx="48" cy="24" r="3" fill="#FFF8F0" opacity="0.8" />
      </g>
      <rect x="30.5" y="22" width="3" height="22" rx="1.5" fill="#0F2D4A" />
      <path d="M31 22 Q27 14 24 13 M33 22 Q37 14 40 13" stroke="#0F2D4A" strokeWidth="1.5" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function Bee() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
      <g className="critter-buzz" style={{ transformOrigin: '30px 26px' }}>
        <ellipse cx="26" cy="20" rx="9" ry="12" fill="#BEE3F8" opacity="0.85" transform="rotate(-20 26 20)" />
        <ellipse cx="38" cy="20" rx="8" ry="11" fill="#BEE3F8" opacity="0.85" transform="rotate(20 38 20)" />
      </g>
      <ellipse cx="32" cy="38" rx="18" ry="13" fill="#FFC21A" />
      <path d="M26 26 Q24 38 26 50 M34 25 Q32 38 34 51" stroke="#0F2D4A" strokeWidth="4" fill="none" />
      <circle cx="46" cy="35" r="2.2" fill="#0F2D4A" />
      <path d="M43 41 Q46 43 49 41" stroke="#0F2D4A" strokeWidth="1.5" fill="none" strokeLinecap="round" />
      <path d="M14 38 L9 38" stroke="#0F2D4A" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

function Balloon({ color = '#FF6A00' }) {
  return (
    <svg viewBox="0 0 64 80" className="w-full h-full overflow-visible">
      <path d="M32 4 C50 4, 56 22, 50 36 C45 47, 36 52, 32 52 C28 52, 19 47, 14 36 C8 22, 14 4, 32 4 Z" fill={color} />
      <ellipse cx="23" cy="18" rx="4" ry="7" fill="#fff" opacity="0.45" transform="rotate(-20 23 18)" />
      <path d="M29 52 L35 52 L32 57 Z" fill={color} />
      <path d="M32 57 Q27 65 33 71 Q38 76 31 80" stroke="#0F2D4A" strokeWidth="1.2" fill="none" opacity="0.6" />
    </svg>
  );
}

function Bird() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
      <ellipse cx="30" cy="36" rx="17" ry="13" fill="#FFB000" />
      <circle cx="44" cy="26" r="9" fill="#FFB000" />
      <g className="critter-flap-y" style={{ transformOrigin: '28px 32px' }}>
        <path d="M20 32 C24 18, 34 16, 36 30 Z" fill="#B86A00" />
      </g>
      <path d="M52 25 L60 28 L52 30 Z" fill="#FFC21A" />
      <circle cx="46" cy="24" r="2" fill="#0F2D4A" />
      <path d="M13 34 L3 30 L6 38 Z" fill="#B86A00" />
      <circle cx="40" cy="30" r="2" fill="#FF9999" opacity="0.7" />
    </svg>
  );
}

function Ladybug() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
      <circle cx="32" cy="18" r="9" fill="#0F2D4A" />
      <circle cx="32" cy="38" r="20" fill="#FF6A00" />
      <path d="M32 18 L32 58" stroke="#0F2D4A" strokeWidth="2" />
      <circle cx="23" cy="32" r="4" fill="#0F2D4A" />
      <circle cx="41" cy="32" r="4" fill="#0F2D4A" />
      <circle cx="24" cy="46" r="3.5" fill="#0F2D4A" />
      <circle cx="40" cy="46" r="3.5" fill="#0F2D4A" />
      <circle cx="28" cy="15" r="2" fill="#fff" />
      <circle cx="36" cy="15" r="2" fill="#fff" />
    </svg>
  );
}

function Star() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
      <path d="M32 4 L39 23 L60 24 L44 37 L49 58 L32 46 L15 58 L20 37 L4 24 L25 23 Z" fill="#FFC21A" stroke="#E5A800" strokeWidth="2" strokeLinejoin="round" />
      <circle cx="26" cy="31" r="2" fill="#0F2D4A" />
      <circle cx="38" cy="31" r="2" fill="#0F2D4A" />
      <path d="M28 37 Q32 41 36 37" stroke="#0F2D4A" strokeWidth="1.6" fill="none" strokeLinecap="round" />
    </svg>
  );
}

/* ---- Newer friends: all drawn facing right; flipped when travelling left ---- */

function Fish() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
      <path d="M14 32 L2 20 L4 32 L2 44 Z" fill="#FF8F1F" />
      <ellipse cx="34" cy="32" rx="22" ry="15" fill="#FF8F1F" />
      <path d="M28 18 Q34 8 42 18 Z" fill="#E87400" />
      <path d="M26 24 Q30 32 26 40 M32 22 Q36 32 32 42" stroke="#FFC21A" strokeWidth="3" fill="none" strokeLinecap="round" />
      <circle cx="46" cy="28" r="4.5" fill="#fff" />
      <circle cx="47" cy="28" r="2.2" fill="#0F2D4A" />
      <path d="M52 37 Q55 38 56 36" stroke="#0F2D4A" strokeWidth="1.6" fill="none" strokeLinecap="round" />
      <circle cx="60" cy="22" r="2" fill="none" stroke="#BEE3F8" strokeWidth="1.5" />
      <circle cx="62" cy="14" r="1.4" fill="none" stroke="#BEE3F8" strokeWidth="1.2" />
    </svg>
  );
}

function Frog() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
      <ellipse cx="18" cy="54" rx="10" ry="5" fill="#B8860B" />
      <ellipse cx="46" cy="54" rx="10" ry="5" fill="#B8860B" />
      <ellipse cx="32" cy="40" rx="22" ry="17" fill="#FFD23F" />
      <ellipse cx="32" cy="46" rx="13" ry="9" fill="#E4F2D2" />
      <circle cx="21" cy="22" r="9" fill="#FFD23F" />
      <circle cx="43" cy="22" r="9" fill="#FFD23F" />
      <circle cx="21" cy="21" r="5.5" fill="#fff" />
      <circle cx="43" cy="21" r="5.5" fill="#fff" />
      <circle cx="22" cy="21" r="2.8" fill="#0F2D4A" />
      <circle cx="44" cy="21" r="2.8" fill="#0F2D4A" />
      <path d="M22 36 Q32 43 42 36" stroke="#0F2D4A" strokeWidth="2" fill="none" strokeLinecap="round" />
      <circle cx="16" cy="36" r="3" fill="#FF9999" opacity="0.6" />
      <circle cx="48" cy="36" r="3" fill="#FF9999" opacity="0.6" />
    </svg>
  );
}

function Bunny() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
      <ellipse cx="36" cy="10" rx="5" ry="13" fill="#fff" stroke="#E2D6FF" strokeWidth="2" transform="rotate(-12 36 10)" />
      <ellipse cx="46" cy="11" rx="5" ry="13" fill="#fff" stroke="#E2D6FF" strokeWidth="2" transform="rotate(14 46 11)" />
      <ellipse cx="36" cy="10" rx="2.2" ry="8" fill="#FFC1C1" transform="rotate(-12 36 10)" />
      <ellipse cx="46" cy="11" rx="2.2" ry="8" fill="#FFC1C1" transform="rotate(14 46 11)" />
      <ellipse cx="28" cy="44" rx="20" ry="15" fill="#fff" stroke="#E2D6FF" strokeWidth="2" />
      <circle cx="9" cy="42" r="6" fill="#fff" stroke="#E2D6FF" strokeWidth="2" />
      <circle cx="42" cy="32" r="13" fill="#fff" stroke="#E2D6FF" strokeWidth="2" />
      <circle cx="46" cy="29" r="2.4" fill="#0F2D4A" />
      <circle cx="54" cy="34" r="2" fill="#FF9999" />
      <path d="M50 38 Q52 40 54 38" stroke="#0F2D4A" strokeWidth="1.4" fill="none" strokeLinecap="round" />
      <ellipse cx="34" cy="58" rx="7" ry="3.5" fill="#fff" stroke="#E2D6FF" strokeWidth="2" />
    </svg>
  );
}

function Snail() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
      <path d="M4 56 Q30 60 54 56 Q60 54 58 46 Q56 40 50 42 L48 52 L8 52 Q2 53 4 56 Z" fill="#FFD6BA" />
      <path d="M52 42 L50 28 M56 43 L58 30" stroke="#FFD6BA" strokeWidth="3" strokeLinecap="round" />
      <circle cx="50" cy="27" r="3" fill="#0F2D4A" />
      <circle cx="58" cy="29" r="3" fill="#0F2D4A" />
      <circle cx="26" cy="36" r="17" fill="#F25C00" />
      <path d="M26 36 m0 -11 a11 11 0 1 1 -10 7 a7 7 0 1 1 9 6 a3 3 0 1 1 -2 -4" stroke="#E4E1FF" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M53 48 Q55 50 57 48" stroke="#0F2D4A" strokeWidth="1.4" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function Owl() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
      <g className="critter-flap" style={{ transformOrigin: '32px 34px' }}>
        <path d="M12 30 C2 34, 4 48, 14 50 Z" fill="#9E7B5B" />
        <path d="M52 30 C62 34, 60 48, 50 50 Z" fill="#9E7B5B" />
      </g>
      <path d="M16 14 L22 22 L14 24 Z M48 14 L42 22 L50 24 Z" fill="#B88E68" />
      <ellipse cx="32" cy="36" rx="19" ry="22" fill="#B88E68" />
      <ellipse cx="32" cy="44" rx="11" ry="12" fill="#FFE7A0" />
      <path d="M27 42 l2 2 l2 -2 M33 46 l2 2 l2 -2 M27 50 l2 2 l2 -2" stroke="#E5A800" strokeWidth="1.2" fill="none" />
      <circle cx="24" cy="28" r="7.5" fill="#fff" />
      <circle cx="40" cy="28" r="7.5" fill="#fff" />
      <circle cx="25" cy="28" r="3.6" fill="#0F2D4A" />
      <circle cx="41" cy="28" r="3.6" fill="#0F2D4A" />
      <path d="M30 33 L34 33 L32 38 Z" fill="#FF8F1F" />
    </svg>
  );
}

function Duck() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
      <path d="M22 58 l-4 4 h8 Z M34 58 l-4 4 h8 Z" fill="#FF8F1F" />
      <path d="M6 40 Q4 26 14 30 Q24 34 34 34 Q50 34 50 46 Q50 58 30 58 Q8 58 6 40 Z" fill="#FFC21A" />
      <path d="M20 42 Q28 38 36 44 Q28 50 20 42 Z" fill="#E5A800" />
      <circle cx="44" cy="22" r="12" fill="#FFC21A" />
      <path d="M54 22 L64 24 L54 28 Z" fill="#FF8F1F" />
      <circle cx="47" cy="19" r="2.4" fill="#0F2D4A" />
      <circle cx="44" cy="27" r="2.4" fill="#FF9999" opacity="0.6" />
      <path d="M42 10 Q44 4 48 8" stroke="#E5A800" strokeWidth="2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

function Rocket() {
  return (
    <svg viewBox="0 0 64 64" className="w-full h-full overflow-visible">
      <g className="critter-flame" style={{ transformOrigin: '32px 50px' }}>
        <path d="M26 50 Q32 66 38 50 Z" fill="#FF8F1F" />
        <path d="M29 50 Q32 60 35 50 Z" fill="#FFC21A" />
      </g>
      <path d="M20 40 L12 50 L22 48 Z M44 40 L52 50 L42 48 Z" fill="#FF6A00" />
      <path d="M32 2 C44 12, 46 30, 42 50 L22 50 C18 30, 20 12, 32 2 Z" fill="#FFFAF1" stroke="#0F2D4A" strokeWidth="2" />
      <path d="M24 12 Q32 4 40 12 Z" fill="#FF6A00" />
      <circle cx="32" cy="26" r="6" fill="#BEE3F8" stroke="#0F2D4A" strokeWidth="2" />
      <circle cx="30" cy="24" r="1.6" fill="#fff" />
    </svg>
  );
}

const BALLOON_COLORS = ['#FF6A00', '#F25C00', '#FFB000', '#FF8F1F', '#FFD23F'];

// How a critter moves while it travels (applied to an inner layer).
const IDLE = {
  flutter: { animate: { rotate: [-6, 6, -6] }, transition: { duration: 2.4, ease: 'easeInOut', repeat: Infinity } },
  spin: { animate: { rotate: [0, 360] }, transition: { duration: 6, ease: 'linear', repeat: Infinity } },
  swim: { animate: { rotate: [-7, 7, -7], y: [0, -4, 0] }, transition: { duration: 1.1, ease: 'easeInOut', repeat: Infinity } },
  hop: { animate: { y: [0, -26, 0], scaleY: [0.9, 1.05, 0.9] }, transition: { duration: 0.6, ease: 'easeInOut', repeat: Infinity, repeatDelay: 0.25 } },
  waddle: { animate: { rotate: [-9, 9, -9] }, transition: { duration: 0.7, ease: 'easeInOut', repeat: Infinity } },
  crawl: { animate: { scaleY: [1, 0.9, 1] }, transition: { duration: 1.4, ease: 'easeInOut', repeat: Infinity } },
  shake: { animate: { rotate: [-2, 2, -2] }, transition: { duration: 0.15, ease: 'linear', repeat: Infinity } },
};

// Each kind: how it travels.
//   across = flies/swims left↔right at a random height
//   up     = rises from the bottom
//   ground = walks/hops along the bottom edge of the screen
const KINDS = [
  { key: 'butterfly', render: () => <Butterfly />, dir: 'across', size: [34, 46], duration: [14, 20], wobble: 60, idle: 'flutter' },
  { key: 'bee', render: () => <Bee />, dir: 'across', size: [28, 38], duration: [10, 15], wobble: 35, idle: 'flutter' },
  { key: 'bird', render: () => <Bird />, dir: 'across', size: [34, 44], duration: [11, 16], wobble: 25, idle: 'flutter' },
  { key: 'ladybug', render: () => <Ladybug />, dir: 'across', size: [24, 32], duration: [16, 22], wobble: 45, idle: 'flutter' },
  { key: 'owl', render: () => <Owl />, dir: 'across', size: [36, 46], duration: [13, 18], wobble: 30, idle: 'flutter' },
  { key: 'fish', render: () => <Fish />, dir: 'across', size: [34, 44], duration: [12, 17], wobble: 40, idle: 'swim' },
  { key: 'balloon', render: (c) => <Balloon color={c.color} />, dir: 'up', size: [34, 46], duration: [16, 24], wobble: 40, idle: 'flutter' },
  { key: 'star', render: () => <Star />, dir: 'up', size: [26, 36], duration: [14, 20], wobble: 50, idle: 'spin' },
  { key: 'rocket', render: () => <Rocket />, dir: 'up', size: [36, 46], duration: [8, 11], wobble: 12, idle: 'shake' },
  { key: 'frog', render: () => <Frog />, dir: 'ground', size: [34, 42], duration: [11, 15], idle: 'hop' },
  { key: 'bunny', render: () => <Bunny />, dir: 'ground', size: [38, 46], duration: [9, 13], idle: 'hop' },
  { key: 'duck', render: () => <Duck />, dir: 'ground', size: [36, 44], duration: [14, 19], idle: 'waddle' },
  { key: 'snail', render: () => <Snail />, dir: 'ground', size: [30, 38], duration: [26, 34], idle: 'crawl' },
];

const rand = (min, max) => min + Math.random() * (max - min);
const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];

const FIRST_DELAY = [2000, 4500];
const NEXT_DELAY = [5000, 11000];
const maxOnScreen = () => (window.innerWidth < 640 ? 3 : 4);

let nextId = 0;

function makeCritter() {
  const kind = pick(KINDS);
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  // Smaller critters on phones
  const scale = vw < 640 ? 0.8 : 1;
  const size = Math.round(rand(...kind.size) * scale);
  const duration = rand(...kind.duration);
  const steps = 5;
  let x, y;
  const travel = (ltr) =>
    Array.from({ length: steps }, (_, i) => {
      const t = i / (steps - 1);
      return ltr ? -size - 20 + t * (vw + size + 40) : vw + 20 - t * (vw + size + 40);
    });

  if (kind.dir === 'ground') {
    const ltr = Math.random() < 0.5;
    x = travel(ltr);
    y = Array(steps).fill(vh - size - 6); // feet on the bottom edge
    return { id: nextId++, kind, size, duration, x, y, flip: !ltr };
  }

  if (kind.dir === 'across') {
    const ltr = Math.random() < 0.5;
    const baseY = rand(vh * 0.15, vh * 0.75);
    x = travel(ltr);
    y = Array.from({ length: steps }, (_, i) => baseY + (i % 2 ? -1 : 1) * rand(0.4, 1) * kind.wobble);
    return { id: nextId++, kind, size, duration, x, y, flip: !ltr, color: pick(BALLOON_COLORS) };
  }

  const baseX = rand(vw * 0.08, vw * 0.92 - size);
  y = Array.from({ length: steps }, (_, i) => {
    const t = i / (steps - 1);
    return vh + 20 - t * (vh + size * 2 + 40);
  });
  x = Array.from({ length: steps }, (_, i) => baseX + (i % 2 ? -1 : 1) * rand(0.4, 1) * kind.wobble);
  return { id: nextId++, kind, size, duration, x, y, flip: false, color: pick(BALLOON_COLORS) };
}

/**
 * Decorative layer: every few seconds a small critter or prop drifts
 * across the viewport. Purely visual — never intercepts clicks, hidden
 * from screen readers, and disabled for users who prefer reduced motion.
 */
export default function FloatingCritters() {
  const reduce = useReducedMotion();
  const [critters, setCritters] = useState([]);
  const timer = useRef();

  useEffect(() => {
    if (reduce) return undefined;

    const schedule = (range) => {
      timer.current = setTimeout(() => {
        // Don't pile up critters while the tab is in the background
        if (!document.hidden) {
          setCritters((list) => (list.length >= maxOnScreen() ? list : [...list, makeCritter()]));
        }
        schedule(NEXT_DELAY);
      }, rand(...range));
    };
    schedule(FIRST_DELAY);
    return () => clearTimeout(timer.current);
  }, [reduce]);

  const remove = (id) => setCritters((list) => list.filter((c) => c.id !== id));

  if (reduce) return null;

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-30 overflow-hidden">
      <AnimatePresence>
        {critters.map((c) => (
          <motion.div
            key={c.id}
            className="absolute left-0 top-0"
            style={{ width: c.size, height: c.size, willChange: 'transform' }}
            initial={{ x: c.x[0], y: c.y[0], opacity: 0 }}
            animate={{ x: c.x, y: c.y, opacity: [0, 0.95, 0.95, 0.95, 0] }}
            transition={{ duration: c.duration, ease: 'linear' }}
            onAnimationComplete={() => remove(c.id)}
          >
            <motion.div
              className="w-full h-full drop-shadow-sm"
              style={{ scaleX: c.flip ? -1 : 1, originY: c.kind.dir === 'ground' ? 1 : 0.5 }}
              animate={IDLE[c.kind.idle].animate}
              transition={IDLE[c.kind.idle].transition}
            >
              {c.kind.render(c)}
            </motion.div>
          </motion.div>
        ))}
      </AnimatePresence>
    </div>
  );
}
