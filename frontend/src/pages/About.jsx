import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { AnimatePresence, motion, useInView, useReducedMotion } from 'framer-motion';
import SectionTitle from '../components/SectionTitle.jsx';
import { Blob, Sparkle, GradientStripe } from '../components/Decor.jsx';
import { ABOUT_IMAGES } from '../lib/images.js';
import { PLAY, scrollToId } from '../lib/palette.js';

/* ------------------------------------------------------------------ data */

const PEEKS = [
  { id: 'day', label: 'Peek into our day', icon: '☀️', tone: 'sun' },
  { id: 'believe', label: 'What we believe', icon: '💡', tone: 'sky' },
  { id: 'why', label: 'Why families choose us', icon: '💛', tone: 'berry' },
];

const POLAROIDS = [
  { src: ABOUT_IMAGES.collage[0], caption: 'Rainy Day 🌧️', rotate: -7, x: '0%', y: '8%', z: 1 },
  { src: ABOUT_IMAGES.collage[1], caption: 'Our teachers', rotate: 5, x: '38%', y: '0%', z: 2 },
  { src: ABOUT_IMAGES.collage[2], caption: 'Flag Day 🎏', rotate: -2, x: '18%', y: '44%', z: 3 },
];

const MOMENTS = [
  {
    key: 'hello', label: 'Hello circle', icon: '👋', tone: 'sun', tag: 'Belonging',
    title: 'The day opens in a circle',
    body: 'Good-mornings, the weather, the date, and a quick check on how everyone is feeling. Small rituals that make a new place feel like home.',
  },
  {
    key: 'discover', label: 'Discovery time', icon: '🔍', tone: 'sky', tag: 'Thinking',
    title: 'Hands-on learning, theme by theme',
    body: 'Counting, sorting, sounds and shapes, learned with blocks, beads and real objects, so ideas stick because little hands built them.',
  },
  {
    key: 'stories', label: 'Stories & rhymes', icon: '📖', tone: 'grape', tag: 'Language',
    title: 'Words come alive',
    body: 'Read-alouds, rhymes and show-and-tell grow vocabulary, and the confidence to speak up in front of friends.',
  },
  {
    key: 'outdoor', label: 'Outdoor play', icon: '🌳', tone: 'mint', tag: 'Movement',
    title: 'Fresh air, big movements',
    body: 'Running, balancing and garden play build strong bodies, and the patience to wait for a turn.',
  },
  {
    key: 'create', label: 'Music & art', icon: '🎹', tone: 'berry', tag: 'Expression',
    title: 'Play, sing, paint, dance',
    body: "Little keyboards, drums, songs, colours and crafts give every child a way to say what they can't yet put into words.",
  },
  {
    key: 'celebrate', label: 'Celebrations', icon: '🎉', tone: 'tangerine', tag: 'Community',
    title: "Days they'll talk about at dinner",
    body: 'Festivals and theme days like Flag Day and Rainy Day bring the whole school together.',
  },
];

const BELIEFS = [
  {
    icon: '🧩', title: 'Play-based', tone: 'sky',
    teaser: 'Why do we let them make a mess?',
    body: 'Sensory play, role play and open-ended exploration are how young brains practise problem-solving. The mess is the lesson.',
    looks: 'Sand trays, pretend shops, block towers',
  },
  {
    icon: '🎨', title: 'Creative', tone: 'berry',
    teaser: "What's a song got to do with maths?",
    body: 'Art, music and storytelling make every day memorable. Rhythm builds counting; drawing builds the grip for writing.',
    looks: 'Clapping games, finger painting, story time',
  },
  {
    icon: '💛', title: 'Inclusive', tone: 'mint',
    teaser: 'What makes a child feel they belong?',
    body: 'Every child is celebrated for who they are. No labels, no comparisons, just teachers who meet each child where they are.',
    looks: 'Name songs, buddy pairs, every voice heard',
  },
];

