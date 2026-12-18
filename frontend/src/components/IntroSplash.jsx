import { useCallback, useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { PHONE_MAX_WIDTH, POSTER, POSTER_WIDE, SOURCES, SOURCES_WIDE, pickSource } from '../lib/promoVideo.js';

const TITLE = 'Happy Little Leaders';
const HOLD_MS = 1900; // logo and name on screen before the flight starts
const EASE_OUT = [0.23, 1, 0.32, 1];
const FLIGHT = [0.65, 0, 0.35, 1]; // moving across the screen: ease in and out

// The navbar marks its logo with this attribute; while the intro runs the
// html element carries .intro-running, which hides it (see index.css).
const TARGET = '[data-intro-logo] img';

function measureStart() {
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const size = Math.round(Math.min(vw * 0.42, vh * 0.32, 190));
  return { size, left: (vw - size) / 2, top: vh * 0.4 - size / 2 };
}

const VIDEO_START_TIMEOUT_MS = 5000; // if the video hasn't started by then, show the Play button

/**
 * Opening sequence, once per browser session: the admissions video plays full screen
 * (muted, as browsers require for autoplay; "Sound on" and "Skip" buttons), and as it ends
 * on its cream end card it fades into the logo scene below, which then flies the logo
 * into the navbar. If the video can't play, the logo scene starts straight away.
 */
export default function IntroSplash({ onReveal, onDone }) {
  const [phase, setPhase] = useState('video'); // 'video' → 'logo'
  const toLogo = useCallback(() => setPhase('logo'), []);

  // Page stays covered and still for the whole opening, video included
  useEffect(() => {
    document.documentElement.classList.add('intro-running');
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
      document.documentElement.classList.remove('intro-running');
    };
  }, []);

  return (
    <>
      {phase === 'logo' && <LogoScene onReveal={onReveal} onDone={onDone} />}
      <AnimatePresence>
        {phase === 'video' && <VideoScene key="video" onEnd={toLogo} />}
      </AnimatePresence>
    </>
  );
}

