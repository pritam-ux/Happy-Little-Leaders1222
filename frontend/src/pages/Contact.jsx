import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';
import { PhoneIcon, WhatsAppIcon } from '../components/BrandIcons.jsx';
import SectionTitle from '../components/SectionTitle.jsx';
import EnquiryForm from '../components/EnquiryForm.jsx';
import { Blob, Sparkle, GradientStripe } from '../components/Decor.jsx';
import { BRANCHES, PHONES, WHATSAPP_URL } from '../config.js';
import { PLAY } from '../lib/palette.js';

const CAMPUS_TONE = ['sky', 'berry'];
const NEXT_STEPS = [
  { icon: '📨', title: 'We get your note', body: 'Your enquiry lands straight with our admissions team.', tone: 'sun' },
  { icon: '📞', title: 'We call you back', body: 'Usually within 24 hours, to answer questions and suggest a program.', tone: 'sky' },
  { icon: '🏫', title: 'You visit, free', body: 'Walk the campus, meet the teachers, and decide in your own time.', tone: 'mint' },
];

const POP = { type: 'spring', stiffness: 260, damping: 16 };
const cards = { hidden: {}, show: { transition: { staggerChildren: 0.14, delayChildren: 0.15 } } };
const card = (tilt) => ({
  hidden: { opacity: 0, y: 70, rotate: tilt * 4, scale: 0.85 },
  show: { opacity: 1, y: 0, rotate: tilt, scale: 1, transition: POP },
});
const bubble = {
  hidden: { opacity: 0, scale: 0.4, y: 12 },
  show: { opacity: 1, scale: 1, y: 0, transition: { type: 'spring', stiffness: 380, damping: 18 } },
};

/* WhatsApp: a little chat plays out, then the whole card opens the real one */
function WhatsAppCard() {
  return (
    <motion.a
      href={WHATSAPP_URL}
      target="_blank"
      rel="noopener noreferrer"
      aria-label="Chat with us on WhatsApp (opens WhatsApp)"
      variants={card(-2)}
      whileHover={{ rotate: 0, y: -10, scale: 1.03 }}
      whileTap={{ scale: 0.97 }}
      className="group relative block rounded-[2rem] p-6 text-ink"
      style={{ background: '#25D366', boxShadow: '0 8px 0 #128C4B, 0 30px 40px -22px rgba(15, 45, 74, 0.5)' }}
      data-no-fx
    >
      <div className="flex items-center gap-3">
        <motion.span
          className="grid h-14 w-14 flex-shrink-0 place-items-center rounded-2xl bg-white text-[#0B6B38]"
          animate={{ rotate: [0, -12, 12, -8, 8, 0] }}
          transition={{ duration: 1.1, repeat: Infinity, repeatDelay: 2.6, ease: 'easeInOut' }}
        >
          <WhatsAppIcon className="h-8 w-8" />
        </motion.span>
        <div>
          <h2 className="font-display text-2xl font-extrabold leading-none">WhatsApp</h2>
          <p className="mt-1 text-sm font-semibold text-ink/85">Send us a message any time</p>
        </div>
      </div>

      <motion.div
        className="mt-5 space-y-2"
        variants={{ hidden: {}, show: { transition: { staggerChildren: 0.7, delayChildren: 0.6 } } }}
      >
        <motion.div variants={bubble} className="ml-auto w-fit max-w-[85%] origin-bottom-right rounded-2xl rounded-br-sm bg-[#DCF8C6] px-3.5 py-2 text-sm font-semibold text-ink">
          Hi! Can we visit the campus?
        </motion.div>
        <motion.div variants={bubble} className="w-fit max-w-[85%] origin-bottom-left rounded-2xl rounded-bl-sm bg-white px-3.5 py-2 text-sm font-semibold text-ink">
          Of course! When suits you? 👋
        </motion.div>
        <motion.div variants={bubble} className="ml-auto flex w-fit origin-bottom-right items-center gap-1 rounded-2xl rounded-br-sm bg-[#DCF8C6] px-3.5 py-3" aria-hidden="true">
          <span className="typing-dot" />
          <span className="typing-dot" style={{ animationDelay: '0.15s' }} />
          <span className="typing-dot" style={{ animationDelay: '0.3s' }} />
        </motion.div>
      </motion.div>

      <div className="mt-5 flex items-center justify-between rounded-full bg-white px-5 py-3 font-display text-lg font-bold text-[#0B6B38]">
        Start a chat
        <span aria-hidden="true" className="transition-transform duration-300 group-hover:translate-x-2">➜</span>
      </div>
    </motion.a>
  );
}

