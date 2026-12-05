import { useEffect, useId, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import SmartImage from './SmartImage.jsx';

const WIPE = [0.76, 0, 0.24, 1];

export default function HeroCarousel({ slides, interval = 4500 }) {
  const [i, setI] = useState(0);
  const dotId = useId();

  useEffect(() => {
    const id = setInterval(() => setI((v) => (v + 1) % slides.length), interval);
    return () => clearInterval(id);
  }, [slides.length, interval, i]);

  const s = slides[i];

  return (
    <div
      className="relative aspect-[4/5] sm:aspect-[5/4] rounded-[2rem] sm:rounded-[2.5rem] bg-white p-2 sm:p-3 rotate-1 sm:rotate-2 border-2 border-ink/10"
      style={{ boxShadow: '0 10px 0 #FFC21A, 0 40px 60px -30px rgba(15, 45, 74, 0.5)' }}
      data-no-reveal
      data-no-fx
    >
      <div className="relative w-full h-full rounded-[1.6rem] sm:rounded-[2rem] overflow-hidden bg-gold-100">
        <AnimatePresence initial={false}>
          <motion.div
            key={s.src}
            className="absolute inset-0"
            initial={{ clipPath: 'circle(0% at 50% 100%)' }}
            animate={{ clipPath: 'circle(150% at 50% 100%)' }}
            exit={{ opacity: 0.99 }}
            transition={{ duration: 0.9, ease: WIPE }}
          >
            <motion.div
              className="h-full w-full"
              initial={{ scale: 1.25 }}
              animate={{ scale: 1.05 }}
              transition={{ duration: interval / 1000 + 1, ease: 'linear' }}
            >
              <SmartImage src={s.src} alt={s.caption} wrapClassName="w-full h-full" />
            </motion.div>
            <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/80 to-transparent text-white p-4 sm:p-5">
              <div className="overflow-hidden">
                <motion.div
                  className="text-xl sm:text-2xl font-display font-extrabold leading-tight"
                  initial={{ y: '110%' }}
                  animate={{ y: 0 }}
                  transition={{ type: 'spring', stiffness: 200, damping: 22, delay: 0.45 }}
                >
                  {s.caption}
                </motion.div>
              </div>
            </div>
          </motion.div>
        </AnimatePresence>

        {/* Dots sit left on phones: the rating badge overlays the top-right corner there */}
        <div className="absolute top-3 left-3 sm:left-auto sm:right-3 z-10 flex gap-1.5 rounded-full bg-ink/35 p-1.5 backdrop-blur-sm">
          {slides.map((slide, idx) => (
            <button
              key={slide.src}
              onClick={() => setI(idx)}
              aria-label={`Slide ${idx + 1}`}
              aria-current={idx === i || undefined}
              className={`relative h-2.5 rounded-full transition-[width] duration-300 ${idx === i ? 'w-7' : 'w-2.5 bg-white/70'}`}
            >
              {idx === i && (
                <motion.span
                  layoutId={`hero-dot-${dotId}`}
                  className="absolute inset-0 rounded-full bg-gold"
                  transition={{ type: 'spring', stiffness: 400, damping: 30 }}
                />
              )}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
