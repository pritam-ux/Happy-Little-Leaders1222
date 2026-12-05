import { motion } from 'framer-motion';

const RAYS = Array.from({ length: 28 }, (_, i) => {
  const angle = (i / 28) * Math.PI * 2;
  const long = i % 2 === 0;
  const r1 = 108;
  const r2 = long ? 196 : 156;
  return {
    x1: 200 + Math.cos(angle) * r1,
    y1: 200 + Math.sin(angle) * r1,
    x2: 200 + Math.cos(angle) * r2,
    y2: 200 + Math.sin(angle) * r2,
    long,
  };
});

export default function Sunburst({ className = '', style, delay = 0.2 }) {
  return (
    <motion.div
      aria-hidden="true"
      className={`pointer-events-none ${className}`}
      style={style}
      initial={{ scale: 0.3, opacity: 0 }}
      animate={{ scale: 1, opacity: 1 }}
      transition={{ type: 'spring', stiffness: 60, damping: 13, delay }}
    >
      <svg viewBox="0 0 400 400" className="h-full w-full animate-[spin_80s_linear_infinite]">
        <defs>
          <radialGradient id="sunburst-core" cx="50%" cy="45%" r="60%">
            <stop offset="0%" stopColor="#FFE27A" />
            <stop offset="100%" stopColor="#FFC21A" />
          </radialGradient>
        </defs>
        {RAYS.map((r, i) => (
          <motion.line
            key={i}
            x1={r.x1}
            y1={r.y1}
            x2={r.x2}
            y2={r.y2}
            stroke={r.long ? '#FF8F1F' : '#FFC21A'}
            strokeWidth={r.long ? 9 : 7}
            strokeLinecap="round"
            initial={{ pathLength: 0, opacity: 0 }}
            animate={{ pathLength: 1, opacity: 1 }}
            transition={{ duration: 0.5, ease: 'easeOut', delay: delay + 0.35 + i * 0.025 }}
          />
        ))}
        <circle cx="200" cy="200" r="96" fill="url(#sunburst-core)" />
      </svg>
    </motion.div>
  );
}