/* Phone: the handset rings; each number is its own big tap target */
function PhoneCard() {
  return (
    <motion.div
      variants={card(1.5)}
      whileHover={{ rotate: 0, y: -10, scale: 1.03 }}
      className="relative rounded-[2rem] bg-brand p-6 text-ink"
      style={{ boxShadow: '0 8px 0 #C24700, 0 30px 40px -22px rgba(15, 45, 74, 0.5)' }}
      data-no-fx
    >
      <div className="flex items-center gap-3">
        <span className="relative grid h-14 w-14 flex-shrink-0 place-items-center">
          <span className="ring-wave" aria-hidden="true" />
          <span className="ring-wave" style={{ animationDelay: '0.6s' }} aria-hidden="true" />
          <motion.span
            className="relative grid h-14 w-14 place-items-center rounded-2xl bg-white text-brand"
            animate={{ rotate: [0, -18, 16, -14, 12, -8, 0] }}
            transition={{ duration: 0.9, repeat: Infinity, repeatDelay: 1.8, ease: 'easeInOut' }}
          >
            <PhoneIcon className="h-7 w-7" />
          </motion.span>
        </span>
        <div>
          <h2 className="font-display text-2xl font-extrabold leading-none">Call us</h2>
          <p className="mt-1 text-sm font-semibold text-ink">Tap a number to ring the school</p>
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {PHONES.map((p) => (
          <motion.a
            key={p}
            href={`tel:+91${p}`}
            aria-label={`Call ${p}`}
            whileHover={{ x: 6 }}
            whileTap={{ scale: 0.96 }}
            transition={POP}
            className="flex items-center gap-3 rounded-full bg-white px-5 py-3 font-display text-xl font-extrabold tracking-wide text-ink"
            style={{ boxShadow: '0 4px 0 #0F2D4A' }}
          >
            <PhoneIcon className="h-5 w-5 text-brand" />
            {p.slice(0, 5)} {p.slice(5)}
          </motion.a>
        ))}
      </div>
    </motion.div>
  );
}

/* Hours: a clock whose hands keep turning */
function HoursCard() {
  return (
    <motion.div
      variants={card(-1)}
      whileHover={{ rotate: 0, y: -10, scale: 1.03 }}
      className="relative rounded-[2rem] bg-gold p-6 text-ink"
      style={{ boxShadow: '0 8px 0 #E5A800, 0 30px 40px -22px rgba(15, 45, 74, 0.5)' }}
      data-no-fx
    >
      <div className="flex items-center gap-3">
        <svg viewBox="0 0 56 56" className="h-14 w-14 flex-shrink-0" aria-hidden="true">
          <circle cx="28" cy="28" r="25" fill="#fff" stroke="#0F2D4A" strokeWidth="4" />
          <line x1="28" y1="28" x2="28" y2="15" stroke="#0F2D4A" strokeWidth="4" strokeLinecap="round" className="clock-hand clock-hand-slow" />
          <line x1="28" y1="28" x2="28" y2="9" stroke="#FF6A00" strokeWidth="3" strokeLinecap="round" className="clock-hand" />
          <circle cx="28" cy="28" r="3" fill="#0F2D4A" />
        </svg>
        <div>
          <h2 className="font-display text-2xl font-extrabold leading-none">Come and see us</h2>
          <p className="mt-1 text-sm font-semibold text-ink/80">Open six days a week</p>
        </div>
      </div>

      <div className="mt-5 rounded-3xl bg-white px-5 py-4">
        <div className="font-display text-lg font-extrabold">Monday to Saturday</div>
        <div className="font-display text-3xl font-extrabold text-brand-600">9:00 AM – 5:00 PM</div>
      </div>
      <a href="#book-visit" className="mt-3 flex items-center justify-between rounded-full bg-ink px-5 py-3 font-display text-lg font-bold text-white">
        Book a campus visit
        <span aria-hidden="true">➜</span>
      </a>
    </motion.div>
  );
}

