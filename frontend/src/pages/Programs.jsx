import { useState } from 'react';
import SectionTitle from '../components/SectionTitle.jsx';
import SmartImage from '../components/SmartImage.jsx';
import { Link } from 'react-router-dom';
import { Blob, Sparkle, GradientStripe } from '../components/Decor.jsx';
import { PROGRAM_IMAGES, ACTIVITY_IMAGES } from '../lib/images.js';
import { PLAY, scrollToId } from '../lib/palette.js';

const programs = [
  {
    name: 'Playgroup',
    tone: 'tangerine',
    icon: '🧸',
    age: '1.5 – 2.5 yrs',
    tag: 'First steps',
    gradient: 'linear-gradient(135deg, #FF6A00 0%, #FF8F1F 100%)',
    chip: 'chip',
    accent: '#FF6A00',
    activities: ['Sensory play', 'Songs & rhymes', 'Free play', 'Toilet training'],
    outcomes: [
      'Comfortable separation from parents',
      'Early social and sharing skills',
      'Strong motor coordination',
    ],
  },
  {
    name: 'Nursery',
    tone: 'sky',
    icon: '🎨',
    age: '2.5 – 3.5 yrs',
    tag: 'Curious explorers',
    gradient: 'linear-gradient(135deg, #FFB000 0%, #FFD23F 100%)',
    chip: 'chip-teal',
    accent: '#FFB000',
    activities: ['Pre-writing skills', 'Number sense 1–10', 'Storytelling', 'Outdoor play'],
    outcomes: [
      'Confident speech & vocabulary',
      'Number recognition 1–10',
      'Beginning of pre-writing strokes',
    ],
  },
  {
    name: 'LKG',
    tone: 'mint',
    icon: '🔤',
    age: '3.5 – 4.5 yrs',
    tag: 'Bright thinkers',
    gradient: 'linear-gradient(135deg, #FFC21A 0%, #FF8F1F 100%)',
    chip: 'chip-gold',
    accent: '#E5A800',
    activities: ['Reading readiness', 'Writing patterns', 'Numbers 1–50', 'Group activities'],
    outcomes: [
      'Reading 3-letter words',
      'Writing capital & small letters',
      'Numbers 1–50 with concept',
    ],
  },
  {
    name: 'UKG',
    tone: 'grape',
    icon: '🎓',
    age: '4.5 – 5.5 yrs',
    tag: 'School-ready',
    gradient: 'linear-gradient(135deg, #F25C00 0%, #FFB000 100%)',
    chip: 'chip-indigo',
    accent: '#F25C00',
    activities: ['Phonics & reading', 'Cursive writing', 'Math foundations', 'Public speaking'],
    outcomes: [
      'Fluent phonics-based reading',
      'Cursive writing & sentence formation',
      'Addition, subtraction & basics',
    ],
  },
];

const activities = [
  { key: 'art', title: 'Art', icon: '🎨', body: 'Crayon, paint and clay for creativity.', why: 'Builds the finger strength for writing.', tone: 'berry' },
  { key: 'story', title: 'Storytelling', icon: '📖', body: 'Daily story circles for imagination.', why: 'Grows vocabulary and listening.', tone: 'grape' },
  { key: 'music', title: 'Music', icon: '🥁', body: 'Rhythm, instruments and singalongs.', why: 'Rhythm is early maths in disguise.', tone: 'sky' },
  { key: 'outdoor', title: 'Outdoor Play', icon: '🌳', body: 'Safe outdoor time and games.', why: 'Balance, teamwork and fresh air.', tone: 'mint' },
];

const scrollToProgram = (name) => scrollToId(`program-${name}`);

