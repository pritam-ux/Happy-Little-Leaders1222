import { useLayoutEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';

const group = {
  hidden: {},
  show: { transition: { staggerChildren: 0.07 } },
};
const chip = {
  hidden: { opacity: 0, scale: 0.5, rotate: -8 },
  show: { opacity: 1, scale: 1, rotate: 0, transition: { type: 'spring', stiffness: 420, damping: 18 } },
};
const rise = {
  hidden: { opacity: 0, y: 18 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', bounce: 0.2, visualDuration: 0.5 } },
};
const stroke = {
  hidden: { pathLength: 0, opacity: 0 },
  show: { pathLength: 1, opacity: 1, transition: { duration: 0.7, ease: 'easeOut', delay: 0.25 } },
};

const SPRING = { type: 'spring', stiffness: 220, damping: 20 };
const BOUNCY = { type: 'spring', stiffness: 380, damping: 14 };
// How the heading's words arrive. One per section, matching the order of the
// card entrances in hooks/useScrollReveal.js. `mask` clips the word so it
// appears to rise out of (or drop into) its own line.
const WORD_STYLES = [
  { mask: true, hidden: { y: '110%', rotate: 6 }, show: { y: 0, rotate: 0, transition: SPRING } },
  { hidden: { opacity: 0, x: -48 }, show: { opacity: 1, x: 0, transition: SPRING } },
  { hidden: { opacity: 0, scale: 0 }, show: { opacity: 1, scale: 1, transition: BOUNCY } },
  { hidden: { opacity: 0, rotateX: -95, y: 14 }, show: { opacity: 1, rotateX: 0, y: 0, transition: SPRING } },
  { mask: true, hidden: { y: '-115%', rotate: -6 }, show: { y: 0, rotate: 0, transition: BOUNCY } },
  {
    hidden: { opacity: 0, filter: 'blur(12px)', scale: 1.25 },
    show: { opacity: 1, filter: 'blur(0px)', scale: 1, transition: { duration: 0.6, ease: [0.2, 0.8, 0.2, 1] } },
  },
];

export default function SectionTitle({ eyebrow, title, subtitle, center = false }) {
  const ref = useRef(null);
  const [style, setStyle] = useState(0);

  useLayoutEffect(() => {
    const section = ref.current?.closest('section');
    if (!section) return;
    const index = [...document.querySelectorAll('main section')].indexOf(section);
    if (index > 0) setStyle(index % WORD_STYLES.length);
  }, []);

  const words = typeof title === 'string' ? title.split(' ') : null;
  const word = WORD_STYLES[style];

  return (
    // Keyed by style: the entrance style is only known after mount (it depends on
    // which section this sits in), and a heading that switched styles in place
    // kept the first style's offset and tilt forever.
    <motion.div
      key={style}
      ref={ref}
      className={`mb-8 ${center ? 'text-center' : ''}`}
      variants={group}
      initial="hidden"
      whileInView="show"
      viewport={{ once: true, amount: 0.4 }}
      data-no-reveal
    >
      {eyebrow && (
        <div className={`mb-3 ${center ? 'flex justify-center' : ''}`}>
          <motion.span className="chip" variants={chip}>{eyebrow}</motion.span>
        </div>
      )}
      <h2
        className="heading text-3xl sm:text-4xl md:text-5xl"
        aria-label={words ? title : undefined}
        style={{ perspective: 700 }}
      >
        {words
          ? words.map((w, i) => (
              <span
                key={i}
                className={`inline-block align-bottom ${word.mask ? 'overflow-hidden pb-[0.12em] -mb-[0.12em]' : ''}`}
                aria-hidden="true"
              >
                <motion.span className="inline-block origin-bottom" variants={word}>
                  {w}
                  {i < words.length - 1 ? '\u00A0' : ''}
                </motion.span>
              </span>
            ))
          : <motion.span className="inline-block" variants={rise}>{title}</motion.span>}
      </h2>
      <svg
        viewBox="0 0 220 14"
        className={`mt-2 h-3.5 w-40 sm:w-52 ${center ? 'mx-auto' : ''}`}
        fill="none"
        aria-hidden="true"
      >
        <motion.path
          d="M4 9 C 30 2, 50 12, 76 7 S 122 2, 148 8 S 196 11, 216 5"
          stroke="#FFC21A"
          strokeWidth="6"
          strokeLinecap="round"
          variants={stroke}
        />
      </svg>
      {subtitle && (
        <motion.p className={`mt-4 text-ink/70 max-w-2xl text-lg ${center ? 'mx-auto' : ''}`} variants={rise}>
          {subtitle}
        </motion.p>
      )}
    </motion.div>
  );
}