function VideoScene({ onEnd }) {
  const ref = useRef(null);
  // Landscape screens get the landscape cut; phones and tall windows get the vertical one
  const [wide] = useState(() => window.innerWidth > window.innerHeight);
  const [src] = useState(() => wide
    ? pickSource(Math.min(window.innerWidth, (window.innerHeight * 16) / 9), SOURCES_WIDE)
    : pickSource(Math.min(window.innerWidth, (window.innerHeight * 9) / 16), SOURCES, PHONE_MAX_WIDTH));
  const poster = wide ? POSTER_WIDE : POSTER;
  // 'loading' → 'playing'; 'blocked' when the browser won't autoplay (iPhone Low Power Mode,
  // autoplay switched off, some in-app browsers) — then a tap on Play starts it, with sound.
  const [state, setState] = useState('loading');
  const [muted, setMuted] = useState(true);
  const ended = useRef(false);
  const end = useCallback(() => {
    if (ended.current) return;
    ended.current = true;
    onEnd();
  }, [onEnd]);

  useEffect(() => {
    const v = ref.current;
    if (!v) return undefined;
    v.defaultMuted = true;
    v.muted = true;
    const p = v.play();
    if (p && p.catch) p.catch(() => setState((s) => (s === 'playing' ? s : 'blocked')));
    // Still nothing after a while (slow network, a silent block): offer the Play button
    const t = setTimeout(() => setState((s) => (s === 'loading' ? 'blocked' : s)), VIDEO_START_TIMEOUT_MS);
    const onKey = (e) => { if (e.key === 'Escape') end(); };
    window.addEventListener('keydown', onKey);
    return () => { clearTimeout(t); window.removeEventListener('keydown', onKey); };
  }, [end]);

  const playByTap = () => {
    const v = ref.current;
    if (!v) return;
    v.muted = false; // a tap allows sound
    setMuted(false);
    const p = v.play();
    if (p && p.catch) p.catch(() => { v.muted = true; setMuted(true); v.play().catch(end); });
  };

  const toggleSound = () => {
    const v = ref.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
  };

  const playing = state === 'playing';
  return (
    <motion.div
      className="fixed inset-0 z-[95] overflow-hidden bg-cream"
      initial={{ opacity: 1 }}
      exit={{ opacity: 0, transition: { duration: 0.6, ease: 'easeOut' } }}
      data-no-reveal
      data-no-fx
    >
      {/* Whatever the screen shape, the whole video shows; this warm sky (the video's own
          colours) fills the space around it: sides on wide screens, top and bottom on tall phones */}
      <div aria-hidden="true" className="absolute inset-0"
           style={{ background: 'radial-gradient(60% 45% at 50% 38%, rgba(255,194,26,0.35) 0%, rgba(255,194,26,0) 100%), linear-gradient(180deg, #FFF8EE 0%, #FFE9CF 55%, #FFB36B 100%)' }} />
      {/* Our own copy of the poster, so the screen is never empty while the video loads or waits for a tap
          (iOS doesn't always paint the video's poster before playback) */}
      <img src={poster} alt="" aria-hidden="true" className="absolute inset-0 h-full w-full object-contain" />
      <video
        ref={ref}
        className="absolute inset-0 h-full w-full object-contain"
        src={src}
        poster={poster}
        autoPlay
        muted
        playsInline
        preload="auto"
        onPlaying={() => setState('playing')}
        onEnded={end}
        onError={end}
        aria-label="Happy Little Leaders admissions video"
      />

      {state === 'blocked' && (
        <div className="absolute inset-0 grid place-items-center pointer-events-none">
        <motion.button
          type="button"
          onClick={playByTap}
          className="pointer-events-auto inline-flex items-center gap-3 rounded-full bg-brand px-7 py-4 font-display text-xl font-extrabold text-white shadow-2xl focus-visible:outline focus-visible:outline-4 focus-visible:outline-white"
          style={{ boxShadow: '0 10px 0 #B34200, 0 30px 50px -10px rgba(179,66,0,0.55)' }}
          initial={{ opacity: 0, scale: 0.85 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ type: 'spring', stiffness: 260, damping: 18 }}
        >
          <svg width="22" height="22" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9.5-5.5z" fill="currentColor" /></svg>
          Play video
        </motion.button>
        </div>
      )}

      <div
        className="absolute inset-x-0 bottom-0 flex items-end justify-between gap-3 p-4 sm:p-6"
        style={{ paddingBottom: 'max(1rem, env(safe-area-inset-bottom))' }}
      >
        <motion.button type="button" onClick={toggleSound} aria-pressed={!muted}
                className="h-11 px-4 inline-flex items-center gap-2 rounded-full bg-white/85 text-ink text-sm font-bold shadow-lg backdrop-blur hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: playing ? 1 : 0, y: playing ? 0 : 10 }}
                transition={{ duration: 0.4, delay: playing ? 0.6 : 0, ease: EASE_OUT }}
                style={{ pointerEvents: playing ? 'auto' : 'none' }}
                tabIndex={playing ? 0 : -1}>
          <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
            <path d="M2 6h3l4-3v10l-4-3H2z" fill="currentColor" />
            {muted
              ? <path d="M11 6l4 4M15 6l-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
              : <path d="M11.5 5.5a3.5 3.5 0 0 1 0 5M13 3.5a6 6 0 0 1 0 9" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" />}
          </svg>
          {muted ? 'Sound on' : 'Mute'}
        </motion.button>
        {/* Skip is there from the start, so nobody is ever stuck on the opening */}
        <motion.button type="button" onClick={end}
                className="h-11 px-5 inline-flex items-center gap-2 rounded-full bg-ink/85 text-white text-sm font-bold shadow-lg backdrop-blur hover:bg-ink focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.4, delay: 0.4, ease: EASE_OUT }}>
          Skip
          <svg width="14" height="14" viewBox="0 0 16 16" aria-hidden="true"><path d="M3 2.5v11l7-5.5zM11.5 2.5h2v11h-2z" fill="currentColor" /></svg>
        </motion.button>
      </div>
    </motion.div>
  );
}

/**
 * Opening logo transition, shown once per browser session. The logo pops in
 * at the centre with the school name under it, then flies up into its place
 * in the navbar while the cover fades and the page appears behind it.
 * Click, tap or any key skips straight to the flight.
 *
 * onReveal fires as the flight starts (mount the page then, so its own
 * entrance plays as it's uncovered); onDone fires once the logo has landed.
 */
function LogoScene({ onReveal, onDone }) {
  const [start] = useState(measureStart);
  const [flight, setFlight] = useState(null); // { x, y, scale } once leaving
  const left = useRef(false);
  const finished = useRef(false);

  // Corner radius that matches the navbar logo (rounded-2xl) once scaled down
  const [radius] = useState(() => {
    const t = document.querySelector(TARGET);
    const w = t ? t.getBoundingClientRect().width : 40;
    return (16 * start.size) / w;
  });

  const leave = useCallback(() => {
    if (left.current) return;
    left.current = true;
    const t = document.querySelector(TARGET);
    if (t) {
      const r = t.getBoundingClientRect();
      setFlight({
        x: r.left + r.width / 2 - (start.left + start.size / 2),
        y: r.top + r.height / 2 - (start.top + start.size / 2),
        scale: r.width / start.size,
        found: true,
      });
    } else {
      setFlight({ x: 0, y: 0, scale: 0.6, found: false });
    }
    onReveal();
  }, [onReveal, start]);

  useEffect(() => {
    const timer = setTimeout(leave, HOLD_MS);
    window.addEventListener('keydown', leave);
    return () => {
      clearTimeout(timer);
      window.removeEventListener('keydown', leave);
    };
  }, [leave]);

  const leaving = flight !== null;

  return (
    <div
      role="presentation"
      onClick={leave}
      className={`fixed inset-0 z-[90] ${leaving ? 'pointer-events-none' : 'cursor-pointer'}`}
      data-no-reveal
      data-no-fx
    >
      {/* Cream cover with a warm glow behind the logo; fades as the logo flies */}
      <motion.div
        aria-hidden="true"
        className="absolute inset-0 bg-cream"
        style={{
          backgroundImage:
            'radial-gradient(40% 35% at 50% 40%, rgba(255, 194, 26, 0.35) 0%, rgba(255, 194, 26, 0) 100%)',
        }}
        initial={{ opacity: 1 }}
        animate={{ opacity: leaving ? 0 : 1 }}
        transition={{ duration: 0.55, delay: leaving ? 0.1 : 0, ease: 'easeOut' }}
      />

      {/* The logo: pops in, then travels to the navbar and shrinks to its size */}
      <motion.div
        className="absolute"
        style={{ left: start.left, top: start.top, width: start.size, height: start.size }}
        initial={{ scale: 0.4, opacity: 0, x: 0, y: 0 }}
        animate={
          leaving
            ? { x: flight.x, y: flight.y, scale: flight.scale, opacity: flight.found ? 1 : 0 }
            : { scale: 1, opacity: 1, x: 0, y: 0 }
        }
        transition={
          leaving
            ? { duration: 0.75, ease: FLIGHT }
            : { scale: { type: 'spring', stiffness: 260, damping: 18, delay: 0.15 }, opacity: { duration: 0.25, delay: 0.15 } }
        }
        onAnimationComplete={() => {
          if (left.current && !finished.current) {
            finished.current = true;
            onDone();
          }
        }}
      >
        {/* One ring of light spreading out as it arrives */}
        <motion.span
          aria-hidden="true"
          className="absolute inset-0"
          style={{ borderRadius: radius, border: '3px solid #FF8F1F' }}
          initial={{ scale: 1, opacity: 0 }}
          animate={{ scale: 1.7, opacity: [0, 0.7, 0] }}
          transition={{ duration: 1.1, delay: 0.35, ease: EASE_OUT }}
        />
        {/* Soft halo, as behind the navbar logo */}
        <span
          aria-hidden="true"
          className="absolute -inset-[6%] opacity-50 blur-xl"
          style={{ borderRadius: radius, background: 'linear-gradient(135deg, #FF6A00 0%, #FFC21A 100%)' }}
        />
        <img
          src="/logo.png"
          alt=""
          className="relative h-full w-full object-cover"
          style={{ borderRadius: radius, boxShadow: '0 24px 50px -18px rgba(255, 106, 0, 0.55)' }}
        />
      </motion.div>

      {/* School name and motto under the logo; they step aside before the flight */}
      <motion.div
        className="absolute inset-x-0 px-6 text-center"
        style={{ top: start.top + start.size + 28 }}
        animate={leaving ? { opacity: 0, y: 8 } : { opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
      >
        <motion.h1
          className="font-display text-[clamp(1.9rem,6.5vw,3.4rem)] font-extrabold leading-none"
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.5, delay: 0.55, ease: EASE_OUT }}
        >
          <span className="gradient-text">{TITLE}</span>
        </motion.h1>
        <motion.p
          className="mt-3 font-display text-lg font-bold text-teal-600 sm:text-xl"
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.85, ease: EASE_OUT }}
        >
          Born to Win
        </motion.p>
      </motion.div>

      <motion.span
        className="absolute inset-x-0 bottom-6 text-center text-sm font-semibold text-ink/60"
        initial={{ opacity: 0 }}
        animate={{ opacity: leaving ? 0 : 1 }}
        transition={{ duration: 0.3, delay: leaving ? 0 : 1 }}
      >
        Tap anywhere to skip
      </motion.span>
    </div>
  );
}
