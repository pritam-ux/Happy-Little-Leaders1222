import { motion, useScroll, useSpring, useTransform, useVelocity } from 'framer-motion';

function Sun() {
  return (
    <svg viewBox="0 0 24 24" className="h-5 w-5 flex-shrink-0 text-gold" fill="currentColor" aria-hidden="true">
      <circle cx="12" cy="12" r="5" />
      <g stroke="currentColor" strokeWidth="2.2" strokeLinecap="round">
        <path d="M12 1.5v3M12 19.5v3M1.5 12h3M19.5 12h3M4.6 4.6l2.1 2.1M17.3 17.3l2.1 2.1M4.6 19.4l2.1-2.1M17.3 6.7l2.1-2.1" />
      </g>
    </svg>
  );
}

export default function Ticker({ items }) {
  const { scrollY } = useScroll();
  const velocity = useSpring(useVelocity(scrollY), { stiffness: 200, damping: 40 });
  const skewX = useTransform(velocity, [-2500, 2500], [10, -10], { clamp: true });

  const row = (hidden) => (
    <ul className="flex flex-shrink-0 items-center gap-8 pr-8" aria-hidden={hidden || undefined}>
      {items.map((item) => (
        <li key={item} className="flex items-center gap-8 whitespace-nowrap font-display text-lg font-bold text-white sm:text-xl">
          {item}
          <Sun />
        </li>
      ))}
    </ul>
  );

  return (
    <div className="relative z-10 -my-3 overflow-hidden bg-ink py-3 -rotate-1 scale-x-105" data-no-reveal data-no-fx>
      <motion.div style={{ skewX }}>
        <div className="flex w-max animate-marquee hover:[animation-play-state:paused]">
          {row(false)}
          {row(true)}
        </div>
      </motion.div>
    </div>
  );
}
