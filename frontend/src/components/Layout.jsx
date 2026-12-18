import { Component, useCallback, useEffect, useRef, useState } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { motion, MotionConfig, useReducedMotion, useScroll, useSpring } from 'framer-motion';
import Navbar from './Navbar.jsx';
import Footer from './Footer.jsx';
import FloatingActions from './FloatingActions.jsx';
import FloatingCritters from './FloatingCritters.jsx';
import RollingPanda from './RollingPanda.jsx';
import IntroSplash from './IntroSplash.jsx';
import useSpatialCards from '../hooks/useSpatialCards.js';
import useRevealAll from '../hooks/useRevealAll.js';
import useScrollReveal from '../hooks/useScrollReveal.js';

/** If the opening ever throws, drop it and show the site instead of a blank screen. */
class IntroBoundary extends Component {
  state = { failed: false };
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch() {
    document.documentElement.classList.remove('intro-running');
    document.body.style.overflow = '';
    this.props.onFail();
  }
  render() { return this.state.failed ? null : this.props.children; }
}

// Strong ease-out: moves at once, settles softly
const EASE_OUT = [0.23, 1, 0.32, 1];

export default function Layout() {
  const { pathname, hash } = useLocation();
  const rootRef = useRef(null);

  // New page starts at the top. Links to an anchor (#section) are scrolled by their page.
  useEffect(() => {
    if (!hash) window.scrollTo({ top: 0, behavior: 'instant' });
  }, [pathname, hash]);

  // Keep the playful extras on the public site, not in the dashboards
  const playful = !pathname.startsWith('/dashboard');


  // Pink-to-yellow bar across the top that fills as you scroll down the page
  const { scrollYProgress } = useScroll();
  const progress = useSpring(scrollYProgress, { stiffness: 220, damping: 32, restDelta: 0.001 });
  const reduce = useReducedMotion();

  // Opening scene: once per browser session, whichever page is opened first.
  // The page itself mounts only as the scene starts to leave, so its own
  // entrance animations play while it is being uncovered.
  const [intro, setIntro] = useState(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return false;
    try {
      return !sessionStorage.getItem('hll-intro-seen');
    } catch {
      return true; // storage blocked (private mode): still show it for this load
    }
  });
  const [ready, setReady] = useState(!intro);
  useEffect(() => {
    if (!intro) return;
    try {
      sessionStorage.setItem('hll-intro-seen', '1');
    } catch {
      // ignore
    }
  }, [intro]);
  const revealPage = useCallback(() => setReady(true), []);
  const endIntro = useCallback(() => setIntro(false), []);
  const failIntro = useCallback(() => { setReady(true); setIntro(false); }, []);

  useScrollReveal(rootRef, pathname, playful && ready);
  useSpatialCards(rootRef, playful);
  useRevealAll(rootRef);

  return (
    // reducedMotion="user": people who ask their OS for less motion get fades, not movement
    <MotionConfig reducedMotion="user">
      <div ref={rootRef} className="min-h-screen flex flex-col">
        <motion.div aria-hidden="true" className="scroll-progress" style={{ scaleX: progress }} />
        <Navbar />
        <main className="flex-1">
          {/* Each new page rises in. Only opacity and transform animate, which
              the GPU handles without repainting the page. No exit animation:
              it held back the new page's own animations. Ends at
              transform: none, so fixed overlays inside pages still work. */}
          <motion.div
            key={pathname}
            initial={{ opacity: 0, y: reduce ? 0 : 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.32, ease: EASE_OUT }}
          >
            {ready && <Outlet />}
          </motion.div>
        </main>
        <Footer />
        {intro && <IntroBoundary onFail={failIntro}><IntroSplash onReveal={revealPage} onDone={endIntro} /></IntroBoundary>}
        <FloatingActions />
        {playful && <FloatingCritters />}
        {playful && <RollingPanda />}
      </div>
    </MotionConfig>
  );
}
