import { useEffect, useRef, useState } from 'react';
import { useReducedMotion } from 'framer-motion';

// The admissions promo comes in three sizes; the player picks the smallest one that is
// still sharp for this screen (the frame's width in CSS px × the device pixel ratio).
export const SOURCES = [
  { width: 720, src: '/videos/hll-promo-720.mp4' },
  { width: 1080, src: '/videos/hll-promo-1080.mp4' },
  { width: 1440, src: '/videos/hll-promo-1440.mp4' },
];
export const POSTER = '/videos/hll-promo-poster.jpg';
// Landscape cut of the same video, for screens wider than they are tall (used by the opening intro)
export const SOURCES_WIDE = [
  { width: 1280, src: '/videos/hll-promo-wide-720.mp4' },
  { width: 1920, src: '/videos/hll-promo-wide-1080.mp4' },
  { width: 2560, src: '/videos/hll-promo-wide-1440.mp4' },
];
export const POSTER_WIDE = '/videos/hll-promo-wide-poster.jpg';

export function pickSource(cssWidth, sources = SOURCES) {
  // 10% slack: a 390px phone at 3x (1170px) is served the 1080 file, not the much heavier 1440 one
  const needed = cssWidth * (window.devicePixelRatio || 1) * 0.9;
  return (sources.find((s) => s.width >= needed) || sources[sources.length - 1]).src;
}

export default function PromoVideo({ className = '' }) {
  const wrapRef = useRef(null);
  const videoRef = useRef(null);
  const reduce = useReducedMotion();
  const [src, setSrc] = useState(null);
  const [muted, setMuted] = useState(true);
  const [playing, setPlaying] = useState(false);

  // Choose the file once we know how wide the player is (and again only if that changes a lot)
  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    const update = () => {
      const next = pickSource(el.getBoundingClientRect().width || 360);
      setSrc((cur) => {
        if (!cur) return next;
        // never downgrade mid-session; upgrade if the player became much bigger
        const rank = (s) => SOURCES.findIndex((x) => x.src === s);
        return rank(next) > rank(cur) ? next : cur;
      });
    };
    update();
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  // Play (muted) while on screen, pause when scrolled away. Reduced-motion users press play themselves.
  useEffect(() => {
    const v = videoRef.current;
    if (!v || !src || reduce) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) v.play().catch(() => {});
        else v.pause();
      },
      { threshold: 0.5 },
    );
    io.observe(v);
    return () => io.disconnect();
  }, [src, reduce]);

  const toggleSound = () => {
    const v = videoRef.current;
    if (!v) return;
    v.muted = !v.muted;
    setMuted(v.muted);
    if (!v.muted && v.paused) v.play().catch(() => {});
  };

  return (
    <div ref={wrapRef} className={`relative mx-auto w-full max-w-[360px] ${className}`}>
      <div className="absolute -inset-4 rounded-[2.75rem] -z-0"
           style={{ background: 'linear-gradient(135deg, #FF6A00 0%, #FF8F1F 50%, #FFC21A 100%)', opacity: 0.25, filter: 'blur(22px)' }} />
      <div className="relative aspect-[9/16] rounded-[2rem] overflow-hidden bg-peach ring-4 ring-white"
           style={{ boxShadow: '0 40px 80px -30px rgba(15, 45, 74,0.45)' }}>
        <video
          ref={videoRef}
          className="absolute inset-0 w-full h-full object-cover"
          src={src || undefined}
          poster={POSTER}
          muted
          loop
          playsInline
          preload="metadata"
          controls={reduce || undefined}
          onPlay={() => setPlaying(true)}
          onPause={() => setPlaying(false)}
          aria-label="Happy Little Leaders admissions video: our classes, the parent app, and how to book a free campus visit"
        />
        {!reduce && (
          <div className="absolute bottom-3 right-3 flex gap-2">
            <button type="button" onClick={() => { const v = videoRef.current; if (v) (v.paused ? v.play() : v.pause())?.catch?.(() => {}); }}
                    className="w-11 h-11 grid place-items-center rounded-full bg-white/90 text-ink shadow-lg backdrop-blur hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
                    aria-label={playing ? 'Pause video' : 'Play video'}>
              {playing ? (
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><rect x="3" y="2" width="3.5" height="12" rx="1" fill="currentColor" /><rect x="9.5" y="2" width="3.5" height="12" rx="1" fill="currentColor" /></svg>
              ) : (
                <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M4 2.5v11l9.5-5.5z" fill="currentColor" /></svg>
              )}
            </button>
            <button type="button" onClick={toggleSound}
                    className="h-11 px-4 inline-flex items-center gap-2 rounded-full bg-white/90 text-ink text-sm font-bold shadow-lg backdrop-blur hover:bg-white focus-visible:outline focus-visible:outline-2 focus-visible:outline-brand"
                    aria-pressed={!muted}>
              <svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true">
                <path d="M2 6h3l4-3v10l-4-3H2z" fill="currentColor" />
                {muted
                  ? <path d="M11 6l4 4M15 6l-4 4" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
                  : <path d="M11.5 5.5a3.5 3.5 0 0 1 0 5M13 3.5a6 6 0 0 1 0 9" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" />}
              </svg>
              {muted ? 'Sound on' : 'Mute'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
