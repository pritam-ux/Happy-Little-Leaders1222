import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import SectionTitle from '../components/SectionTitle.jsx';
import EnquiryForm from '../components/EnquiryForm.jsx';
import SlotBooking from '../components/SlotBooking.jsx';
import { Blob, Sparkle, GradientStripe } from '../components/Decor.jsx';
import { PLAY, scrollToId } from '../lib/palette.js';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';

/* ------------------------------------------------------------------ data */

// Age ranges match pages/Programs.jsx
const PROGRAMS = [
  { name: 'Playgroup', min: 1.5, max: 2.5, range: '1.5 – 2.5 yrs', tag: 'First steps', icon: '🧸', tone: 'tangerine', line: 'Sensory play, songs and rhymes, and settling in happily away from home.' },
  { name: 'Nursery', min: 2.5, max: 3.5, range: '2.5 – 3.5 yrs', tag: 'Curious explorers', icon: '🎨', tone: 'sky', line: 'Pre-writing, numbers 1–10, storytelling and plenty of outdoor play.' },
  { name: 'LKG', min: 3.5, max: 4.5, range: '3.5 – 4.5 yrs', tag: 'Bright thinkers', icon: '🔤', tone: 'mint', line: 'Reading readiness, writing patterns, numbers 1–50 and group activities.' },
  { name: 'UKG', min: 4.5, max: 5.5, range: '4.5 – 5.5 yrs', tag: 'School-ready', icon: '🎓', tone: 'grape', line: 'Phonics and reading, cursive writing, maths foundations and public speaking.' },
];

const STEPS = [
  {
    title: 'Inquire', icon: '💬', tone: 'tangerine',
    body: 'Send the enquiry form below or give us a call.',
    you: "Tell us your child's age and the campus nearest you.",
    us: 'Get back to you and answer every question you have.',
    action: { label: 'Go to the enquiry form', target: 'enquiry' },
  },
  {
    title: 'Campus visit', icon: '🏫', tone: 'sky',
    body: 'Tour our campus and meet our teachers.',
    you: 'Pick a visit slot that suits your family.',
    us: 'Show you the classrooms, the play areas and the people.',
    action: { label: 'Book a visit slot', target: 'slot-booking' },
  },
  {
    title: 'Application', icon: '📝', tone: 'grape',
    body: 'Fill out the admission form with the required documents.',
    you: 'Complete the form and gather the documents listed below.',
    us: 'Review your application and let you know.',
    action: { label: 'Download the admission form', download: true },
  },
  {
    title: 'Welcome', icon: '🎒', tone: 'mint',
    body: 'Once approved, your child joins the HLL family!',
    you: 'Pack a little bag and bring a brave smile.',
    us: 'Get ready to welcome a new little leader.',
    action: null,
  },
];

const DOCS = [
  { key: 'birth', icon: '📜', label: 'Birth certificate (copy)' },
  { key: 'aadhaar', icon: '🪪', label: 'Aadhaar card (child & parents)' },
  { key: 'photos', icon: '📸', label: '4 passport-size photos of the child' },
  { key: 'address', icon: '🏠', label: 'Address proof' },
  { key: 'vaccine', icon: '💉', label: 'Vaccination records' },
];
const DOCS_KEY = 'hll-admission-docs';