export default function Contact() {
  const location = useLocation();

  useEffect(() => {
    if (location.hash === '#book-visit') {
      document.getElementById('book-visit')?.scrollIntoView({ behavior: 'smooth' });
    }
  }, [location.hash]);

  return (
    <>
      <GradientStripe />
      <section className="relative overflow-hidden bg-section-warm">
        <Blob tone="brand" size="w-80 h-80" className="-top-20 -left-20" />
        <Blob tone="gold" size="w-72 h-72" className="-top-10 right-10" style={{ animationDelay: '-4s' }} />
        <div className="section pt-9 sm:pt-12 pb-14 relative">
          <motion.div initial="hidden" animate="show" variants={cards} data-no-reveal>
            <motion.span variants={bubble} className="chip inline-flex items-center gap-2">
              <motion.span
                className="inline-block origin-[70%_70%]"
                animate={{ rotate: [0, 20, -10, 20, 0] }}
                transition={{ duration: 1.4, repeat: Infinity, repeatDelay: 1.5 }}
                aria-hidden="true"
              >
                👋
              </motion.span>
              Say hello
            </motion.span>
            <motion.h1 variants={bubble} className="heading text-4xl xs:text-5xl sm:text-6xl mt-4 origin-left">
              We'd love to <span className="gradient-text">hear from you</span>
            </motion.h1>
            <motion.p variants={bubble} className="mt-4 text-ink/75 max-w-2xl text-lg origin-left">
              Message us, ring us or drop in. Pick whichever is easiest for you.
            </motion.p>
          </motion.div>

          <motion.div
            className="mt-10 grid gap-8 md:grid-cols-3 md:gap-6"
            variants={cards}
            initial="hidden"
            whileInView="show"
            viewport={{ once: true, amount: 0.2 }}
            data-no-reveal
          >
            <WhatsAppCard />
            <PhoneCard />
            <HoursCard />
          </motion.div>
        </div>
      </section>

      <section className="relative overflow-hidden bg-section-cool">
        <Blob tone="teal" size="w-72 h-72" className="-top-10 -left-20" />
        <Blob tone="indigo" size="w-72 h-72" className="-bottom-10 -right-20" style={{ animationDelay: '-6s' }} />
        <div className="section py-10 sm:py-16 relative">
          <SectionTitle eyebrow="Two campuses" title="Find us in Hyderabad" subtitle="Both campuses run the same programs, so pick the one closest to home." center />
          <div className="grid md:grid-cols-2 gap-6">
            {BRANCHES.map((b, idx) => {
              const t = PLAY[CAMPUS_TONE[idx % CAMPUS_TONE.length]];
              return (
                <div key={b.name} className="group relative overflow-hidden rounded-4xl hover-lift min-w-0"
                     style={{ background: t.bg, boxShadow: '0 20px 50px -25px rgba(15, 45, 74,0.35)' }}>
                  <div className="flex items-center gap-3 px-5 sm:px-6 py-4">
                    <span className="w-11 h-11 shrink-0 rounded-2xl grid place-items-center text-white font-display font-extrabold text-lg" style={{ background: t.deep }}>
                      {idx + 1}
                    </span>
                    <div className="min-w-0">
                      <div className="text-xs font-bold uppercase tracking-wider" style={{ color: t.deep }}>Campus {idx + 1}</div>
                      <h3 className="heading text-xl sm:text-2xl leading-tight">{b.short}</h3>
                    </div>
                    <span aria-hidden="true" className="ml-auto text-3xl transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-6">📍</span>
                  </div>
                  <div className="mx-3 rounded-3xl overflow-hidden ring-4 ring-white bg-white">
                    <iframe title={`Map: ${b.name}`} src={b.mapsEmbed} className="block w-full h-56 sm:h-72 border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
                  </div>
                  <div className="p-5 sm:p-6">
                    <p className="text-ink/80 font-semibold">{b.address}</p>
                    <div className="flex gap-2 mt-4 flex-wrap">
                      <a href={b.directions} target="_blank" rel="noreferrer" className="btn !py-2 !px-4 text-sm text-white" style={{ background: t.deep }}>Get Directions</a>
                      <a href={`tel:+91${PHONES[0]}`} className="btn-secondary !py-2 !px-4 text-sm"><PhoneIcon className="h-4 w-4 text-brand-700" /> Call</a>
                      <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="btn !py-2 !px-4 text-sm text-ink" style={{ background: '#25D366', '--edge': '#128C4B' }}><WhatsAppIcon className="h-4 w-4" /> WhatsApp</a>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      <section id="book-visit" className="relative overflow-hidden bg-section-warm scroll-mt-24">
        <Blob tone="coral" size="w-72 h-72" className="-top-20 -right-20" />
        <Blob tone="gold" size="w-64 h-64" className="-bottom-10 left-10" style={{ animationDelay: '-3s' }} />
        <div className="section py-10 sm:py-16 relative">
          <div className="grid md:grid-cols-5 gap-6">
            <div className="md:col-span-2 relative rounded-4xl p-6 sm:p-8 text-white overflow-hidden"
                 style={{ background: '#0F2D4A', boxShadow: '0 25px 60px -20px rgba(15, 45, 74,0.55)' }}>
              <div aria-hidden="true" className="absolute -top-16 -right-16 w-48 h-48 rounded-full blur-3xl opacity-40" style={{ background: '#FF6A00' }} />
              <div aria-hidden="true" className="absolute -bottom-16 -left-16 w-48 h-48 rounded-full blur-3xl opacity-30" style={{ background: PLAY.grape.solid }} />
              <span className="relative inline-block px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider bg-white/10 ring-1 ring-white/20 text-gold">Admission enquiry</span>
              <h2 className="heading text-2xl sm:text-3xl text-white relative mt-3">What happens after you hit send?</h2>
              <ol className="relative mt-6 space-y-4">
                {NEXT_STEPS.map((st, i) => {
                  const t = PLAY[st.tone];
                  return (
                    <li key={st.title} className="flex gap-4">
                      <span className="relative flex flex-col items-center">
                        <span className="w-10 h-10 rounded-2xl grid place-items-center text-lg" style={{ background: t.bg }} aria-hidden="true">{st.icon}</span>
                        {i < NEXT_STEPS.length - 1 && <span aria-hidden="true" className="flex-1 w-0.5 mt-1 bg-white/20" />}
                      </span>
                      <span className="pb-1">
                        <span className="block font-display font-extrabold text-lg">{st.title}</span>
                        <span className="block text-sm text-white/80">{st.body}</span>
                      </span>
                    </li>
                  );
                })}
              </ol>
              <div className="relative mt-6 flex flex-wrap gap-2 text-xs font-bold">
                {['Personalised program guidance', 'Daycare & flexible timings'].map((x) => (
                  <span key={x} className="px-3 py-1.5 rounded-full bg-white/10 ring-1 ring-white/20">✓ {x}</span>
                ))}
              </div>
            </div>
            <div className="md:col-span-3 premium-card min-w-0">
              <EnquiryForm source="contact" />
            </div>
          </div>
        </div>
      </section>
    </>
  );
}