const REASONS = [
  { icon: '🎯', title: 'Tailored curriculum', body: 'Age-appropriate programs designed by early-childhood experts, from Playgroup through UKG.', tone: 'tangerine', wide: true },
  { icon: '🤗', title: 'Loving environment', body: 'Small class sizes mean every child gets real attention.', tone: 'berry' },
  { icon: '🌱', title: 'Holistic growth', body: 'Cognitive, emotional, social and physical development together.', tone: 'mint' },
  { icon: '🎶', title: 'Music & movement', body: 'Daily music, dance and storytelling to spark imagination, and to burn off a little energy too.', tone: 'grape', wide: true },
  { icon: '🧠', title: 'Mindful discipline', body: 'Positive guidance, not punishment, shapes confident kids who understand why rules matter.', tone: 'sky', wide: true },
  { icon: '👨‍👩‍👧', title: 'Family partnership', body: 'Parents are partners: frequent updates and open communication.', tone: 'sun' },
];

/* ------------------------------------------------------------ components */

function PhotoCollage() {
  return (
    <motion.div
      className="relative mx-auto w-full max-w-md aspect-square"
      initial="rest"
      animate="rest"
      whileHover="spread"
      aria-label="Moments from Happy Little Leaders"
      role="img"
    >
      {POLAROIDS.map((p, i) => (
        <motion.figure
          key={p.src}
          className="absolute w-[58%] bg-white p-2.5 pb-9 rounded-xl shadow-premium"
          style={{ left: p.x, top: p.y, zIndex: p.z }}
          variants={{
            rest: { rotate: p.rotate, x: 0, y: 0 },
            spread: { rotate: p.rotate * 1.6, x: (i - 1) * 22, y: i === 2 ? 18 : -10 },
          }}
          initial={{ opacity: 0, y: 40, rotate: 0 }}
          animate={{ opacity: 1, y: 0, rotate: p.rotate }}
          transition={{ type: 'spring', stiffness: 160, damping: 18, delay: 0.15 + i * 0.12 }}
          data-no-fx
        >
          <img src={p.src} alt="" className="w-full aspect-[4/3] object-cover rounded-md" />
          <figcaption className="absolute bottom-2 inset-x-0 text-center font-display font-bold text-sm text-ink/80">
            {p.caption}
          </figcaption>
        </motion.figure>
      ))}
      {/* tape strips and a sticker, for the scrapbook feel */}
      <span aria-hidden="true" className="absolute z-10 left-[20%] top-[5%] w-16 h-5 rotate-[-20deg] rounded-sm bg-gold/70" />
      <span aria-hidden="true" className="absolute z-10 right-[8%] top-[-2%] w-14 h-5 rotate-[18deg] rounded-sm" style={{ background: `${PLAY.sky.solid}99` }} />
      <motion.span
        aria-hidden="true"
        className="absolute z-20 -right-2 bottom-[10%] w-24 h-24 rounded-full grid place-items-center text-center text-white font-display font-extrabold leading-tight text-sm shadow-pop"
        style={{ background: PLAY.berry.deep }}
        animate={{ rotate: [0, 8, 0] }}
        transition={{ duration: 4, repeat: Infinity, ease: 'easeInOut' }}
      >
        Born<br />to Win!
      </motion.span>
    </motion.div>
  );
}

