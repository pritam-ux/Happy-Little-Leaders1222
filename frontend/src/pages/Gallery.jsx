import { useCallback, useEffect, useId, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useAnimationControls, useReducedMotion } from 'framer-motion';
import { GALLERY_CATEGORIES, GALLERY_PHOTOS } from '../lib/images.js';
import { api, apiUrl } from '../api.js';
import { PLAY } from '../lib/palette.js';
import { Blob, Sparkle, GradientStripe } from '../components/Decor.jsx';

const CATEGORY_TONE = { All: 'tangerine', 'Rainy Day': 'sky', 'Flag Day': 'mint', 'Our Teachers': 'berry' };
const CATEGORY_ICON = { All: '✨', 'Rainy Day': '☔', 'Flag Day': '🎏', 'Our Teachers': '🍎' };
// Albums the school adds from the dashboard take the next colour in turn
const EXTRA_TONES = ['grape', 'sun', 'tangerine', 'sky', 'mint', 'berry'];
const toneOf = (c, all = []) => CATEGORY_TONE[c] || EXTRA_TONES[Math.max(0, all.indexOf(c) - GALLERY_CATEGORIES.length) % EXTRA_TONES.length];
const iconOf = (c) => CATEGORY_ICON[c] || '📷';

// Photos uploaded from the admin dashboard, shaped like the built-in ones.
// Numeric ids from 1000 keep the per-photo tilt and pin/tape choice stable.
function useUploadedPhotos() {
  const [photos, setPhotos] = useState([]);
  useEffect(() => {
    api('/photos')
      .then((list) =>
        setPhotos(
          [...list].reverse().map((p, i) => ({
            id: 1000 + i,
            src: apiUrl(p.src),
            category: p.category,
            label: p.label || p.category,
            tall: Boolean(p.width && p.height && p.height > p.width * 1.1),
          }))
        )
      )
      .catch(() => {}); // the built-in photos still show
  }, []);
  return photos;
}

const SPRING = { type: 'spring', stiffness: 260, damping: 26 };

// Each photo hangs at its own slight angle (stable per photo, -3.2° to 3.2°)
const tilt = (id) => (((id * 37) % 9) - 4) * 0.8;

// Pinboard card: drops in from above, snaps flat onto the board with a spring,
// and on leaving swings loose and falls away. `c` = { rot, delay, i, reduce }.
const PIN_CARD = {
  off: (c) => (c.reduce ? { opacity: 0 } : { opacity: 0, y: -110, scale: 1.14, rotate: c.rot * 4 }),
  on: (c) => ({
    opacity: 1,
    y: 0,
    scale: 1,
    rotate: c.rot,
    transition: c.reduce
      ? { duration: 0.2 }
      : { type: 'spring', stiffness: 520, damping: 22, mass: 0.8, delay: c.delay, opacity: { duration: 0.15, delay: c.delay } },
  }),
  gone: (c) =>
    c.reduce
      ? { opacity: 0, transition: { duration: 0.15 } }
      : {
          opacity: 0,
          y: 160,
          rotate: c.rot * 5 + (c.i % 2 ? 16 : -16),
          transition: { duration: 0.38, ease: [0.45, 0, 1, 1] },
        },
};

// The pin (or tape) presses in a beat after its photo lands
const PIN = {
  off: (c) => (c.reduce ? { opacity: 0 } : { opacity: 0, scale: 2.2, y: -10 }),
  on: (c) => ({
    opacity: 1,
    scale: 1,
    y: 0,
    transition: c.reduce ? { duration: 0.2 } : { type: 'spring', stiffness: 700, damping: 16, delay: c.delay + 0.22 },
  }),
  gone: { opacity: 0, scale: 0.4, transition: { duration: 0.12 } },
};

// Cork in a wooden frame
const BOARD_STYLE = {
  backgroundColor: '#E6C79C',
  backgroundImage:
    'radial-gradient(rgba(122, 74, 32, 0.22) 1px, transparent 1.5px), radial-gradient(rgba(255, 255, 255, 0.3) 1px, transparent 1.5px)',
  backgroundSize: '9px 9px, 13px 13px',
  backgroundPosition: '0 0, 4px 6px',
  boxShadow:
    'inset 0 3px 16px rgba(90, 50, 15, 0.35), 0 0 0 10px #B8814F, 0 0 0 12px #8F5A2E, 0 34px 60px -24px rgba(15, 45, 74, 0.5)',
};