export default function Programs() {
  return (
    <>
      <GradientStripe />
      <section className="relative overflow-hidden bg-section-warm">
        <Blob tone="brand" size="w-80 h-80" className="-top-20 -left-20" />
        <Blob tone="gold" size="w-72 h-72" className="-top-10 right-10" style={{ animationDelay: '-4s' }} />
        <div className="section py-10 sm:py-16 relative grid lg:grid-cols-2 gap-10 items-center">
          <div>
            <span className="chip-gold inline-flex items-center gap-2"><Sparkle size={12} className="text-ink" /> Curriculum</span>
            <h1 className="heading text-3xl xs:text-4xl sm:text-5xl lg:text-6xl mt-4 leading-[1.05]">
              Programs designed for <span className="gradient-text">joyful growth</span>
            </h1>
            <p className="mt-5 text-lg text-ink/70 max-w-xl">
              Each program is age-appropriate, theme-based and balances structured learning with plenty of play.
              Four steps, one at a time, from first goodbyes at the gate to school-ready.
            </p>
            <Link to="/admissions" className="btn-ghost mt-5">Not sure which fits? Try the class finder →</Link>
          </div>

          {/* The age staircase: each step jumps to its program */}
          <div className="relative" aria-label="Programs by age">
            <div className="flex items-end gap-2 sm:gap-3 h-72 sm:h-80">
              {programs.map((p, i) => {
                const t = PLAY[p.tone];
                return (
                  <button
                    key={p.name}
                    type="button"
                    onClick={() => scrollToProgram(p.name)}
                    data-no-fx
                    className="group relative flex-1 rounded-t-3xl rounded-b-xl px-2 pt-4 pb-3 flex flex-col items-center text-center transition-transform duration-300 hover:-translate-y-2 focus-visible:-translate-y-2"
                    style={{ height: `${46 + i * 18}%`, background: t.deep, boxShadow: `0 18px 30px -16px ${t.deep}` }}
                  >
                    <span aria-hidden="true" className="absolute -top-7 w-12 h-12 rounded-2xl grid place-items-center text-2xl bg-white shadow-soft transition-transform duration-300 group-hover:-rotate-12 group-hover:scale-110">
                      {p.icon}
                    </span>
                    <span className="mt-5 font-display font-extrabold text-white text-base sm:text-xl leading-tight">{p.name}</span>
                    <span className="text-[11px] sm:text-xs font-bold text-white/90 mt-0.5">{p.age}</span>
                    <span className="mt-auto text-white/90 text-xs font-bold hidden sm:block">Step {i + 1} ↓</span>
                  </button>
                );
              })}
            </div>
            <div aria-hidden="true" className="h-2 rounded-full bg-ink/10 mt-2" />
          </div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-section-cream">
        <Blob tone="teal" size="w-72 h-72" className="-top-10 -right-20" />
        <Blob tone="indigo" size="w-72 h-72" className="-bottom-20 -left-20" style={{ animationDelay: '-6s' }} />
        <div className="section py-9 sm:py-12 grid sm:grid-cols-2 lg:grid-cols-4 gap-5 relative">
          {programs.map((p) => {
            const t = PLAY[p.tone];
            return (
              <article
                key={p.name}
                id={`program-${p.name}`}
                className="group rounded-4xl overflow-hidden hover-lift flex flex-col relative scroll-mt-28 min-w-0"
                style={{ background: '#fff', boxShadow: '0 20px 50px -25px rgba(15, 45, 74,0.35)' }}
              >
                <div className="relative">
                  <SmartImage src={PROGRAM_IMAGES[p.name]} alt="" wrapClassName="aspect-[4/3]" className="group-hover:scale-110 transition duration-500" />
                  <div aria-hidden="true" className="absolute inset-0" style={{ background: `linear-gradient(to top, ${t.deep} 0%, ${t.deep}55 45%, transparent 75%)` }} />
                  <div className="absolute top-3 left-3 px-2.5 py-1 rounded-full bg-white text-xs font-bold" style={{ color: t.deep }}>
                    {p.tag}
                  </div>
                  <span aria-hidden="true" className="absolute top-3 right-3 w-10 h-10 rounded-2xl grid place-items-center text-xl bg-white shadow-soft transition-transform duration-300 group-hover:rotate-12">{p.icon}</span>
                  <div className="absolute bottom-3 left-4 text-white">
                    <h2 className="font-display font-extrabold text-2xl leading-none">{p.name}</h2>
                    <div className="text-xs font-bold mt-1">{p.age}</div>
                  </div>
                </div>
                <div className="p-5 flex-1 flex flex-col">
                  <div className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: t.deep }}>What they do</div>
                  <ul className="flex flex-wrap gap-1.5">
                    {p.activities.map((a) => (
                      <li key={a} className="rounded-full px-2.5 py-1 text-xs font-bold" style={{ background: t.bg, color: t.deep }}>{a}</li>
                    ))}
                  </ul>
                  <div className="mt-4 pt-4 border-t border-ink/10">
                    <div className="text-xs font-bold uppercase tracking-wider mb-2" style={{ color: t.deep }}>What they learn</div>
                    <ul className="space-y-1.5 text-sm text-ink/80">
                      {p.outcomes.map((o) => (
                        <li key={o} className="flex items-start gap-2">
                          <span aria-hidden="true" className="mt-0.5 w-4 h-4 shrink-0 rounded-full grid place-items-center text-[10px] font-extrabold text-white" style={{ background: t.solid }}>✓</span>
                          {o}
                        </li>
                      ))}
                    </ul>
                  </div>
                  <Link
                    to="/admissions#slot-booking"
                    className="mt-auto pt-5 inline-flex items-center gap-1 text-sm font-bold"
                    style={{ color: t.deep }}
                  >
                    Visit a {p.name} class <span aria-hidden="true" className="transition-transform group-hover:translate-x-1">→</span>
                  </Link>
                </div>
              </article>
            );
          })}
        </div>
      </section>

      <section className="relative overflow-hidden bg-section-cool">
        <div className="section py-10 sm:py-16 relative">
          <SectionTitle eyebrow="A day at HLL" title="Activities that spark wonder" subtitle="Every activity is play on the outside and learning on the inside. Hover or tap a card to see the secret." center />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
            {activities.map((a) => <ActivityCard key={a.key} a={a} />)}
          </div>
        </div>
      </section>

      <section className="section py-12">
        <div className="relative rounded-4xl p-8 md:p-10 text-white overflow-hidden text-center"
             style={{ background: 'linear-gradient(120deg, #E85A00 0%, #C24700 45%, #A82257 100%)', boxShadow: '0 25px 60px -20px rgba(194, 71, 0,0.55)' }}>
          <div aria-hidden="true" className="absolute -top-16 -right-16 w-56 h-56 rounded-full bg-white/20 blur-2xl" />
          <Sparkle size={20} className="absolute top-6 left-10 text-gold animate-sparkle" />
          <h2 className="heading text-2xl sm:text-3xl text-white relative">Ready to begin the journey?</h2>
          <p className="text-white/90 mt-2 relative">Admissions are open for the new academic year.</p>
          <div className="mt-5 flex justify-center gap-3 flex-wrap relative">
            <Link to="/admissions" className="inline-flex items-center gap-2 rounded-full px-6 py-3 font-bold bg-white text-brand-700 hover:scale-105 transition">Enroll Now</Link>
            <Link to="/contact#book-visit" className="inline-flex items-center gap-2 rounded-full px-6 py-3 font-bold border-2 border-white text-white hover:bg-white/10 transition">Book a Visit</Link>
          </div>
        </div>
      </section>
    </>
  );
}