function downloadForm() {
  const content = `HAPPY LITTLE LEADERS — ADMISSION FORM (Placeholder)
=====================================================
Born to Win

Child's full name: ____________________________________
Date of birth:     ____________________________________
Program (Playgroup/Nursery/LKG/UKG): __________________
Branch (Chintalkunta / Vanasthalipuram): ______________

Father's name:     ____________________________________
Mother's name:     ____________________________________
Phone:             ____________________________________
Email:             ____________________________________
Address:           ____________________________________

Documents required:
${DOCS.map((d) => `- ${d.label}`).join('\n')}

Signature of parent/guardian: _________________________
Date: __________________________________________________
`;
  const blob = new Blob([content], { type: 'text/plain' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = 'HLL-admission-form.txt';
  a.click();
  URL.revokeObjectURL(url);
}

const formatAge = (a) => `${Math.floor(a)}${a % 1 ? '½' : ''}`;

/* ------------------------------------------------------------ components */

function ClassFinder() {
  const [age, setAge] = useState(3);
  const p = PROGRAMS.find((x) => age >= x.min && age < x.max) || PROGRAMS[PROGRAMS.length - 1];
  const c = PLAY[p.tone];
  const pct = ((age - 1.5) / 4) * 100;

  return (
    <div className="relative rounded-4xl bg-white p-6 sm:p-7 shadow-premium text-ink">
      <span className="absolute -top-3 left-6 px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider text-white" style={{ background: PLAY.berry.deep }}>
        30-second class finder
      </span>
      <label htmlFor="age-slider" className="block font-display font-extrabold text-xl mt-2">
        My child is <span className="tabular-nums" style={{ color: c.deep }}>{formatAge(age)}</span> years old
      </label>
      <input
        id="age-slider"
        type="range"
        min={1.5}
        max={5.5}
        step={0.5}
        value={age}
        onChange={(e) => setAge(Number(e.target.value))}
        aria-valuetext={`${formatAge(age)} years: ${p.name}`}
        className="age-slider w-full mt-4"
        style={{ '--fill': `${pct}%`, '--thumb': c.solid }}
      />
      <div className="flex justify-between text-[11px] font-semibold text-ink/70 mt-1" aria-hidden="true">
        <span>1½</span><span>2½</span><span>3½</span><span>4½</span><span>5½</span>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={p.name}
          className="mt-5 rounded-3xl p-5 flex gap-4 items-start"
          style={{ background: c.bg }}
          initial={{ opacity: 0, y: 12, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          exit={{ opacity: 0, y: -8, scale: 0.97 }}
          transition={{ type: 'spring', stiffness: 340, damping: 26 }}
          aria-live="polite"
        >
          <span className="w-14 h-14 shrink-0 rounded-2xl grid place-items-center text-3xl bg-white shadow-soft -rotate-6">{p.icon}</span>
          <div>
            <div className="text-xs font-bold uppercase tracking-wider" style={{ color: c.deep }}>{p.tag} · {p.range}</div>
            <div className="font-display font-extrabold text-2xl leading-tight mt-0.5">{p.name}</div>
            <p className="text-sm text-ink/75 mt-1">{p.line}</p>
          </div>
        </motion.div>
      </AnimatePresence>

      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={() => scrollToId('slot-booking')} className="btn-primary">
          Book a visit
        </button>
        <Link to="/programs" className="btn-ghost">See the {p.name} program →</Link>
      </div>
    </div>
  );
}

function Journey() {
  const [active, setActive] = useState(0);
  const s = STEPS[active];
  const c = PLAY[s.tone];

  return (
    <div>
      <div className="relative">
        {/* rail behind the step buttons, filling up to the chosen step */}
        <div aria-hidden="true" className="hidden lg:block absolute left-[12.5%] right-[12.5%] top-[48px] h-1.5 rounded-full bg-ink/10">
          <motion.div
            className="h-full rounded-full"
            style={{ background: 'linear-gradient(90deg, #FF6A00, #2F8FE6, #7B5CE6, #22A06B)' }}
            initial={false}
            animate={{ width: `${(active / (STEPS.length - 1)) * 100}%` }}
            transition={{ type: 'spring', stiffness: 120, damping: 20 }}
          />
        </div>
        <div role="tablist" aria-label="Admission steps" className="relative grid grid-cols-2 lg:grid-cols-4 gap-3 lg:gap-4">
          {STEPS.map((st, i) => {
            const on = i === active;
            const done = i < active;
            const tone = PLAY[st.tone];
            return (
              <button
                key={st.title}
                role="tab"
                type="button"
                id={`step-tab-${i}`}
                aria-selected={on}
                aria-controls="step-panel"
                onClick={() => setActive(i)}
                data-no-fx
                className="group flex flex-col items-center text-center rounded-3xl p-3"
              >
                <span
                  className="relative w-[72px] h-[72px] rounded-full grid place-items-center text-3xl ring-4 ring-white shadow-soft transition-all duration-300 group-hover:scale-105"
                  style={{
                    background: on || done ? tone.solid : '#fff',
                    color: '#fff',
                    transform: on ? 'scale(1.12)' : undefined,
                  }}
                >
                  <span aria-hidden="true" className={done ? 'font-extrabold' : ''}>{done ? '✓' : st.icon}</span>
                  <span
                    className="absolute -top-1 -right-1 w-7 h-7 rounded-full grid place-items-center text-xs font-extrabold text-white ring-2 ring-white"
                    style={{ background: tone.deep }}
                  >
                    {i + 1}
                  </span>
                  {on && (
                    <span aria-hidden="true" className="absolute inset-0 rounded-full animate-ping opacity-30 motion-reduce:hidden" style={{ background: tone.solid }} />
                  )}
                </span>
                <span className="mt-3 font-display font-extrabold text-lg" style={{ color: on ? tone.deep : '#0F2D4A' }}>{st.title}</span>
                <span className="text-xs text-ink/60 mt-0.5 hidden sm:block">{st.body}</span>
              </button>
            );
          })}
        </div>
      </div>

      <AnimatePresence mode="wait" initial={false}>
        <motion.div
          key={active}
          id="step-panel"
          role="tabpanel"
          aria-labelledby={`step-tab-${active}`}
          className="mt-6 rounded-4xl p-6 sm:p-8 flex flex-col md:flex-row gap-5 md:gap-8 md:items-center"
          style={{ background: c.bg }}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          exit={{ opacity: 0, y: -10 }}
          transition={{ duration: 0.3, ease: [0.2, 0.8, 0.2, 1] }}
        >
          <div className="md:flex-1">
            <div className="text-xs font-bold uppercase tracking-wider" style={{ color: c.deep }}>👪 Your part</div>
            <p className="mt-1.5 text-lg font-semibold text-ink">{s.you}</p>
          </div>
          <div className="md:flex-1">
            <div className="text-xs font-bold uppercase tracking-wider" style={{ color: c.deep }}>🏫 Our part</div>
            <p className="mt-1.5 text-lg font-semibold text-ink">{s.us}</p>
          </div>
          <div className="flex flex-wrap md:flex-col gap-3 md:items-stretch">
            {s.action ? (
              <button
                type="button"
                className="btn text-white shadow-soft"
                style={{ background: c.deep }}
                onClick={() => (s.action.download ? downloadForm() : scrollToId(s.action.target))}
              >
                {s.action.label}
              </button>
            ) : (
              <span className="font-display font-extrabold text-xl" style={{ color: c.deep }}>🎉 Welcome aboard!</span>
            )}
            {active < STEPS.length - 1 && (
              <button type="button" onClick={() => setActive(active + 1)} className="btn-ghost">
                Next: {STEPS[active + 1].title} →
              </button>
            )}
          </div>
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

function readLocalDocs() {
  try {
    return JSON.parse(localStorage.getItem(DOCS_KEY) || '[]');
  } catch {
    return [];
  }
}

// Logged in: the ticks are saved to the account in the database, so they're
// there on any device and survive clearing the browser. Logged out: they're
// kept in this browser, and merged into the account on the next login.
function DocChecklist() {
  const { user, acceptSession } = useAuth();
  const [have, setHave] = useState(readLocalDocs);
  const [saveState, setSaveState] = useState(null); // 'saving' | 'saved' | 'error'
  const syncedFor = useRef(null);
  const valid = (list) => list.filter((k) => DOCS.some((d) => d.key === k));

  // On login (or on arriving already logged in), merge the account's ticks with this browser's
  useEffect(() => {
    if (!user || syncedFor.current === user.id) return;
    syncedFor.current = user.id;
    setHave((local) => valid([...new Set([...(user.docChecklist || []), ...local])]));
  }, [user]);

  useEffect(() => {
    try {
      localStorage.setItem(DOCS_KEY, JSON.stringify(have));
    } catch {
      /* private mode: the account copy (if logged in) still keeps them */
    }
    if (!user || syncedFor.current !== user.id) return undefined;
    const same = JSON.stringify([...have].sort()) === JSON.stringify([...(user.docChecklist || [])].sort());
    if (same) return undefined;
    setSaveState('saving');
    // Wait for a pause in ticking, then save once
    const t = setTimeout(() => {
      api('/auth/checklist', { method: 'PUT', body: { items: have } })
        .then((data) => {
          acceptSession({ ...user, docChecklist: data.items });
          setSaveState('saved');
        })
        .catch(() => setSaveState('error'));
    }, 600);
    return () => clearTimeout(t);
  }, [have, user, acceptSession]);

  const toggle = (k) => setHave((h) => (h.includes(k) ? h.filter((x) => x !== k) : [...h, k]));
  const n = have.length;
  const all = n === DOCS.length;
  const msg = all
    ? "All set! You're ready to apply 🎉"
    : n === 0
      ? 'Tick off what you already have.'
      : `${n} of ${DOCS.length} ready. Almost there!`;

  return (
    <div className="rounded-4xl bg-white p-6 sm:p-7 shadow-premium h-full flex flex-col">
      <div className="flex items-center gap-3">
        <span className="w-11 h-11 shrink-0 rounded-2xl grid place-items-center text-white text-xl" style={{ background: PLAY.grape.deep }}>📄</span>
        <div>
          <h3 className="heading text-xl">Documents checklist</h3>
          <p className="text-sm text-ink/60" aria-live="polite">
            {!user ? (
              <>Saved on this device. <Link to="/login" className="font-bold text-brand-600">Log in</Link> to keep it on any device.</>
            ) : saveState === 'saving' ? (
              'Saving to your account…'
            ) : saveState === 'error' ? (
              "Couldn't save to your account. Your ticks are kept on this device for now."
            ) : (
              'Saved to your account, on every device.'
            )}
          </p>
        </div>
      </div>

      <div className="mt-5">
        <div className="flex justify-between gap-3 text-sm font-bold">
          <span aria-live="polite" style={{ color: all ? PLAY.mint.deep : PLAY.grape.deep }}>{msg}</span>
          <span className="tabular-nums text-ink/70">{Math.round((n / DOCS.length) * 100)}%</span>
        </div>
        <div className="mt-2 h-2.5 rounded-full bg-ink/10 overflow-hidden">
          <motion.div
            className="h-full rounded-full"
            style={{ background: all ? PLAY.mint.solid : `linear-gradient(90deg, ${PLAY.grape.solid}, ${PLAY.berry.solid})` }}
            initial={false}
            animate={{ width: `${(n / DOCS.length) * 100}%` }}
            transition={{ type: 'spring', stiffness: 160, damping: 22 }}
          />
        </div>
      </div>

      <ul className="mt-5 mb-6 space-y-2.5">
        {DOCS.map((d) => {
          const on = have.includes(d.key);
          return (
            <li key={d.key}>
              <label
                className="flex items-center gap-3 rounded-2xl px-3.5 py-3 cursor-pointer border transition-colors"
                style={{ background: on ? PLAY.mint.bg : '#FFFBF5', borderColor: on ? `${PLAY.mint.solid}66` : 'rgba(15,45,74,0.08)' }}
              >
                <input type="checkbox" className="sr-only peer" checked={on} onChange={() => toggle(d.key)} />
                <span
                  aria-hidden="true"
                  className="w-6 h-6 shrink-0 rounded-lg grid place-items-center text-white text-sm font-extrabold transition-all peer-focus-visible:ring-4 peer-focus-visible:ring-brand/30"
                  style={{ background: on ? PLAY.mint.solid : '#fff', border: on ? 'none' : '2px solid rgba(15,45,74,0.2)' }}
                >
                  {on ? '✓' : ''}
                </span>
                <span aria-hidden="true" className="text-xl">{d.icon}</span>
                <span className={`font-semibold ${on ? 'text-ink/60 line-through decoration-2' : 'text-ink'}`} style={{ textDecorationColor: PLAY.mint.solid }}>
                  {d.label}
                </span>
              </label>
            </li>
          );
        })}
      </ul>

      <button onClick={downloadForm} className="btn-secondary mt-auto self-start">⬇ Download Admission Form</button>
    </div>
  );
}

/* ------------------------------------------------------------------ page */

export default function Admissions() {
  const { hash } = useLocation();

  // Links like /admissions#slot-booking land on the right section
  useEffect(() => {
    if (!hash) return undefined;
    const t = setTimeout(() => scrollToId(hash.slice(1)), 150);
    return () => clearTimeout(t);
  }, [hash]);

  return (
    <>
      <GradientStripe />

      {/* Hero, with the class finder as the hook */}
      <section className="relative overflow-hidden">
        <div
          className="absolute inset-0 -z-10"
          style={{ background: 'linear-gradient(120deg, #FF6A00 0%, #F25C00 35%, #FFB000 75%, #FFC21A 100%)', backgroundSize: '200% 200%', animation: 'shimmer 8s ease-in-out infinite' }}
        />
        <div aria-hidden="true" className="absolute -right-20 -top-20 w-96 h-96 rounded-full opacity-25 blur-2xl" style={{ background: PLAY.berry.solid }} />
        <div className="absolute top-10 right-10 opacity-50"><Sparkle size={20} className="text-white" /></div>
        <div className="absolute bottom-12 left-20 opacity-60 animate-sparkle"><Sparkle size={14} className="text-white" /></div>
        <div className="section py-10 sm:py-16 relative grid lg:grid-cols-[1.1fr_1fr] gap-10 items-center">
          <div className="text-white">
            <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/25 backdrop-blur ring-1 ring-white/40 text-xs font-bold uppercase tracking-wider">
              <span className="relative flex w-2 h-2">
                <span className="absolute inset-0 rounded-full bg-white animate-ping motion-reduce:hidden" />
                <span className="relative w-2 h-2 rounded-full bg-white" />
              </span>
              Admissions open · 2026–27
            </span>
            <h1 className="heading text-3xl xs:text-4xl sm:text-5xl lg:text-6xl mt-4 text-white drop-shadow leading-[1.05]">
              Join the<br />HLL family
            </h1>
            <p className="mt-4 text-lg text-white/90 max-w-xl">
              We're enrolling now for Playgroup, Nursery, LKG and UKG across both campuses. Not sure which class
              is right? Slide to your child's age and find out.
            </p>
            <div className="mt-6 flex flex-wrap gap-2 text-sm font-bold">
              {['4 simple steps', 'Visit before you decide', '2 campuses'].map((t) => (
                <span key={t} className="px-3 py-1.5 rounded-full bg-white/15 ring-1 ring-white/30">✓ {t}</span>
              ))}
            </div>
          </div>
          <ClassFinder />
        </div>
      </section>

      {/* The journey */}
      <section className="relative overflow-hidden bg-section-cream">
        <Blob tone="gold" size="w-72 h-72" className="-top-10 -left-20" />
        <Blob tone="brand" size="w-72 h-72" className="-bottom-10 -right-20" style={{ animationDelay: '-4s' }} />
        <div className="section py-10 sm:py-16 relative">
          <SectionTitle
            eyebrow="Easy as 1-2-3-4"
            title="Your journey to day one"
            subtitle="Tap each step to see what you do, what we do, and the quickest way to get going."
          />
          <Journey />
        </div>
      </section>

      {/* Documents + enquiry */}
      <section className="relative overflow-hidden bg-section-cool">
        <Blob tone="indigo" size="w-72 h-72" className="-top-16 right-1/4" />
        <div className="section py-10 sm:py-16 relative grid md:grid-cols-2 gap-6 items-stretch">
          <DocChecklist />

          <div
            id="enquiry"
            className="relative overflow-hidden rounded-4xl p-6 sm:p-7 shadow-premium scroll-mt-24"
            style={{ background: `linear-gradient(160deg, ${PLAY.sky.bg} 0%, #FFFFFF 55%, ${PLAY.tangerine.bg} 100%)` }}
          >
            <div className="flex items-center gap-3 mb-4">
              <span className="w-11 h-11 shrink-0 rounded-2xl grid place-items-center text-white text-xl" style={{ background: PLAY.sky.deep }}>💬</span>
              <div>
                <h3 className="heading text-xl">Got a question first?</h3>
                <p className="text-sm text-ink/60">Send an enquiry and our team will get back to you.</p>
              </div>
            </div>
            <EnquiryForm source="admissions" />
          </div>
        </div>
      </section>

      <section id="slot-booking" className="relative overflow-hidden bg-section-warm scroll-mt-24">
        <Blob tone="coral" size="w-72 h-72" className="-top-10 -right-20" />
        <Blob tone="indigo" size="w-72 h-72" className="-bottom-10 -left-20" style={{ animationDelay: '-5s' }} />
        <div className="section py-9 sm:py-12 relative">
          <SectionTitle
            eyebrow="Campus visit · Slot booking"
            title="Come and see it for yourself"
            subtitle="Choose a date, pick a time slot, and add it straight to your Google Calendar."
            center
          />
          <SlotBooking />
        </div>
      </section>
    </>
  );
}
