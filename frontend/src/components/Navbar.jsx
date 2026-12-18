import { useEffect, useState } from 'react';
import { NavLink, Link, useNavigate, useLocation } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext.jsx';
import LogoLightbox from './LogoLightbox.jsx';

const links = [
  { to: '/', label: 'Home' },
  { to: '/about', label: 'About' },
  { to: '/programs', label: 'Programs' },
  { to: '/admissions', label: 'Admissions' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/calendar', label: 'Calendar' },
  { to: '/contact', label: 'Contact' },
];

// Critically damped: the active pill glides to the new link without overshoot
const NAV_SPRING = { type: 'spring', bounce: 0, duration: 0.35 };
const MENU_ITEM = {
  hidden: { opacity: 0, y: -6 },
  show: { opacity: 1, y: 0, transition: { duration: 0.24, ease: [0.23, 1, 0.32, 1] } },
};

export default function Navbar() {
  const [open, setOpen] = useState(false);
  const [logoOpen, setLogoOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const { pathname } = useLocation();

  useEffect(() => {
    function onScroll() { setScrolled(window.scrollY > 8); }
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Close the mobile drawer on navigation (back button included)
  useEffect(() => { setOpen(false); }, [pathname]);

  // Don't let the page scroll behind the open drawer
  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => { document.body.style.overflow = prev; };
  }, [open]);

  function handleLogout() {
    logout();
    navigate('/');
  }

  const dashboardPath =
    user?.role === 'admin'
      ? '/dashboard-admin'
      : user?.role === 'teacher'
      ? '/dashboard-teacher'
      : '/dashboard-parent';

  // Once the page scrolls, the bar lifts off the edge into a floating glass
  // panel. Not while the mobile menu is open: the drawer hangs below the bar.
  const floating = scrolled && !open;

  return (
    <header
      className={`sticky top-0 z-40 transition-[padding] duration-300 ${
        floating ? 'nav-floating px-2 pt-2 sm:px-4' : ''
      }`}
    >
      <div
        className={`nav-panel mx-auto overflow-hidden ${
          floating
            ? 'rounded-2xl bg-white/80 backdrop-blur-md ring-1 ring-white/70'
            : scrolled
            ? 'bg-white/90 backdrop-blur-md border-b border-ink/5'
            : 'bg-white/70 backdrop-blur border-b border-transparent'
        }`}
        style={{ maxWidth: floating ? '76rem' : '100%' }}
      >
      <div
        aria-hidden="true"
        className="h-0.5 w-full"
        style={{ background: 'linear-gradient(90deg, #FF6A00 0%, #FFC21A 100%)' }}
      />
      <div className={`section flex items-center justify-between gap-2 transition-all ${scrolled ? 'py-2' : 'py-3'}`}>
        <div className="flex items-center gap-2 min-w-0">
          <button
            type="button"
            onClick={() => setLogoOpen(true)}
            aria-label="View logo"
            data-intro-logo
            className="relative flex-shrink-0 rounded-2xl focus:outline-none focus:ring-2 focus:ring-brand/40"
          >
            <span
              aria-hidden="true"
              className="absolute -inset-1 rounded-2xl blur-md opacity-50"
              style={{ background: 'linear-gradient(135deg, #FF6A00 0%, #FFC21A 100%)' }}
            />
            <img
              src="/logo.png"
              alt="Happy Little Leaders"
              className="relative w-9 h-9 xs:w-10 xs:h-10 rounded-2xl object-cover transition hover:scale-105"
              style={{ boxShadow: '0 18px 40px -12px rgba(255, 106, 0,0.45)' }}
            />
          </button>
          <Link
            to="/"
            onClick={() => setOpen(false)}
            className="min-w-0 font-display font-extrabold text-[0.95rem] xs:text-base sm:text-lg leading-tight"
          >
            <span className="gradient-text block truncate">Happy Little Leaders</span>
            <span className="block text-[10px] xs:text-xs font-semibold text-teal-600 mt-0.5">Born to Win</span>
          </Link>
        </div>

        <nav className="hidden lg:flex items-center gap-1">
          {links.map((l) => (
            <NavLink
              key={l.to}
              to={l.to}
              end={l.to === '/'}
              className={({ isActive }) =>
                `relative px-3 py-2 rounded-full text-sm font-semibold transition ${
                  isActive ? 'text-brand-800' : 'hover:bg-ink/5 text-ink/80'
                }`
              }
            >
              {({ isActive }) => (
                <>
                  {/* Pill + underline slide between links instead of popping in place */}
                  {isActive && (
                    <motion.span
                      layoutId="nav-pill"
                      className="absolute inset-0 rounded-full bg-brand/10"
                      transition={NAV_SPRING}
                    />
                  )}
                  <span className="relative">{l.label}</span>
                  {isActive && (
                    <motion.span
                      layoutId="nav-underline"
                      className="pointer-events-none absolute left-3 right-3 -bottom-0.5 h-0.5 rounded-full"
                      style={{ background: 'linear-gradient(90deg, #FF6A00, #FF8F1F, #FFC21A)' }}
                      transition={NAV_SPRING}
                    />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="hidden lg:flex items-center gap-2">
          {user ? (
            <>
              <Link to={dashboardPath} className="btn-secondary !py-2 !px-4 text-sm">
                {user.name?.split(' ')[0] || 'Dashboard'}
              </Link>
              <button onClick={handleLogout} className="btn-ghost !py-2 !px-3 text-sm">Logout</button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn-ghost !py-2 !px-4 text-sm">Login</Link>
              <Link to="/admissions" className="btn-primary !py-2 !px-4 text-sm whitespace-nowrap">Enroll Now</Link>
            </>
          )}
        </div>

        <button
          aria-label="Toggle menu"
          aria-expanded={open}
          className="lg:hidden flex-shrink-0 w-11 h-11 grid place-items-center rounded-xl border border-ink/10 bg-white/80"
          onClick={() => setOpen((v) => !v)}
        >
          <AnimatePresence mode="wait" initial={false}>
            <motion.span
              key={open ? 'close' : 'open'}
              className="text-2xl leading-none"
              initial={{ rotate: -90, opacity: 0 }}
              animate={{ rotate: 0, opacity: 1 }}
              exit={{ rotate: 90, opacity: 0 }}
              transition={{ duration: 0.15 }}
            >
              {open ? '×' : '☰'}
            </motion.span>
          </AnimatePresence>
        </button>
      </div>
      </div>

      <LogoLightbox open={logoOpen} onClose={() => setLogoOpen(false)} />

      <AnimatePresence>
      {open && (
        <motion.div
          key="mobile-menu"
          className="lg:hidden border-t border-ink/5 bg-white max-h-[calc(100dvh-4.5rem)] overflow-y-auto overscroll-contain"
          // Opens on the iOS drawer curve; closes faster than it opens, because
          // closing is the system answering, not something to watch
          initial={{ height: 0, opacity: 0 }}
          animate={{ height: 'auto', opacity: 1, transition: { duration: 0.32, ease: [0.32, 0.72, 0, 1] } }}
          exit={{ height: 0, opacity: 0, transition: { duration: 0.2, ease: [0.23, 1, 0.32, 1] } }}
        >
          <motion.div
            className="section py-3 flex flex-col gap-1"
            initial="hidden"
            animate="show"
            variants={{ show: { transition: { staggerChildren: 0.04, delayChildren: 0.05 } } }}
          >
            {links.map((l) => (
              <motion.div key={l.to} className="flex flex-col" variants={MENU_ITEM}>
              <NavLink
                key={l.to}
                to={l.to}
                end={l.to === '/'}
                onClick={() => setOpen(false)}
                className={({ isActive }) =>
                  `px-3 py-3 rounded-xl font-semibold ${isActive ? 'bg-brand/10 text-brand-800' : 'hover:bg-ink/5'}`
                }
              >
                {l.label}
              </NavLink>
              </motion.div>
            ))}
            <motion.div variants={MENU_ITEM} className="flex gap-2 pt-2 pb-[env(safe-area-inset-bottom)]">
              {user ? (
                <>
                  <Link to={dashboardPath} onClick={() => setOpen(false)} className="btn-secondary flex-1 !py-2">My Dashboard</Link>
                  <button onClick={() => { setOpen(false); handleLogout(); }} className="btn-ghost !py-2">Logout</button>
                </>
              ) : (
                <>
                  <Link to="/login" onClick={() => setOpen(false)} className="btn-secondary flex-1 !py-2">Login</Link>
                  <Link to="/admissions" onClick={() => setOpen(false)} className="btn-primary flex-1 !py-2">Enroll</Link>
                </>
              )}
            </motion.div>
          </motion.div>
        </motion.div>
      )}
      </AnimatePresence>
    </header>
  );
}