function ActivityCard({ a }) {
  const [open, setOpen] = useState(false);
  const t = PLAY[a.tone];
  return (
    <button
      type="button"
      onClick={() => setOpen((o) => !o)}
      aria-expanded={open}
      data-no-fx
      className={`group relative text-left rounded-4xl overflow-hidden hover-lift w-full ${open ? 'is-open' : ''}`}
      style={{ background: t.bg, boxShadow: '0 20px 50px -25px rgba(15, 45, 74,0.35)' }}
    >
      <div className="relative overflow-hidden">
        <SmartImage src={ACTIVITY_IMAGES[a.key]} alt="" wrapClassName="aspect-[4/3]" className="group-hover:scale-110 transition duration-500" />
        <span aria-hidden="true" className="absolute top-3 left-3 w-10 h-10 rounded-2xl grid place-items-center text-xl bg-white shadow-soft transition-transform duration-300 group-hover:-rotate-12">{a.icon}</span>
        <span
          className="absolute inset-x-0 bottom-0 p-3 sm:p-4 text-white text-sm font-bold translate-y-full group-hover:translate-y-0 group-[.is-open]:translate-y-0 group-focus-visible:translate-y-0 transition-transform duration-300"
          style={{ background: t.deep }}
        >
          💡 {a.why}
        </span>
      </div>
      <div className="p-3 sm:p-4">
        <h3 className="font-display font-extrabold text-base leading-tight sm:text-lg" style={{ color: t.deep }}>{a.title}</h3>
        <p className="text-xs sm:text-sm text-ink/75 mt-1">{a.body}</p>
      </div>
    </button>
  );
}