function DayTour() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();
  const ref = useRef(null);
  const inView = useInView(ref, { amount: 0.4 });
  const autoplay = !paused && !reduce && inView;
  const m = MOMENTS[active];
  const c = PLAY[m.tone];

  useEffect(() => {
    if (!autoplay) return undefined;
    const t = setTimeout(() => setActive((a) => (a + 1) % MOMENTS.length), 5000);
    return () => clearTimeout(t);
  }, [autoplay, active]);

  const pick = (i) => {
    setActive(i);
    setPaused(true);
  };

  return (
    <div ref={ref} className="grid lg:grid-cols-[minmax(0,5fr)_minmax(0,7fr)] gap-6 lg:gap-10 items-start">
      <div role="tablist" aria-label="Moments in a typical day" className="flex lg:flex-col gap-2 overflow-x-auto no-scrollbar -mx-4 px-4 lg:mx-0 lg:px-0 pb-1">
        {MOMENTS.map((mo, i) => {
          const on = i === active;
          const tone = PLAY[mo.tone];
          return (
            <button
              key={mo.key}
              role="tab"
              type="button"
              id={`moment-tab-${mo.key}`}
              aria-selected={on}
              aria-controls="moment-panel"
              onClick={() => pick(i)}
              data-no-fx
              className={`relative shrink-0 overflow-hidden flex items-center gap-3 rounded-2xl px-4 py-3 text-left font-display font-bold transition-all duration-300 ${on ? 'shadow-soft' : 'hover:bg-white/70'}`}
              style={{ background: on ? tone.bg : 'transparent', color: on ? tone.deep : '#0F2D4A' }}
            >
              <span
                className="w-10 h-10 shrink-0 rounded-xl grid place-items-center text-xl transition-transform duration-300"
                style={{ background: on ? '#fff' : tone.bg, transform: on ? 'rotate(-8deg) scale(1.08)' : 'none' }}
              >
                {mo.icon}
              </span>
              <span className="whitespace-nowrap">{mo.label}</span>
              <span className="hidden lg:inline ml-auto text-xs font-sans font-semibold opacity-80">
                {String(i + 1).padStart(2, '0')}
              </span>
              {on && autoplay && (
                <motion.span
                  key={`bar-${active}`}
                  aria-hidden="true"
                  className="absolute left-0 bottom-0 h-1 rounded-full"
                  style={{ background: tone.solid }}
                  initial={{ width: '0%' }}
                  animate={{ width: '100%' }}
                  transition={{ duration: 5, ease: 'linear' }}
                />
              )}
            </button>
          );
        })}
        {paused && !reduce && (
          <button
            type="button"
            onClick={() => setPaused(false)}
            className="hidden lg:inline-flex mt-2 self-start text-sm font-semibold text-ink/60 hover:text-brand-700 px-4"
          >
            ▶ Resume the tour
          </button>
        )}
      </div>

      <div
        id="moment-panel"
        role="tabpanel"
        aria-labelledby={`moment-tab-${m.key}`}
        className="relative rounded-4xl overflow-hidden shadow-premium bg-ink aspect-[4/5] sm:aspect-[4/3]"
        data-no-fx
      >
        <AnimatePresence initial={false} mode="popLayout">
          <motion.img
            key={m.key}
            src={ABOUT_IMAGES.day[m.key]}
            alt=""
            className="absolute inset-0 w-full h-full object-cover"
            initial={{ opacity: 0, scale: 1.12 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.7, ease: [0.2, 0.8, 0.2, 1] }}
          />
        </AnimatePresence>
        <div aria-hidden="true" className="absolute inset-0 bg-gradient-to-t from-ink/70 via-ink/10 to-transparent" />
        <span className="absolute top-4 right-4 px-3 py-1 rounded-full bg-white/90 text-ink text-xs font-bold tabular-nums">
          {String(active + 1).padStart(2, '0')} / {String(MOMENTS.length).padStart(2, '0')}
        </span>
        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={m.key}
            className="absolute left-3 right-3 bottom-3 sm:left-5 sm:right-auto sm:bottom-5 sm:max-w-md rounded-3xl p-5 sm:p-6 bg-white/95 backdrop-blur"
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: 12 }}
            transition={{ type: 'spring', stiffness: 260, damping: 24 }}
          >
            <span
              className="inline-block text-[11px] font-bold uppercase tracking-wider px-2.5 py-1 rounded-full"
              style={{ background: c.bg, color: c.deep }}
            >
              {m.tag}
            </span>
            <h3 className="font-display font-extrabold text-xl sm:text-2xl mt-2 text-ink">{m.title}</h3>
            <p className="mt-2 text-ink/75 text-sm sm:text-base">{m.body}</p>
            <div aria-hidden="true" className="mt-4 h-1.5 w-14 rounded-full" style={{ background: c.solid }} />
          </motion.div>
        </AnimatePresence>
      </div>
    </div>
  );
}