export default function Gallery() {
  const uploaded = useUploadedPhotos();
  // Newest uploads first, then the school's own set
  const allPhotos = useMemo(() => [...[...uploaded].reverse(), ...GALLERY_PHOTOS], [uploaded]);
  const categories = useMemo(
    () => [...GALLERY_CATEGORIES, ...[...new Set(uploaded.map((p) => p.category))].filter((c) => !GALLERY_CATEGORIES.includes(c))],
    [uploaded]
  );
  const [category, setCategory] = useState('All');
  const [activeId, setActiveId] = useState(null);
  const tabId = useId();
  const reduce = useReducedMotion();
  const board = useAnimationControls();
  const firstRender = useRef(true);

  // The board gives a small thud as the new photos snap on
  useEffect(() => {
    if (firstRender.current) {
      firstRender.current = false;
      return;
    }
    if (reduce) return;
    board.start({ y: [0, 4, -1, 0], transition: { duration: 0.45, delay: 0.3, ease: 'easeOut' } });
  }, [category, reduce, board]);

  const photos = category === 'All' ? allPhotos : allPhotos.filter((p) => p.category === category);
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
            {categories.filter((c) => c !== 'All').map((c) => {
              const t = PLAY[toneOf(c, categories)];
              const n = allPhotos.filter((p) => p.category === c).length;
              return (
                <li key={c} className="rounded-3xl p-4 text-center" style={{ background: t.bg }}>
                  <div className="text-2xl" aria-hidden="true">{iconOf(c)}</div>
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
            {categories.map((c) => {
              const selected = c === category;
              const t = PLAY[toneOf(c, categories)];
              const count = c === 'All' ? allPhotos.length : allPhotos.filter((p) => p.category === c).length;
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
                    <span aria-hidden="true">{iconOf(c)}</span>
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

        {/* The pinboard: a cork board in a wooden frame. Changing the theme unpins every
            photo (they drop away) and snaps the new set onto the board, one by one. Cards
            are keyed by theme so even photos in both sets get re-pinned. */}
        <motion.div
          animate={board}
          className="relative rounded-[2rem] mx-3 sm:mx-3 p-4 pt-12 sm:p-8 sm:pt-14"
          style={BOARD_STYLE}
        >
          <div className="absolute top-3 left-1/2 -translate-x-1/2 z-10 whitespace-nowrap" aria-live="polite">
            <span className="inline-flex items-center gap-2 rounded-md bg-white px-3 py-1 font-display font-bold text-sm text-ink shadow-soft -rotate-1">
              <span aria-hidden="true">📌</span> {category === 'All' ? 'Everything' : category}
              <span className="font-sans text-xs font-bold rounded-full px-1.5 py-0.5" style={{ background: PLAY[toneOf(category, categories)].bg, color: PLAY[toneOf(category, categories)].deep }}>
                {photos.length}
              </span>
            </span>
          </div>

          <motion.div layout className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-6 sm:gap-x-6 sm:gap-y-8 grid-flow-dense">
            <AnimatePresence mode="popLayout">
              {photos.map((p, i) => {
                const t = PLAY[toneOf(p.category, categories)];
                const c = { rot: tilt(p.id), delay: Math.min(i * 0.045, 0.7), i, reduce };
                const taped = p.id % 3 === 0;
                return (
                  <motion.button
                    key={`${category}-${p.id}`}
                    layout
                    layoutId={`gallery-photo-${category}-${p.id}`}
                    custom={c}
                    variants={PIN_CARD}
                    initial="off"
                    animate="on"
                    exit="gone"
                    whileHover={reduce ? undefined : { rotate: 0, y: -8, scale: 1.04, zIndex: 5, transition: SPRING }}
                    whileTap={{ scale: 0.97 }}
                    transition={{ layout: SPRING }}
                    onClick={() => setActiveId(p.id)}
                    aria-label={`Open photo: ${p.label}`}
                    className={`group relative flex flex-col bg-white p-2 sm:p-2.5 pb-0 rounded-md text-left ${p.tall ? 'row-span-2' : ''}`}
                    style={{ boxShadow: '0 2px 3px rgba(60, 35, 10, 0.25), 0 14px 24px -12px rgba(60, 35, 10, 0.55)' }}
                    data-no-fx
                  >
                    {/* pin or tape, pressed in just after the photo lands */}
                    <span className="absolute -top-3 left-1/2 -ml-3 w-6 h-6 z-10 pointer-events-none" aria-hidden="true">
                      <motion.span custom={c} variants={PIN} className="block w-full h-full">
                        {taped ? (
                          <span
                            className="absolute left-1/2 top-1/2 w-16 h-5 -ml-8 -mt-2.5 rounded-sm"
                            style={{ background: `${t.solid}8C`, rotate: `${c.rot * -3}deg` }}
                          />
                        ) : (
                          <span
                            className="block w-6 h-6 rounded-full"
                            style={{
                              background: `radial-gradient(circle at 35% 30%, #fff 0 12%, ${t.solid} 38%, ${t.deep} 100%)`,
                              boxShadow: '0 3px 4px rgba(40, 20, 5, 0.45)',
                            }}
                          />
                        )}
                      </motion.span>
                    </span>

                    <span className={`relative block overflow-hidden rounded-sm bg-gold-100 ${p.tall ? 'aspect-[3/4]' : 'aspect-[4/3]'}`}>
                      <img
                        src={p.src}
                        alt={p.label}
                        loading="lazy"
                        decoding="async"
                        className={`absolute inset-0 h-full w-full object-cover transition-transform duration-700 group-hover:scale-110 ${p.tall ? 'object-[46%_50%]' : ''}`}
                      />
                    </span>
                    <span className={`flex items-center gap-1.5 px-1 py-2 sm:py-2.5 font-display font-bold text-xs sm:text-sm text-ink min-w-0 ${p.tall ? 'flex-1' : ''}`}>
                      <span aria-hidden="true">{iconOf(p.category)}</span>
                      <span className="truncate">{p.label}</span>
                    </span>
                  </motion.button>
                );
              })}
            </AnimatePresence>
          </motion.div>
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
                layoutId={`gallery-photo-${category}-${active.id}`}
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
