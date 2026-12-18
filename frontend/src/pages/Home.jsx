import { Link } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';
import {
  AnimatePresence,
  frame,
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from 'framer-motion';
import SectionTitle from '../components/SectionTitle.jsx';
import HeroCarousel from '../components/HeroCarousel.jsx';
import Sunburst from '../components/Sunburst.jsx';
import Ticker from '../components/Ticker.jsx';
import SmartImage from '../components/SmartImage.jsx';
import PromoVideo from '../components/PromoVideo.jsx';
import AnimatedCounter from '../components/AnimatedCounter.jsx';
import { Blob, Sparkle, WaveDivider, CurveDivider, GradientStripe, DotGrid } from '../components/Decor.jsx';
import { BRANCHES, PHONES, WHATSAPP_URL } from '../config.js';
import { PhoneIcon, WhatsAppIcon } from '../components/BrandIcons.jsx';
import {
  HERO_SLIDES,
  ACTIVITY_IMAGES,
  DAYCARE_IMAGES,
  FOUNDER_IMAGE,
  TOUR_THUMB,
  TOUR_VIDEO_ID,
} from '../lib/images.js';
import { PLAY } from '../lib/palette.js';
import { api } from '../api.js';

const stats = [
  { value: 50, suffix: '+', label: 'Happy Students', tone: 'brand' },
  { value: 4, suffix: '+', label: 'Years Experience', tone: 'teal' },
  { value: 2, suffix: '', label: 'Campuses', tone: 'indigo' },
  { value: 100, suffix: '%', label: 'Qualified Teachers', tone: 'gold' },
];

const STAT_TONE = {
  brand: { text: 'text-brand', bg: 'bg-brand/10' },
  teal: { text: 'text-teal-600', bg: 'bg-teal/10' },
  indigo: { text: 'text-indigo2-600', bg: 'bg-indigo2/10' },
  gold: { text: 'text-amber-600', bg: 'bg-gold/15' },
};

const compareRows = [
  { feature: 'Small Class Sizes', hll: true, typical: false, icon: '👧', tone: 'berry' },
  { feature: 'CCTV Monitoring (All Areas)', hll: true, typical: false, icon: '📹', tone: 'sky' },
  { feature: 'In-house Daycare Facility', hll: true, typical: false, icon: '🏡', tone: 'sun' },
  { feature: 'Qualified, Trained Teachers', hll: true, typical: true, icon: '🎓', tone: 'grape' },
  { feature: 'Daily Parent Communication', hll: true, typical: false, icon: '💬', tone: 'mint' },
  { feature: 'Strict Hygiene Standards', hll: true, typical: false, icon: '🧼', tone: 'tangerine' },
];

const activities = [
  { key: 'story', title: 'Story Reading', icon: '📖', body: 'Daily story circles in English and Hindi.', why: 'Grows vocabulary and listening.', tone: 'grape' },
  { key: 'art', title: 'Art & Craft', icon: '🎨', body: 'Crayon, paint and clay for creativity.', why: 'Builds the grip for writing.', tone: 'berry' },
  { key: 'music', title: 'Music & Dance', icon: '🎹', body: 'Rhythm games and singalongs.', why: 'Rhythm is early maths in disguise.', tone: 'sky' },
  { key: 'outdoor', title: 'Outdoor Play', icon: '🌳', body: 'Safe outdoor time and team games.', why: 'Balance, teamwork and fresh air.', tone: 'mint' },
  { key: 'rhymes', title: 'Rhymes', icon: '🎶', body: 'Action rhymes for language & memory.', why: 'Words stick when bodies move.', tone: 'sun' },
  { key: 'sensory', title: 'Sensory Activities', icon: '🧩', body: 'Touch, sound and texture play.', why: 'Hands-on is brains-on.', tone: 'tangerine' },
  { key: 'festival', title: 'Festival Celebrations', icon: '🪔', body: 'Diwali, Pongal, Christmas — every story.', why: 'Belonging, culture and joy.', tone: 'berry' },
  { key: 'speaking', title: 'Public Speaking', icon: '🎤', body: 'Show & tell builds early confidence.', why: 'Small voices, big confidence.', tone: 'grape' },
];

const safetyItems = [
  { key: 'cctv', title: 'CCTV Surveillance', body: '24x7 cameras across classrooms, corridors and play areas.', icon: '📹', tone: 'sky' },
  { key: 'sanitize', title: 'Daily Sanitization', body: 'Toys, surfaces and washrooms sanitized throughout the day.', icon: '🧼', tone: 'mint' },
  { key: 'caregivers', title: 'Trained Caregivers', body: 'First-aid certified staff trained in child psychology.', icon: '🩺', tone: 'berry' },
  { key: 'entry', title: 'Secure Campus Entry', body: 'Visitor logs, ID checks and child handover protocols.', icon: '🔐', tone: 'grape' },
  { key: 'snacks', title: 'Healthy Snacks', body: 'Wholesome, nutritionist-approved options every day.', icon: '🍎', tone: 'sun' },
  { key: 'emergency', title: 'Emergency Preparedness', body: 'Fire drills, first-aid kits, evacuation plans in place.', icon: '🚒', tone: 'tangerine' },
];

export default function Home() {
  return (
    <>
      <GradientStripe />
      <Hero />
      <Ticker items={['Playgroup', 'Nursery', 'LKG', 'UKG', 'Daycare', 'Admissions open for 2026–27', 'Two campuses in Hyderabad']} />
      <AdmissionsBanner />
      <PromoVideoSection />
      <FounderSection />
      <WhyChooseUs />
      <DaycareSection />
      <ActivitiesSection />
      <VirtualTour />
      <SafetySection />
      <ReviewsSection />
      <QuickContact />
      <BranchPreview />
    </>
  );
}

const HERO_SPRING = { stiffness: 110, damping: 18, mass: 0.6 };
const HERO_WORDS = [
  { text: 'Where' }, { text: 'little' }, { text: 'dreamers', accent: true },
  { text: 'become' }, { text: 'leaders.', accent: true },
];
const HERO_GROUP = { hidden: {}, show: { transition: { staggerChildren: 0.09, delayChildren: 0.55 } } };
const HERO_WORD = {
  hidden: { y: '115%', rotate: 8 },
  show: { y: 0, rotate: 0, transition: { type: 'spring', stiffness: 170, damping: 18 } },
};
const HERO_RISE = {
  hidden: { opacity: 0, y: 22 },
  show: { opacity: 1, y: 0, transition: { type: 'spring', bounce: 0.2, visualDuration: 0.5 } },
};
const HERO_POP = {
  hidden: { opacity: 0, scale: 0.5, rotate: -8 },
  show: { opacity: 1, scale: 1, rotate: 0, transition: { type: 'spring', stiffness: 420, damping: 16 } },
};

/**
 * Pointer position over the hero, as springs from -0.5 to 0.5 on each axis.
 * Mouse only; stays at 0 on touch devices and for reduced-motion users.
 * (Pattern from Motion's "follow pointer with spring" example.)
 */
function useHeroPointer(ref) {
  const reduce = useReducedMotion();
  const px = useMotionValue(0);
  const py = useMotionValue(0);
  const x = useSpring(px, HERO_SPRING);
  const y = useSpring(py, HERO_SPRING);

  useEffect(() => {
    const el = ref.current;
    if (!el || reduce || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return undefined;
    const onMove = (e) => {
      frame.read(() => {
        const r = el.getBoundingClientRect();
        px.set((e.clientX - r.left) / r.width - 0.5);
        py.set((e.clientY - r.top) / r.height - 0.5);
      });
    };
    const onLeave = () => {
      px.set(0);
      py.set(0);
    };
    el.addEventListener('pointermove', onMove);
    el.addEventListener('pointerleave', onLeave);
    return () => {
      el.removeEventListener('pointermove', onMove);
      el.removeEventListener('pointerleave', onLeave);
    };
  }, [ref, reduce, px, py]);

  return { x, y };
}

function Hero() {
  // The real Google rating, when the server has it (same cached reply as the reviews section)
  const [googleRating, setGoogleRating] = useState(null);
  useEffect(() => {
    api('/testimonials/google').then((g) => g?.available && g.rating && setGoogleRating(g.rating)).catch(() => {});
  }, []);
  const ref = useRef(null);
  const reduce = useReducedMotion();
  const pointer = useHeroPointer(ref);
  // 0 when the hero is fully on screen, 1 once it has scrolled away
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const scroll = useSpring(scrollYProgress, { stiffness: 140, damping: 24 });
  const depth = reduce ? 0 : 1;

  // Far layer: background shapes drift against the pointer and sink on scroll
  const farX = useTransform(pointer.x, (v) => v * -36 * depth);
  const farY = useTransform([pointer.y, scroll], ([p, s]) => (p * -36 + s * 140) * depth);
  // Middle layer: the photo frame turns in 3D toward the pointer and tips back as you scroll
  // (on phones, the scroll part alone gives the depth)
  const sunY = useTransform(() => `calc(-50% - ${scroll.get() * 120 * depth}px)`);
  const tiltY = useTransform(pointer.x, (v) => v * 14 * depth);
  const tiltX = useTransform([pointer.y, scroll], ([p, s]) => (p * -12 + s * 16) * depth);

  return (
    <section ref={ref} className="relative overflow-hidden bg-section-warm">
      <motion.div aria-hidden="true" className="pointer-events-none absolute inset-0" style={{ x: farX, y: farY }}>
        <Blob tone="gold" size="w-96 h-96" className="-top-24 -left-24" />
        <Blob tone="brand" size="w-72 h-72" className="bottom-10 left-1/4" style={{ animationDelay: '-2s' }} />
      </motion.div>

      <div className="section py-10 sm:py-14 md:py-20 lg:py-24 grid lg:grid-cols-2 gap-8 lg:gap-10 items-center relative">
        <motion.div className="relative z-10" initial="hidden" animate="show" variants={HERO_GROUP} data-no-reveal>
          <motion.span className="chip-gold inline-flex items-center gap-2" variants={HERO_POP}>
            <Sparkle size={12} className="text-ink" /> Admissions open for 2026–27
          </motion.span>
          <h1 className="heading hero-title mt-4" aria-label="Where little dreamers become leaders.">
            {HERO_WORDS.map((w, i) => (
              <span key={i} className="inline-block overflow-hidden align-bottom pb-[0.14em] -mb-[0.14em]" aria-hidden="true">
                <motion.span className={`inline-block origin-bottom-left ${w.accent ? 'gradient-text' : ''}`} variants={HERO_WORD}>
                  {w.text}{i < HERO_WORDS.length - 1 ? '\u00A0' : ''}
                </motion.span>
              </span>
            ))}
          </h1>
          <motion.p className="mt-5 body-fluid text-ink/75 max-w-xl" variants={HERO_RISE}>
            A joyful preschool and daycare in Hyderabad, with two campuses.
            <span className="font-bold text-ink"> Born to Win</span>, every child, every day.
          </motion.p>
          <motion.div className="mt-6 sm:mt-7 flex flex-wrap gap-4" variants={HERO_RISE}>
            <Link to="/contact#book-visit" className="btn-primary w-full xs:w-auto">Book a campus visit</Link>
            <Link to="/admissions" className="btn-cool w-full xs:w-auto">See admissions</Link>
          </motion.div>

          <div className="mt-8 sm:mt-10 grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3">
            {stats.map((s) => (
              <div
                key={s.label}
                className={`relative rounded-2xl bg-white/95 p-2.5 sm:p-3 text-center border border-white/70 hover-lift`}
                style={{ boxShadow: '0 12px 24px -16px rgba(15, 45, 74,0.25)' }}
              >
                <div className={`mx-auto w-9 h-9 sm:w-10 sm:h-10 rounded-xl grid place-items-center mb-1 ${STAT_TONE[s.tone].bg}`}>
                  <Sparkle size={14} className={STAT_TONE[s.tone].text} />
                </div>
                <div className={`text-xl sm:text-2xl font-display font-extrabold ${STAT_TONE[s.tone].text}`}>
                  <AnimatedCounter to={s.value} suffix={s.suffix} />
                </div>
                <div className="text-[10px] sm:text-[11px] font-semibold text-ink/70 mt-0.5 leading-tight">{s.label}</div>
              </div>
            ))}
          </div>
        </motion.div>

        {/* perspective lives on this wrapper so the badges below can sit at real depth (translateZ) */}
        <div className="relative mx-2 sm:mx-auto w-auto sm:w-full max-w-xl lg:max-w-none" style={{ perspective: 1200 }}>
        {/* The logo's sun, rising behind the photos; it climbs a little as you scroll */}
        <motion.div className="absolute left-1/2 top-1/2 -z-0 w-[150%] max-w-[52rem] aspect-square" style={{ x: '-50%', y: sunY }}>
          <Sunburst className="h-full w-full" />
        </motion.div>
        <motion.div
          initial={{ opacity: 0, scale: 0.8, y: 60 }}
          animate={{ opacity: 1, scale: 1, y: 0 }}
          transition={{ type: 'spring', stiffness: 90, damping: 16, delay: 0.5 }}
          className="relative"
          style={{ rotateX: tiltX, rotateY: tiltY, transformStyle: 'preserve-3d' }}
        >
          <HeroCarousel slides={HERO_SLIDES} />

          {/* Near layer: badges float in front of the photo, so they shift more as it turns */}
          <div className="hidden sm:block absolute -left-4 -bottom-6" style={{ transform: 'translateZ(70px)' }}>
          <div className="flex rounded-2xl px-3 py-2.5 lg:px-4 lg:py-3 items-center gap-2 lg:gap-3 animate-float text-white"
               style={{ background: 'linear-gradient(135deg, #FF6A00 0%, #FF8F1F 100%)', boxShadow: '0 25px 50px -12px rgba(255, 106, 0,0.45)' }}>
            <span className="text-xl lg:text-2xl">🏆</span>
            <div className="text-xs lg:text-sm">
              <div className="font-bold">4+ Years</div>
              <div className="opacity-90">Experience</div>
            </div>
          </div>
          </div>
          <div className="absolute right-1 sm:-right-3 top-3 sm:top-6" style={{ transform: 'translateZ(50px)' }}>
          <div className="rounded-2xl bg-white px-2.5 py-1.5 sm:px-4 sm:py-3 flex items-center gap-1.5 sm:gap-3 ring-1 ring-gold/40"
               style={{ boxShadow: '0 25px 50px -12px rgba(255, 194, 26,0.45)' }}>
            <span className="text-base sm:text-2xl">⭐</span>
            <div className="text-[11px] sm:text-sm leading-tight">
              <div className="font-bold text-brand-700">{googleRating ? `${googleRating.toFixed(1)}/5` : 'Loved by'}</div>
              <div className="text-ink/70">{googleRating ? 'on Google' : 'families'}</div>
            </div>
          </div>
          </div>
          <div className="hidden md:block absolute right-6 -bottom-4" style={{ transform: 'translateZ(90px)' }}>
          <div className="flex rounded-2xl px-3 py-2.5 lg:px-4 lg:py-3 items-center gap-2 lg:gap-3 animate-float text-white"
               style={{ background: 'linear-gradient(135deg, #FFB000 0%, #F25C00 100%)', boxShadow: '0 25px 50px -12px rgba(255, 176, 0,0.45)', animationDelay: '1s' }}>
            <span className="text-xl lg:text-2xl">👩‍🏫</span>
            <div className="text-xs lg:text-sm">
              <div className="font-bold">Qualified</div>
              <div className="opacity-90">Teachers</div>
            </div>
          </div>
          </div>
        </motion.div>
        </div>
      </div>

      <WaveDivider from="transparent" to="#FFFCF5" height={70} />
    </section>
  );
}

function AdmissionsBanner() {
  const perks = [
    'Limited Seats Available',
    'Daycare Available',
    'Playgroup to UKG',
    'Free Campus Visit',
  ];
  return (
    <section className="bg-section-cream py-10">
      <div className="section">
        <div className="relative overflow-hidden rounded-[1.5rem] sm:rounded-[2rem] p-5 sm:p-8 md:p-10 text-ink ring-1 ring-brand/15"
             style={{ background: 'linear-gradient(120deg, #FFE4C7 0%, #FFF1C2 100%)', backgroundSize: '220% 220%', animation: 'shimmer 10s ease-in-out infinite', boxShadow: '0 25px 60px -20px rgba(255, 106, 0,0.25)' }}>
          <div className="absolute -top-16 -right-16 w-56 h-56 rounded-full bg-brand/15 blur-2xl" />
          <div className="absolute -bottom-16 -left-10 w-64 h-64 rounded-full bg-indigo2/15 blur-2xl" />
          <div className="absolute top-4 left-4 opacity-70"><Sparkle size={18} className="text-brand" /></div>
          <div className="absolute top-12 right-24 opacity-80 animate-sparkle"><Sparkle size={12} className="text-amber-500" /></div>
          <div className="absolute bottom-10 left-32 opacity-60 animate-sparkle"><Sparkle size={16} className="text-indigo2" /></div>

          <div className="relative grid md:grid-cols-3 gap-6 items-center">
            <div className="md:col-span-2">
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white text-brand-700 text-sm font-bold ring-2 ring-brand/30 animate-pulseSoft">
                🎉 Admissions Open
              </div>
              <h2 className="font-display font-extrabold text-2xl sm:text-3xl md:text-4xl mt-3 text-ink">
                Reserve your child's seat for <span className="gradient-text">2026–27</span>
              </h2>
              <ul className="mt-4 grid sm:grid-cols-2 gap-x-6 gap-y-2.5 text-ink">
                {perks.map((p) => (
                  <li key={p} className="flex items-center gap-2">
                    <span className="w-6 h-6 grid place-items-center rounded-full text-white font-bold text-xs flex-shrink-0"
                          style={{ background: 'linear-gradient(135deg, #FF6A00 0%, #FF8F1F 100%)', boxShadow: '0 6px 16px -6px rgba(255, 106, 0,0.55)' }}>✓</span>
                    <span className="font-semibold">{p}</span>
                  </li>
                ))}
              </ul>
            </div>
            <div className="flex flex-col gap-3 md:items-end">
              <Link to="/admissions" className="btn-primary w-full md:w-auto">
                Apply Now →
              </Link>
              <Link to="/contact#book-visit" className="btn-secondary w-full md:w-auto">
                Book a Visit
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function PromoVideoSection() {
  const points = [
    { k: '4 classes', v: 'Playgroup, Nursery, LKG and UKG' },
    { k: 'Parent app', v: 'Class diary, attendance, calendar and fees' },
    { k: 'Free visit', v: 'Pick a time and come say hello' },
  ];
  return (
    <section className="relative overflow-hidden bg-section-warm">
      <Blob tone="gold" size="w-80 h-80" className="-top-24 -right-16" />
      <div className="section py-10 sm:py-16 relative grid md:grid-cols-2 gap-10 items-center">
        <div className="order-2 md:order-1">
          <span className="chip-gold">Watch · 36 seconds</span>
          <h2 className="heading text-3xl sm:text-4xl mt-3 text-ink">
            A peek inside <span className="gradient-text">Happy Little Leaders</span>
          </h2>
          <p className="mt-3 text-ink/80 max-w-prose">
            Our classes, the people who care for your child, and the parent app that keeps you close to their day.
          </p>
          <ul className="mt-5 space-y-3">
            {points.map((p) => (
              <li key={p.k} className="flex gap-3">
                <span className="mt-1 w-6 h-6 grid place-items-center rounded-full text-white font-bold text-xs flex-shrink-0"
                      style={{ background: 'linear-gradient(135deg, #FF6A00 0%, #FF8F1F 100%)' }}>✓</span>
                <span><span className="font-bold text-ink">{p.k}</span> <span className="text-ink/75">· {p.v}</span></span>
              </li>
            ))}
          </ul>
          <div className="mt-6 flex flex-wrap gap-3">
            <Link to="/contact#book-visit" className="btn-primary">Book a free campus visit</Link>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="btn-secondary inline-flex items-center gap-2">
              <WhatsAppIcon className="w-5 h-5" /> WhatsApp us
            </a>
          </div>
        </div>
        <div className="order-1 md:order-2">
          <PromoVideo />
        </div>
      </div>
    </section>
  );
}

function FounderSection() {
  const quals = [
    { text: 'M.Sc (Physics)', tone: 'chip-indigo' },
    { text: 'MBA (UK)', tone: 'chip-teal' },
    { text: 'M.Sc (Psychology)', tone: 'chip-gold' },
    { text: 'Six Sigma Black Belt', tone: 'chip' },
    { text: 'BA LLB', tone: 'chip-indigo' },
  ];
  return (
    <section className="relative overflow-hidden bg-section-cream">
      <Blob tone="gold" size="w-80 h-80" className="-top-20 left-10" />
      <Blob tone="coral" size="w-72 h-72" className="bottom-10 -right-20" style={{ animationDelay: '-6s' }} />

      <div className="section py-10 sm:py-16 relative">
        <SectionTitle eyebrow="Meet our founder" title="A vision built on love & learning" />
        <div className="grid md:grid-cols-5 gap-8 items-center">
          <div className="md:col-span-2 relative">
            <div className="absolute -inset-4 rounded-[2.5rem] -z-0"
                 style={{ background: 'linear-gradient(135deg, #FF6A00 0%, #FF8F1F 50%, #FFC21A 100%)', opacity: 0.25, filter: 'blur(20px)' }} />
            <div className="relative aspect-[4/5] rounded-[2rem] overflow-hidden bg-gradient-to-br from-peach to-sun"
                 style={{ boxShadow: '0 40px 80px -30px rgba(15, 45, 74,0.4)' }}>
              <SmartImage src={FOUNDER_IMAGE} alt="Anupama Iyalapaka — Founder" wrapClassName="w-full h-full" />
            </div>
            <div className="absolute -bottom-5 -right-5 hidden sm:block rounded-2xl px-4 py-3 text-white"
                 style={{ background: 'linear-gradient(135deg, #F25C00 0%, #FFB000 100%)', boxShadow: '0 25px 50px -12px rgba(242, 92, 0,0.45)' }}>
              <div className="text-xs font-semibold opacity-90">Founder</div>
              <div className="font-display font-extrabold">Anupama Iyalapaka</div>
            </div>
          </div>
          <div className="md:col-span-3">
            <h3 className="heading text-3xl gradient-text-cool">Anupama Iyalapaka</h3>
            <p className="mt-1 text-brand-700 font-semibold">Founder & Director, Happy Little Leaders</p>

            <div className="mt-4 flex flex-wrap gap-2">
              {quals.map((q) => (
                <span key={q.text} className={q.tone}>{q.text}</span>
              ))}
            </div>

            <div className="mt-6 space-y-4 text-ink/80">
              <p>
                <span className="font-bold text-ink">A warm welcome to every parent.</span> At Happy Little Leaders, we believe a child's earliest years are the most precious. I founded HLL to create a place where children are seen, heard and celebrated — every single day.
              </p>
              <p>
                <span className="font-bold text-ink">Our mission</span> is simple: nurture confident, curious and kind little humans through joyful, play-based learning, guided by qualified teachers in a safe, modern environment that parents can trust completely.
              </p>
            </div>

            <div className="mt-6 flex flex-wrap gap-3">
              <Link to="/about" className="btn-secondary">Learn more</Link>
              <Link to="/contact" className="btn-primary">Meet us in person</Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function WhyChooseUs() {
  const hllScore = compareRows.filter((r) => r.hll).length;
  const typScore = compareRows.filter((r) => r.typical).length;
  return (
    <section className="relative overflow-hidden bg-section-cool">
      <Blob tone="teal" size="w-80 h-80" className="-top-20 -left-20" />
      <Blob tone="indigo" size="w-72 h-72" className="-bottom-20 right-10" style={{ animationDelay: '-5s' }} />

      <div className="section py-10 sm:py-16 relative">
        <SectionTitle eyebrow="Why parents choose us" title="Happy Little Leaders vs typical preschool" subtitle="A side-by-side look at what makes HLL different." center />

        {/* Scoreboard */}
        <div className="flex justify-center items-stretch gap-3 sm:gap-4 mb-8" aria-label={`Score: Happy Little Leaders ${hllScore} of ${compareRows.length}, typical preschool ${typScore} of ${compareRows.length}`}>
          <div className="rounded-3xl px-5 sm:px-7 py-3 text-white text-center shadow-pop" style={{ background: 'linear-gradient(135deg, #FF6A00 0%, #E85A00 100%)' }}>
            <div className="font-display font-extrabold text-3xl sm:text-4xl tabular-nums leading-none">{hllScore}/{compareRows.length}</div>
            <div className="text-xs font-bold uppercase tracking-wider mt-1">HLL</div>
          </div>
          <div className="grid place-items-center font-display font-extrabold text-ink/70">vs</div>
          <div className="rounded-3xl px-5 sm:px-7 py-3 text-center bg-white ring-1 ring-ink/10">
            <div className="font-display font-extrabold text-3xl sm:text-4xl tabular-nums leading-none text-ink/70">{typScore}/{compareRows.length}</div>
            <div className="text-xs font-bold uppercase tracking-wider mt-1 text-ink/70">Typical</div>
          </div>
        </div>

        {/* Phones: one compact table, a row per feature */}
        <div className="md:hidden max-w-md mx-auto rounded-3xl bg-white border-2 border-ink/10 overflow-hidden" style={{ boxShadow: '0 22px 40px -28px rgba(15, 45, 74, 0.35)' }}>
          <div className="grid grid-cols-[1fr_4rem_4rem] items-center gap-2 bg-ink px-4 py-3 font-display text-sm font-bold text-white">
            <span>What you get</span>
            <span className="text-center text-gold">HLL</span>
            <span className="text-center text-white/80">Typical</span>
          </div>
          {compareRows.map((r, idx) => {
            const t = PLAY[r.tone];
            return (
              <div key={r.feature} className={`grid grid-cols-[1fr_4rem_4rem] items-center gap-2 px-4 py-3 ${idx % 2 ? 'bg-gold-50' : ''}`}>
                <span className="font-semibold text-ink text-sm flex items-center gap-2">
                  <span aria-hidden="true" className="w-7 h-7 shrink-0 rounded-lg grid place-items-center text-sm" style={{ background: t.bg }}>{r.icon}</span>
                  {r.feature}
                </span>
                {[r.hll, r.typical].map((yes, k) => (
                  <span key={k} className="flex justify-center">
                    <Mark yes={yes} strong={k === 0} />
                  </span>
                ))}
              </div>
            );
          })}
        </div>

        {/* Tablet+ : 3-column comparison */}
        <div className="hidden md:grid md:grid-cols-[1.4fr_1fr_1fr] gap-3 max-w-5xl mx-auto">
          <div className="hidden md:block" />
          <div className="rounded-2xl p-5 text-white text-center"
               style={{ background: 'linear-gradient(135deg, #FF6A00 0%, #E85A00 100%)', boxShadow: '0 25px 50px -12px rgba(255, 106, 0,0.45)' }}>
            <div className="text-2xl" aria-hidden="true">🌟</div>
            <div className="font-display font-extrabold text-lg mt-1">Happy Little Leaders</div>
          </div>
          <div className="rounded-2xl p-5 text-center bg-white/85 ring-1 ring-ink/10">
            <div className="text-2xl" aria-hidden="true">🏫</div>
            <div className="font-display font-extrabold text-lg mt-1 text-ink/70">Typical Preschool</div>
          </div>

          {compareRows.map((r) => (
            <ComparisonRow key={r.feature} row={r} />
          ))}
        </div>
      </div>
    </section>
  );
}

function Mark({ yes, strong }) {
  if (!yes) {
    return (
      <span role="img" aria-label="No" className="w-9 h-9 rounded-full grid place-items-center font-bold" style={{ background: PLAY.berry.bg, color: PLAY.berry.deep }}>×</span>
    );
  }
  return (
    <span
      role="img"
      aria-label="Yes"
      className="w-9 h-9 rounded-full grid place-items-center font-bold"
      style={strong
        ? { background: PLAY.mint.deep, color: '#fff', boxShadow: '0 10px 24px -8px rgba(17, 112, 74, 0.55)' }
        : { background: PLAY.mint.bg, color: PLAY.mint.deep }}
    >
      ✓
    </span>
  );
}

function ComparisonRow({ row }) {
  const t = PLAY[row.tone];
  return (
    <>
      <div className="group rounded-2xl p-3.5 flex items-center gap-3 font-semibold text-ink bg-white ring-1 ring-ink/5 transition-colors hover:ring-2" style={{ '--tw-ring-color': t.solid }}>
        <span aria-hidden="true" className="w-10 h-10 shrink-0 rounded-xl grid place-items-center text-xl transition-transform duration-300 group-hover:-rotate-6 group-hover:scale-110" style={{ background: t.bg }}>
          {row.icon}
        </span>
        {row.feature}
      </div>
      <div className="rounded-2xl p-3.5 grid place-items-center" style={{ background: 'linear-gradient(135deg, rgba(255, 106, 0,0.1) 0%, rgba(255, 194, 26,0.12) 100%)' }}>
        <Mark yes={row.hll} strong />
      </div>
      <div className="rounded-2xl p-3.5 grid place-items-center bg-white/85 ring-1 ring-ink/10">
        <Mark yes={row.typical} />
      </div>
    </>
  );
}

function DaycareSection() {
  const features = [
    'Hygienic Environment',
    'Safe Premises',
    'Motherly Care',
    'Healthy Snacks',
    'Homework Support',
    'Play Activities',
  ];
  return (
    <section className="relative overflow-hidden bg-section-warm">
      <Blob tone="coral" size="w-80 h-80" className="-top-10 -right-20" />
      <Blob tone="leaf" size="w-64 h-64" className="bottom-10 -left-10" style={{ animationDelay: '-3s' }} />

      <div className="section py-10 sm:py-16 relative">
        <div className="grid md:grid-cols-2 gap-8 items-center">
          <div className="grid grid-cols-2 gap-3 relative">
            <div className="absolute -inset-2 rounded-[2.5rem] -z-0"
                 style={{ background: 'linear-gradient(135deg, #FFC21A 0%, #FF8F1F 100%)', opacity: 0.25, filter: 'blur(24px)' }} />
            {DAYCARE_IMAGES.map((src, idx) => (
              <SmartImage
                key={src}
                src={src}
                alt={`Daycare ${idx + 1}`}
                wrapClassName={`relative rounded-3xl ring-4 ring-white ${idx === 0 ? 'aspect-[4/5] row-span-2' : 'aspect-square'}`}
              />
            ))}
          </div>
          <div>
            <span className="chip-teal">Daycare</span>
            <h2 className="heading text-3xl sm:text-4xl mt-3">
              Daycare with <span className="gradient-text">motherly care</span>
            </h2>
            <p className="mt-3 text-ink/70">
              A second home for your little one — warm, safe and joyful from morning to evening.
            </p>

            <div className="mt-5 grid sm:grid-cols-2 gap-3 text-sm">
              <div className="rounded-2xl p-4 text-white" style={{ background: PLAY.sky.deep, boxShadow: '0 18px 40px -16px rgba(21, 90, 156,0.55)' }}>
                <div className="text-xs font-semibold uppercase opacity-90">Age</div>
                <div className="font-bold text-lg">1.5 years and above</div>
              </div>
              <div className="rounded-2xl p-4 text-white" style={{ background: PLAY.tangerine.deep, boxShadow: '0 18px 40px -16px rgba(179, 66, 0,0.55)' }}>
                <div className="text-xs font-semibold uppercase opacity-90">Timings</div>
                <div className="font-bold text-lg">8:30 AM – 7:00 PM</div>
              </div>
            </div>

            <ul className="mt-5 grid sm:grid-cols-2 gap-x-4 gap-y-2">
              {features.map((f) => (
                <li key={f} className="flex items-center gap-2 text-ink/80">
                  <span className="w-5 h-5 rounded-full text-white grid place-items-center text-xs font-bold"
                        style={{ background: 'linear-gradient(135deg, #FFD23F 0%, #FFB000 100%)' }}>✓</span>
                  {f}
                </li>
              ))}
            </ul>

            <div className="mt-6">
              <Link to="/contact#book-visit" className="btn-primary">Book a daycare tour</Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

function ActivitiesSection() {
  return (
    <section className="relative overflow-hidden bg-section-indigo">
      <Blob tone="indigo" size="w-80 h-80" className="-top-20 right-10" />
      <Blob tone="teal" size="w-72 h-72" className="-bottom-20 left-10" style={{ animationDelay: '-6s' }} />

      <div className="section py-10 sm:py-16 relative">
        <SectionTitle eyebrow="A day at HLL" title="Activities that spark wonder" subtitle="Play on the outside, learning on the inside. Hover or tap a card to see the secret." center />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {activities.map((a) => <ActivityCard key={a.key} a={a} />)}
        </div>
      </div>
    </section>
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
      className={`group relative text-left rounded-4xl overflow-hidden hover-lift w-full min-w-0 ${open ? 'is-open' : ''}`}
      style={{ background: t.bg, boxShadow: '0 20px 50px -25px rgba(15, 45, 74,0.35)' }}
    >
      <div className="relative overflow-hidden">
        <SmartImage src={ACTIVITY_IMAGES[a.key]} alt="" wrapClassName="aspect-[4/3]" className="group-hover:scale-110 transition duration-500" />
        <span aria-hidden="true" className="absolute top-3 left-3 w-10 h-10 rounded-2xl grid place-items-center text-xl bg-white shadow-soft transition-transform duration-300 group-hover:-rotate-12">{a.icon}</span>
        <span
          className="absolute inset-x-0 bottom-0 p-3 sm:p-4 text-white text-xs sm:text-sm font-bold translate-y-full group-hover:translate-y-0 group-[.is-open]:translate-y-0 group-focus-visible:translate-y-0 transition-transform duration-300"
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

function VirtualTour() {
  const [open, setOpen] = useState(false);
  return (
    <section className="relative overflow-hidden bg-section-cool py-16">
      <DotGrid />
      <Blob tone="indigo" size="w-80 h-80" className="-top-20 -left-20" />
      <Blob tone="teal" size="w-80 h-80" className="-bottom-20 -right-20" style={{ animationDelay: '-6s' }} />

      <div className="section relative grid items-center gap-8 lg:grid-cols-2 lg:gap-12">
        <div className="text-center lg:text-left">
          <span className="chip-indigo inline-flex items-center gap-2"><Sparkle size={12} /> Take a peek</span>
          <h2 className="font-display font-extrabold text-3xl sm:text-5xl mt-3 text-ink">
            Virtual <span className="gradient-text-cool">campus tour</span>
          </h2>
          <p className="mt-3 text-ink/70 max-w-md mx-auto lg:mx-0">A quick walkthrough of our campuses, classrooms and play areas.</p>
          <div className="mt-6 flex flex-wrap justify-center gap-3 lg:justify-start">
            <Link to="/contact#book-visit" className="btn-primary">Book a visit in person</Link>
            <a href={`https://www.youtube.com/shorts/${TOUR_VIDEO_ID}`} target="_blank" rel="noopener noreferrer" className="btn-ghost">Open on YouTube</a>
          </div>
        </div>

        {/* The tour is a vertical 9:16 video, so the frame is portrait and never taller than the screen */}
        <div
          className="relative mx-auto aspect-[9/16] w-full overflow-hidden rounded-[2rem] bg-ink ring-4 ring-white"
          style={{ maxWidth: 'min(24rem, calc((100svh - 7rem) * 9 / 16))', boxShadow: '0 10px 0 #FFC21A, 0 40px 80px -30px rgba(15, 45, 74, 0.5)' }}
          data-no-fx
        >
          {!open ? (
            <button type="button" onClick={() => setOpen(true)} className="group absolute inset-0 block h-full w-full" aria-label="Play campus tour video">
              <img src={TOUR_THUMB} alt="Children playing in the indoor play area" className="absolute inset-0 !h-full w-full object-cover transition duration-500 group-hover:scale-105" />
              <div className="absolute inset-0 bg-ink/25 grid place-items-center">
                <div className="w-20 h-20 rounded-full grid place-items-center animate-pulseSoft group-hover:scale-110 transition text-ink bg-gold"
                     style={{ boxShadow: '0 6px 0 #E5A800, 0 25px 50px -12px rgba(15, 45, 74, 0.6)' }}>
                  <span className="text-3xl ml-1" aria-hidden="true">▶</span>
                </div>
              </div>
              <div className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-ink/85 to-transparent p-5 pt-12 text-white text-left">
                <div className="text-sm font-semibold opacity-85">Watch now</div>
                <div className="text-2xl font-display font-extrabold leading-tight">Inside Happy Little Leaders</div>
              </div>
            </button>
          ) : (
            <iframe
              title="Happy Little Leaders campus tour"
              src={`https://www.youtube.com/embed/${TOUR_VIDEO_ID}?autoplay=1&rel=0&playsinline=1&modestbranding=1&vq=hd1080`}
              className="absolute inset-0 !h-full w-full border-0"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; fullscreen"
              allowFullScreen
              data-no-reveal
            />
          )}
        </div>
      </div>
    </section>
  );
}

function SafetySection() {
  return (
    <section className="relative overflow-hidden bg-section-cream">
      <Blob tone="brand" size="w-72 h-72" className="-top-20 -left-20" />
      <Blob tone="teal" size="w-72 h-72" className="-bottom-20 -right-20" style={{ animationDelay: '-7s' }} />

      <div className="section py-10 sm:py-16 relative">
        <SectionTitle eyebrow="Safety & Hygiene" title="A campus you can trust" subtitle="The things parents worry about most, and what we do about each one." center />
        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 sm:gap-4">
          {safetyItems.map((i) => {
            const t = PLAY[i.tone];
            return (
              <div key={i.key} className="group relative overflow-hidden rounded-3xl p-4 sm:p-6 hover-lift" style={{ background: t.bg }}>
                <span aria-hidden="true" className="absolute -right-6 -bottom-6 w-28 h-28 rounded-full opacity-20 transition-transform duration-500 group-hover:scale-150" style={{ background: t.solid }} />
                <div className="relative flex items-start justify-between gap-2">
                  <span aria-hidden="true" className="w-12 h-12 sm:w-14 sm:h-14 rounded-2xl grid place-items-center text-2xl sm:text-3xl bg-white shadow-soft transition-transform duration-300 group-hover:-rotate-6">
                    {i.icon}
                  </span>
                  <span className="hidden sm:inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-bold uppercase tracking-wider bg-white" style={{ color: t.deep }}>
                    ✓ In place
                  </span>
                </div>
                <h3 className="relative mt-4 font-display font-extrabold text-base leading-tight sm:text-xl" style={{ color: t.deep }}>{i.title}</h3>
                <p className="relative text-xs sm:text-sm text-ink/75 mt-1.5">{i.body}</p>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

// Reviews: the school's Google reviews (read through Google's API and credited
// to Google) and reviews parents write from their dashboard once the office
// approves them. Nothing here is written by the school itself.
const REVIEW_TONES = ['berry', 'sky', 'grape', 'mint', 'sun', 'tangerine'];
const GOOGLE_SEARCH_URL = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent('Happy Little Leaders preschool Hyderabad')}`;
const clip = (t, n = 320) => (t.length > n ? `${t.slice(0, t.lastIndexOf(' ', n))}…` : t);

function useReviews() {
  const [state, setState] = useState({ loaded: false, google: null, parents: [] });
  useEffect(() => {
    Promise.all([api('/testimonials/google').catch(() => null), api('/testimonials').catch(() => [])]).then(([google, parents]) =>
      setState({ loaded: true, google: google?.available ? google : null, parents: parents || [] })
    );
  }, []);
  const list = [
    ...(state.google?.reviews || []).map((r) => ({
      id: r.id, name: r.author, text: r.text, rating: r.rating, source: 'google', when: r.when, url: r.url, authorUrl: r.authorUrl,
    })),
    ...state.parents.map((r) => ({ ...r, source: 'parent' })),
  ].map((r, n) => ({ ...r, tone: REVIEW_TONES[n % REVIEW_TONES.length] }));
  return { ...state, list };
}

function ReviewsSection() {
  const { loaded, google, parents, list } = useReviews();
  const [i, setI] = useState(0);
  const [paused, setPaused] = useState(false);
  const reduce = useReducedMotion();
  useEffect(() => {
    if (paused || reduce || list.length < 2) return undefined;
    const id = setTimeout(() => setI((v) => (v + 1) % list.length), 6500);
    return () => clearTimeout(id);
  }, [i, paused, reduce, list.length]);

  if (!loaded) return null;

  // The headline rating: Google's when there is one, otherwise the parents' own
  const parentAverage = parents.length ? parents.reduce((s, r) => s + r.rating, 0) / parents.length : null;
  const badge = google?.rating
    ? { rating: google.rating, label: `from ${google.count} Google review${google.count === 1 ? '' : 's'}`, href: google.places?.[0]?.url || GOOGLE_SEARCH_URL }
    : parentAverage
      ? { rating: Math.round(parentAverage * 10) / 10, label: `from ${parents.length} parent${parents.length === 1 ? '' : 's'}` }
      : null;

  const r = list.length ? list[i % list.length] : null;
  const t = r ? PLAY[r.tone] : null;

  return (
    <section className="relative overflow-hidden bg-section-warm">
      <Blob tone="gold" size="w-72 h-72" className="-top-10 left-10" />
      <Blob tone="coral" size="w-72 h-72" className="-bottom-10 -right-10" style={{ animationDelay: '-4s' }} />

      <div className="section py-10 sm:py-16 relative">
        <SectionTitle eyebrow="From our parents" title="Stories that make us smile" center />

        {badge && (
          <div className="text-center mb-6">
            {(() => {
              const inner = (
                <>
                  <Stars n={Math.round(badge.rating)} />
                  <span className="font-display font-extrabold text-xl text-brand-700">{badge.rating.toFixed(1)}/5</span>
                  <span className="text-sm text-ink/70">{badge.label}</span>
                </>
              );
              const cls = 'inline-flex items-center gap-3 rounded-full bg-white px-5 py-2 ring-1 ring-gold/30';
              const style = { boxShadow: '0 12px 30px -10px rgba(255, 194, 26,0.5)' };
              return badge.href ? (
                <a href={badge.href} target="_blank" rel="noopener noreferrer" className={`${cls} hover:ring-gold`} style={style}>{inner}</a>
              ) : (
                <div className={cls} style={style}>{inner}</div>
              );
            })()}
          </div>
        )}

        {!r ? (
          <div className="max-w-xl mx-auto rounded-4xl bg-white p-8 text-center shadow-premium">
            <p className="text-lg font-semibold text-ink">See what families say about Happy Little Leaders on Google.</p>
            <a href={GOOGLE_SEARCH_URL} target="_blank" rel="noopener noreferrer" className="btn-primary mt-5 inline-flex">
              Read our Google reviews
            </a>
          </div>
        ) : (
          <div
            className="relative max-w-3xl mx-auto"
            onMouseEnter={() => setPaused(true)}
            onMouseLeave={() => setPaused(false)}
            onFocus={() => setPaused(true)}
            onBlur={() => setPaused(false)}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.figure
                key={r.id || i}
                className="relative overflow-hidden rounded-4xl p-7 sm:p-10 text-center shadow-premium"
                style={{ background: t.bg }}
                initial={{ opacity: 0, y: 16, rotate: -1 }}
                animate={{ opacity: 1, y: 0, rotate: 0 }}
                exit={{ opacity: 0, y: -12, rotate: 1 }}
                transition={{ type: 'spring', stiffness: 220, damping: 24 }}
                aria-live="polite"
              >
                <span aria-hidden="true" className="absolute -top-3 left-4 font-display text-[9rem] leading-none opacity-25" style={{ color: t.solid }}>“</span>
                <Stars n={r.rating} className="justify-center relative" />
                <blockquote className="relative text-lg sm:text-xl text-ink mt-3 min-h-[5rem] font-semibold leading-relaxed">{clip(r.text)}</blockquote>
                <figcaption className="relative mt-5 inline-flex items-center gap-3">
                  <span aria-hidden="true" className="w-11 h-11 rounded-full grid place-items-center text-white font-display font-extrabold" style={{ background: t.deep }}>
                    {r.name[0]}
                  </span>
                  <span className="text-left">
                    {r.source === 'google' && r.authorUrl ? (
                      <a href={r.authorUrl} target="_blank" rel="noopener noreferrer" className="block font-bold text-ink hover:underline">{r.name}</a>
                    ) : (
                      <span className="block font-bold text-ink">{r.name}</span>
                    )}
                    <span className="block text-xs font-semibold" style={{ color: t.deep }}>
                      {r.source === 'google' ? (
                        <>
                          Google review{r.when ? ` · ${r.when}` : ''} ·{' '}
                          <a href={r.url} target="_blank" rel="noopener noreferrer" className="underline">Read on Google</a>
                        </>
                      ) : 'HLL parent'}
                    </span>
                  </span>
                </figcaption>
              </motion.figure>
            </AnimatePresence>

            {list.length > 1 && (
              <div className="flex flex-wrap justify-center gap-2 mt-6" role="group" aria-label="Choose a review">
                {list.map((rv, idx) => {
                  const on = idx === i % list.length;
                  const tt = PLAY[rv.tone];
                  return (
                    <button
                      key={rv.id || idx}
                      type="button"
                      onClick={() => setI(idx)}
                      aria-label={`Review from ${rv.name}`}
                      aria-pressed={on}
                      className="w-10 h-10 rounded-full grid place-items-center font-display font-extrabold text-sm ring-2 ring-white transition-all"
                      style={on
                        ? { background: tt.deep, color: '#fff', transform: 'translateY(-4px) scale(1.1)', boxShadow: '0 10px 20px -8px rgba(15,45,74,0.5)' }
                        : { background: tt.bg, color: tt.deep }}
                    >
                      {rv.name[0]}
                    </button>
                  );
                })}
              </div>
            )}
            {google && (
              <p className="mt-4 text-center text-xs text-ink/60">
                Reviews from Google.{' '}
                <a href={google.places?.[0]?.url || GOOGLE_SEARCH_URL} target="_blank" rel="noopener noreferrer" className="underline">See all on Google Maps</a>
              </p>
            )}
          </div>
        )}
      </div>
    </section>
  );
}

function Stars({ n, className = '' }) {
  return (
    <div className={`flex gap-0.5 ${className}`}>
      {Array.from({ length: 5 }).map((_, idx) => (
        <span key={idx} className={idx < n ? 'text-gold' : 'text-ink/15'}>★</span>
      ))}
    </div>
  );
}

function QuickContact() {
  return (
    <section className="section py-12">
      <div className="relative rounded-4xl p-6 sm:p-8 md:p-10 text-white overflow-hidden"
           style={{ background: '#0F2D4A', boxShadow: '0 25px 60px -20px rgba(15, 45, 74,0.55)' }}>
        <div aria-hidden="true" className="absolute -top-20 -right-10 w-72 h-72 rounded-full blur-3xl opacity-50" style={{ background: '#FF6A00' }} />
        <div aria-hidden="true" className="absolute -bottom-24 -left-10 w-72 h-72 rounded-full blur-3xl opacity-30" style={{ background: PLAY.grape.solid }} />
        <div className="relative grid md:grid-cols-3 gap-6 items-center">
          <div className="md:col-span-2">
            <span className="inline-flex items-center gap-2 rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wider bg-white/10 ring-1 ring-white/20 text-gold">
              <span aria-hidden="true">💬</span> We reply fast
            </span>
            <h2 className="heading text-2xl sm:text-3xl text-white mt-3">Got questions? We'd love to chat.</h2>
            <p className="text-white/85 mt-2 max-w-lg">Call us, WhatsApp, or schedule a campus visit at either branch. No question is too small.</p>
          </div>
          <div className="flex flex-col gap-2">
            {PHONES.map((p) => (
              <a key={p} href={`tel:+91${p}`} className="rounded-full px-5 py-3 bg-white/15 hover:bg-white/25 ring-1 ring-white/30 backdrop-blur font-semibold transition flex items-center gap-2">
                <PhoneIcon className="h-5 w-5" /> {p}
              </a>
            ))}
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="rounded-full px-5 py-3 font-semibold transition flex items-center gap-2 text-ink font-bold hover:scale-105" style={{ background: '#25D366' }}>
              <WhatsAppIcon className="h-5 w-5" /> Chat on WhatsApp
            </a>
            <Link to="/contact#book-visit" className="rounded-full px-5 py-3 bg-white text-ink font-bold text-center hover:scale-105 transition">
              Book a Visit
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function BranchPreview() {
  return (
    <section className="relative overflow-hidden bg-section-cool">
      <div className="section py-10 sm:py-16 relative">
        <SectionTitle eyebrow="Two campuses" title="Visit us in Hyderabad" center />
        <div className="grid md:grid-cols-2 gap-6">
          {BRANCHES.map((b, idx) => {
            const t = PLAY[idx % 2 ? 'berry' : 'sky'];
            return (
              <div key={b.name} className="group relative overflow-hidden rounded-4xl hover-lift min-w-0"
                   style={{ background: t.bg, boxShadow: '0 20px 50px -25px rgba(15, 45, 74,0.35)' }}>
                <div className="flex items-center gap-3 px-5 sm:px-6 py-4">
                  <span className="w-11 h-11 shrink-0 rounded-2xl grid place-items-center text-white font-display font-extrabold text-lg" style={{ background: t.deep }}>{idx + 1}</span>
                  <div className="min-w-0">
                    <div className="text-xs font-bold uppercase tracking-wider" style={{ color: t.deep }}>Campus {idx + 1}</div>
                    <h3 className="heading text-xl sm:text-2xl leading-tight">{b.short}</h3>
                  </div>
                  <span aria-hidden="true" className="ml-auto text-3xl transition-transform duration-300 group-hover:-translate-y-1 group-hover:rotate-6">📍</span>
                </div>
                <div className="mx-3 rounded-3xl overflow-hidden ring-4 ring-white bg-white">
                  <iframe title={`Map: ${b.name}`} src={b.mapsEmbed} className="block w-full h-48 sm:h-56 border-0" loading="lazy" referrerPolicy="no-referrer-when-downgrade" />
                </div>
                <div className="p-5 sm:p-6">
                  <p className="text-ink/80 font-semibold">{b.address}</p>
                  <div className="flex gap-2 mt-4 flex-wrap">
                    <a href={b.directions} target="_blank" rel="noreferrer" className="btn !py-2 !px-4 text-sm text-white" style={{ background: t.deep }}>Get Directions</a>
                    <Link to="/contact" className="btn-secondary !py-2 !px-4 text-sm">Contact</Link>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