function BeliefCard({ b }) {
  const [flipped, setFlipped] = useState(false);
  const c = PLAY[b.tone];
  return (
    <button
      type="button"
      onClick={() => setFlipped((f) => !f)}
      aria-pressed={flipped}
      aria-label={`${b.title}: ${b.teaser} ${flipped ? b.body : 'Tap to find out.'}`}
      className={`flip-card block w-full h-80 text-left rounded-4xl focus:outline-none focus-visible:ring-4 focus-visible:ring-brand/40 ${flipped ? 'is-flipped' : ''}`}
      data-no-fx
    >
      <span className="flip-inner">
        <span className="flip-face flex flex-col p-7 shadow-soft" style={{ background: c.bg }}>
          <span className="w-16 h-16 rounded-2xl grid place-items-center text-4xl bg-white shadow-soft -rotate-6">{b.icon}</span>
          <span className="mt-6 font-display font-extrabold text-3xl" style={{ color: c.deep }}>{b.title}</span>
          <span className="mt-2 text-lg text-ink/80 font-semibold leading-snug">{b.teaser}</span>
          <span className="mt-auto inline-flex items-center gap-2 text-sm font-bold" style={{ color: c.deep }}>
            <span className="flip-hint w-7 h-7 rounded-full grid place-items-center text-white" style={{ background: c.solid }}>↻</span>
            Tap to find out
          </span>
          <span aria-hidden="true" className="absolute -right-6 -bottom-6 w-32 h-32 rounded-full opacity-30" style={{ background: c.solid }} />
        </span>
        <span className="flip-face flip-back flex flex-col p-7 text-white shadow-premium" style={{ background: c.deep }}>
          <span className="text-xs font-bold uppercase tracking-wider opacity-80">{b.icon} {b.title}</span>
          <span className="mt-3 text-lg leading-relaxed font-semibold">{b.body}</span>
          <span className="mt-auto pt-4 border-t border-white/25 text-sm">
            <span className="opacity-75">Looks like: </span>
            <span className="font-bold">{b.looks}</span>
          </span>
        </span>
      </span>
    </button>
  );
}

/* ------------------------------------------------------------------ page */

