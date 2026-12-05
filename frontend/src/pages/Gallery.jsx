import { useCallback, useEffect, useId, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { GALLERY_CATEGORIES, GALLERY_PHOTOS } from '../lib/images.js';
import { PLAY } from '../lib/palette.js';
import { Blob, Sparkle, GradientStripe } from '../components/Decor.jsx';

const CATEGORY_TONE = { All: 'tangerine', 'Rainy Day': 'sky', 'Flag Day': 'mint', 'Our Teachers': 'berry' };
const CATEGORY_ICON = { All: '✨', 'Rainy Day': '☔', 'Flag Day': '🎏', 'Our Teachers': '🍎' };

const SPRING = { type: 'spring', stiffness: 260, damping: 26 };

export default function Gallery() {
  const [category, setCategory] = useState('All');
  const [activeId, setActiveId] = useState(null);
  const tabId = useId();

  const photos = category === 'All' ? GALLERY_PHOTOS : GALLERY_PHOTOS.filter((p) => p.category === category);
  const index = photos.findIndex((p) => p.id === activeId);
  const active = index >= 0 ? photos[index] : null;

  const close = useCallback(() => setActiveId(null), []);
  const step = useCallback(
    (dir) => {
      if (index < 0) return;
      setActiveId(photos[(index + dir + photos.length) % photos.length].id);
    },
    [index, photos]
  );

  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') close();
      if (e.key === 'ArrowRight') step(1);
      if (e.key === 'ArrowLeft') step(-1);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [active, close, step]);

  const surprise = () => {
    const pool = photos.filter((p) => p.id !== activeId);
    setActiveId(pool[Math.floor(Math.random() * pool.length)].id);
  };

  return (
    <>
      <GradientStripe />
      <section className="relative overflow-hidden bg-section-warm">
        <Blob tone="gold" size="w-80 h-80" className="-top-24 -right-16" />
        <Blob tone="brand" size="w-64 h-64" className="-bottom-24 -left-16" style={{ animationDelay: '-5s' }} />
        <div className="section py-10 sm:py-14 relative grid lg:grid-cols-[1.3fr_1fr] gap-8 items-end">
          <div>
            <span className="chip inline-flex items-center gap-2"><Sparkle size={12} /> Memories</span>
            <h1 className="heading text-3xl xs:text-4xl sm:text-5xl lg:text-6xl mt-4 leading-[1.05]">
              Smiles from <span className="gradient-text">our campuses</span>
            </h1>
            <p className="mt-4 text-ink/70 max-w-2xl text-lg">
              Real moments from our celebrations. Pick a theme, open any photo, or let us surprise you.
            </p>
          </div>
          <ul className="grid grid-cols-3 gap-3" aria-label="Gallery at a glance">
            {GALLERY_CATEGORIES.filter((c) => c !== 'All').map((c) => {
              const t = PLAY[CATEGORY_TONE[c]];
              const n = GALLERY_PHOTOS.filter((p) => p.category === c).length;
              return (
                <li key={c} className="rounded-3xl p-4 text-center" style={{ background: t.bg }}>
                  <div className="text-2xl" aria-hidden="true">{CATEGORY_ICON[c]}</div>
                  <div className="font-display font-extrabold text-3xl leading-none mt-1 tabular-nums" style={{ color: t.deep }}>{n}</div>
                  <div className="text-xs font-bold mt-1 text-ink/75">{c}</div>
                </li>
              );
            })}
          </ul>
        </div>
      </section>

      <section className="section pt-8 pb-16" data-no-reveal>
        <div className="mb-6 flex flex-wrap items-center gap-2">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Photo categories">
            {GALLERY_CATEGORIES.map((c) => {
              const selected = c === category;
              const t = PLAY[CATEGORY_TONE[c]];
              const count = c === 'All' ? GALLERY_PHOTOS.length : GALLERY_PHOTOS.filter((p) => p.category === c).length;
              return (
                <button
                  key={c}
                  role="tab"
                  aria-selected={selected}
                  onClick={() => setCategory(c)}
                  className="relative rounded-full px-4 py-2 font-display font-bold text-sm sm:text-base border-2 transition-colors"
                  style={{
                    borderColor: selected ? t.deep : 'rgba(15,45,74,0.12)',
                    color: selected ? '#fff' : '#0F2D4A',
                    background: selected ? 'transparent' : '#fff',
                  }}
                >
                  {selected && (
                    <motion.span
                      layoutId={`gallery-tab-${tabId}`}
                      className="absolute inset-0 rounded-full"
                      style={{ background: t.deep }}
                      transition={SPRING}
                    />
                  )}
                  <span className="relative inline-flex items-center gap-1.5">
                    <span aria-hidden="true">{CATEGORY_ICON[c]}</span>
                    {c}
                    <span
                      className="ml-0.5 font-sans text-xs font-bold rounded-full px-1.5 py-0.5"
                      style={{ background: selected ? 'rgba(255,255,255,0.22)' : t.bg, color: selected ? '#fff' : t.deep }}
                    >
                      {count}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
          <button
            type="button"
            onClick={surprise}
            className="sm:ml-auto inline-flex items-center gap-2 rounded-full px-4 py-2 font-display font-bold text-white shadow-soft"
            style={{ background: PLAY.grape.deep }}
          >
            <span aria-hidden="true">🎲</span> Surprise me
          </button>
        </div>

        <motion.div layout className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3 sm:gap-4 grid-flow-dense">
          <AnimatePresence mode="popLayout" initial={false}>
            {photos.map((p, i) => {
              const t = PLAY[CATEGORY_TONE[p.category]];
              return (
                <motion.button
                  key={p.id}
                  layout
                  layoutId={`gallery-photo-${p.id}`}
                  onClick={() => setActiveId(p.id)}
                  aria-label={`Open photo: ${p.label}`}
                  className={`group relative overflow-hidden rounded-3xl border-4 ${
                    p.tall ? 'row-span-2 aspect-[3/4] sm:aspect-auto' : 'aspect-[4/3]'
                  }`}
                  style={{ borderColor: t.bg, background: t.bg }}
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.8 }}
                  whileHover={{ y: -6, rotate: i % 2 ? 1.2 : -1.2 }}
                  whileTap={{ scale: 0.97 }}
                  transition={SPRING}
                  data-no-fx
                >
                  <img
                    src={p.src}
                    alt={p.label}
                    loading="lazy"
                    decoding="async"
                    className="absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110"
                  />
                  <span
                    aria-hidden="true"
                    className="absolute top-2 left-2 w-8 h-8 rounded-full grid place-items-center text-base bg-white/95 shadow-soft scale-0 group-hover:scale-100 group-focus-visible:scale-100 transition-transform duration-300"
                  >
                    {CATEGORY_ICON[p.category]}
                  </span>
                  <span
                    className="absolute inset-x-0 bottom-0 translate-y-full px-3 pb-3 pt-8 text-left font-display font-bold text-white transition-transform duration-300 group-hover:translate-y-0 group-focus-visible:translate-y-0"
                    style={{ background: `linear-gradient(to top, ${t.deep}F2, transparent)` }}
                  >
                    {p.label}
                  </span>
                </motion.button>
              );
            })}
          </AnimatePresence>
        </motion.div>
      </section>

      {createPortal(
        <AnimatePresence>
          {active && (
            <motion.div
              key="lightbox"
              className="fixed inset-0 z-[80] grid place-items-center p-3 sm:p-6"
              role="dialog"
              aria-modal="true"
              aria-label={active.label}
              data-no-reveal
              data-no-fx
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              <div className="absolute inset-0 bg-ink/85 backdrop-blur-sm" onClick={close} aria-hidden="true" />

              <motion.figure
                layoutId={`gallery-photo-${active.id}`}
                className="relative max-h-full overflow-hidden rounded-3xl bg-ink border-4 border-white"
                transition={SPRING}
                drag="x"
                dragConstraints={{ left: 0, right: 0 }}
                dragElastic={0.5}
                onDragEnd={(_, info) => {
                  if (info.offset.x < -80) step(1);
                  else if (info.offset.x > 80) step(-1);
                }}
              >
                <img
                  src={active.src}
                  alt={active.label}
                  draggable={false}
                  className="block max-h-[82vh] w-auto max-w-full object-contain"
                />
                <figcaption className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ink/90 to-transparent px-4 pb-3 pt-10 text-white">
                  <div className="font-display text-lg font-bold">{active.label}</div>
                  <div className="text-sm text-white/75">
                    {active.category}, photo {index + 1} of {photos.length}
                  </div>
                </figcaption>
              </motion.figure>

              <button
                onClick={close}
                aria-label="Close photo"
                className="absolute right-3 top-3 grid h-12 w-12 place-items-center rounded-full bg-gold text-2xl font-bold text-ink"
                style={{ boxShadow: '0 4px 0 #E5A800' }}
              >
                ×
              </button>
              <button
                onClick={() => step(-1)}
                aria-label="Previous photo"
                className="absolute left-2 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white text-2xl font-bold text-ink sm:left-5"
                style={{ boxShadow: '0 4px 0 #0F2D4A' }}
              >
                ‹
              </button>
              <button
                onClick={() => step(1)}
                aria-label="Next photo"
                className="absolute right-2 top-1/2 grid h-12 w-12 -translate-y-1/2 place-items-center rounded-full bg-white text-2xl font-bold text-ink sm:right-5"
                style={{ boxShadow: '0 4px 0 #0F2D4A' }}
              >
                ›
              </button>
            </motion.div>
          )}
        </AnimatePresence>,
        document.body
      )}
    </>
  );
}