export default function About() {
  return (
    <>
      <GradientStripe />

      {/* Hero: who we are, at a glance, with a way into each section */}
      <section className="relative overflow-hidden bg-section-warm">
        <Blob tone="brand" size="w-80 h-80" className="-top-20 -left-20" />
        <Blob tone="gold" size="w-72 h-72" className="-bottom-10 right-1/3" style={{ animationDelay: '-4s' }} />
        <div className="section py-10 sm:py-16 relative grid lg:grid-cols-2 gap-10 lg:gap-14 items-center">
          <div>
            <span className="chip-teal inline-flex items-center gap-2"><Sparkle size={12} /> About Happy Little Leaders</span>
            <h1 className="heading text-3xl xs:text-4xl sm:text-5xl lg:text-6xl mt-4 leading-[1.05]">
              <span className="gradient-text">Born to Win</span>
              <br />every child, every day
            </h1>
            <p className="mt-5 text-lg text-ink/70 max-w-xl">
              Happy Little Leaders is a premium preschool with two campuses in Hyderabad, nurturing curious,
              confident and kind little humans through joyful, play-based learning.
            </p>

            <ul className="mt-6 flex flex-wrap gap-2" aria-label="At a glance">
              {[
                ['📍', '2 campuses in Hyderabad', 'tangerine'],
                ['🧒', 'Ages 1.5 to 5.5', 'sky'],
                ['🎒', 'Playgroup → UKG', 'mint'],
              ].map(([icon, text, tone]) => (
                <li
                  key={text}
                  className="inline-flex items-center gap-2 rounded-full px-3.5 py-1.5 text-sm font-bold"
                  style={{ background: PLAY[tone].bg, color: PLAY[tone].deep }}
                >
                  <span aria-hidden="true">{icon}</span>{text}
                </li>
              ))}
            </ul>

            <div className="mt-8">
              <p className="text-xs font-bold uppercase tracking-wider text-ink/70 mb-3">Where would you like to start?</p>
              <div className="flex flex-wrap gap-3">
                {PEEKS.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => scrollToId(p.id)}
                    className="group inline-flex items-center gap-2 rounded-2xl bg-white pl-2 pr-4 py-2 font-display font-bold text-ink shadow-soft ring-1 ring-ink/5"
                  >
                    <span className="w-8 h-8 rounded-xl grid place-items-center" style={{ background: PLAY[p.tone].bg }}>{p.icon}</span>
                    {p.label}
                    <span aria-hidden="true" className="transition-transform group-hover:translate-y-0.5" style={{ color: PLAY[p.tone].solid }}>↓</span>
                  </button>
                ))}
              </div>
            </div>
          </div>
          <PhotoCollage />
        </div>
      </section>

      {/* A day at HLL: what parents most want to picture */}
      <section id="day" className="relative overflow-hidden bg-section-cream scroll-mt-24">
        <Blob tone="gold" size="w-72 h-72" className="-top-16 -right-16" />
        <div className="section py-10 sm:py-16 relative">
          <SectionTitle
            eyebrow="A typical day"
            title="What does your child actually do all day?"
            subtitle="It's the question every parent asks. Take the tour, or tap any moment to jump ahead."
          />
          <DayTour />
        </div>
      </section>

      {/* Vision & mission, on the logo's navy so it reads as the school's promise */}
      <section className="relative overflow-hidden" style={{ background: '#0F2D4A' }}>
        <div
          aria-hidden="true"
          className="pointer-events-none select-none absolute inset-x-0 top-1/2 -translate-y-1/2 text-center font-display font-extrabold leading-none whitespace-nowrap text-[11vw] text-transparent opacity-[0.07]"
          style={{ WebkitTextStroke: '2px #FFC21A' }}
        >
          BORN TO WIN
        </div>
        <div aria-hidden="true" className="absolute -top-24 -left-24 w-80 h-80 rounded-full blur-3xl opacity-30" style={{ background: '#FF6A00' }} />
        <div aria-hidden="true" className="absolute -bottom-24 -right-24 w-80 h-80 rounded-full blur-3xl opacity-25" style={{ background: PLAY.grape.solid }} />
        <div className="section py-12 sm:py-20 relative grid md:grid-cols-2 gap-6">
          {[
            {
              label: 'Our vision',
              accent: '#FFC21A',
              text: (
                <>To raise a generation of kind, curious and confident children: leaders who believe they are{' '}
                  <span className="text-gold">Born to Win</span>, and who treat the world with empathy and wonder.</>
              ),
            },
            {
              label: 'Our mission',
              accent: '#FF8F1F',
              text: (
                <>To create a safe, joyful and stimulating environment where every child can play, learn and grow{' '}
                  <span style={{ color: '#FFAA57' }}>at their own pace</span>, supported by qualified teachers and a thoughtful, modern curriculum.</>
              ),
            },
          ].map((v) => (
            <article key={v.label} className="relative rounded-4xl p-7 sm:p-9 bg-white/[0.06] ring-1 ring-white/10 backdrop-blur-sm text-white">
              <span aria-hidden="true" className="absolute top-4 right-6 font-display text-8xl leading-none opacity-20" style={{ color: v.accent }}>”</span>
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="h-1.5 w-10 rounded-full" style={{ background: v.accent }} />
                <h2 className="text-sm font-bold uppercase tracking-[0.2em]" style={{ color: v.accent }}>{v.label}</h2>
              </div>
              <p className="mt-5 font-display text-xl sm:text-2xl leading-snug text-white/90">{v.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Teaching philosophy as questions parents wonder about */}
      <section id="believe" className="relative overflow-hidden bg-section-cool scroll-mt-24">
        <Blob tone="teal" size="w-72 h-72" className="-top-10 -left-20" />
        <div className="section py-10 sm:py-16 relative">
          <SectionTitle
            eyebrow="Teaching philosophy"
            title="Play first. Learning follows."
            subtitle="Three questions parents often ask us. Tap a card to see our answer."
          />
          <div className="grid md:grid-cols-3 gap-6">
            {BELIEFS.map((b) => <BeliefCard key={b.title} b={b} />)}
          </div>
        </div>
      </section>

      {/* Reasons, as a colourful bento grid */}
      <section id="why" className="relative overflow-hidden bg-section-warm scroll-mt-24">
        <div className="section py-10 sm:py-16 relative">
          <SectionTitle eyebrow="Why choose us" title="Reasons families love HLL" center />
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {REASONS.map((r, i) => {
              const c = PLAY[r.tone];
              return (
                <div
                  key={r.title}
                  className={`group relative overflow-hidden rounded-4xl p-6 sm:p-7 hover-lift ${r.wide ? 'lg:col-span-2' : ''}`}
                  style={{ background: c.bg }}
                >
                  <span
                    aria-hidden="true"
                    className="absolute -top-3 right-4 font-display font-extrabold text-7xl sm:text-8xl leading-none opacity-15 transition-transform duration-500 group-hover:-translate-y-1 group-hover:scale-110"
                    style={{ color: c.solid }}
                  >
                    {String(i + 1).padStart(2, '0')}
                  </span>
                  <div className={`relative ${r.wide ? 'lg:flex lg:items-center lg:gap-6' : ''}`}>
                    <span className="w-14 h-14 shrink-0 rounded-2xl grid place-items-center text-3xl bg-white shadow-soft transition-transform duration-300 group-hover:-rotate-6">
                      {r.icon}
                    </span>
                    <div className={r.wide ? 'mt-4 lg:mt-0' : 'mt-4'}>
                      <h3 className="font-display font-extrabold text-xl" style={{ color: c.deep }}>{r.title}</h3>
                      <p className="text-ink/75 mt-1.5 max-w-lg">{r.body}</p>
                    </div>
                  </div>
                  <span aria-hidden="true" className="absolute left-0 bottom-0 h-1.5 w-0 group-hover:w-full transition-all duration-500" style={{ background: c.solid }} />
                </div>
              );
            })}
          </div>

          <div
            className="mt-10 relative overflow-hidden rounded-4xl p-7 sm:p-10 text-white flex flex-col md:flex-row md:items-center gap-6 justify-between"
            style={{ background: 'linear-gradient(120deg, #FF6A00 0%, #F25C00 45%, #A82257 100%)' }}
          >
            <Sparkle size={22} className="absolute top-5 right-1/3 text-gold animate-sparkle" />
            <div>
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl">Curious how it feels in person?</h2>
              <p className="mt-2 text-white/85 max-w-xl">
                Photos only tell half the story. Walk through our classrooms, meet the teachers and see the smiles yourself.
              </p>
            </div>
            <div className="flex flex-wrap gap-3 shrink-0">
              <Link to="/admissions#slot-booking" className="btn bg-white text-brand-700 hover:bg-cream shadow-soft">
                Book a campus visit
              </Link>
              <Link to="/programs" className="btn bg-white/15 text-white ring-1 ring-white/50 hover:bg-white/25">
                Explore programs
              </Link>
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
