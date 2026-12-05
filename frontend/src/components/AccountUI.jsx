import { useId } from 'react';
import { motion } from 'framer-motion';
import AnimatedCounter from './AnimatedCounter.jsx';
import Sunburst from './Sunburst.jsx';

const POP = { type: 'spring', stiffness: 260, damping: 18 };
const group = { hidden: {}, show: { transition: { staggerChildren: 0.08, delayChildren: 0.1 } } };
const item = {
  hidden: { opacity: 0, y: 24, scale: 0.92 },
  show: { opacity: 1, y: 0, scale: 1, transition: POP },
};

export function initials(name = '') {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (!parts.length) return '?';
  return (parts[0][0] + (parts[1]?.[0] || '')).toUpperCase();
}

function greeting() {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

export function formatDay(value, opts = { weekday: 'short', day: 'numeric', month: 'short' }) {
  const d = new Date(value);
  return Number.isNaN(d.getTime()) ? String(value) : d.toLocaleDateString('en-IN', opts);
}

/**
 * The banner at the top of every account page: who is signed in, what kind of
 * account it is, the details the school holds for it, and headline numbers.
 * `facts` is [{ label, value }]; entries without a value are skipped.
 */
export function AccountHero({ user, role, facts = [], stats = [], children }) {
  const first = user?.name?.split(' ')[0] || 'there';
  const shown = facts.filter((f) => f.value);
  return (
    <motion.div
      className="relative overflow-hidden rounded-[2rem] bg-ink p-5 text-white sm:p-8"
      style={{ boxShadow: '0 10px 0 #FFC21A, 0 40px 60px -30px rgba(15, 45, 74, 0.6)' }}
      variants={group}
      initial="hidden"
      animate="show"
      data-no-reveal
    >
      <div className="pointer-events-none absolute -right-16 -top-16 h-40 w-40 opacity-90 sm:-right-16 sm:-top-28 sm:h-96 sm:w-96">
        <Sunburst className="h-full w-full" delay={0.1} />
      </div>

      <div className="relative flex flex-wrap items-center gap-4 sm:gap-5">
        <motion.div
          variants={item}
          className="grid h-16 w-16 flex-shrink-0 place-items-center rounded-3xl bg-gold font-display text-2xl font-extrabold text-ink sm:h-20 sm:w-20 sm:text-3xl"
          style={{ boxShadow: '0 6px 0 #E5A800' }}
          aria-hidden="true"
        >
          {initials(user?.name)}
        </motion.div>
        <div className="min-w-0 flex-1">
          <motion.div variants={item} className="flex flex-wrap items-center gap-2">
            <span className="rounded-full bg-brand px-3 py-0.5 font-display text-sm font-bold text-ink">{role}</span>
            {user?.demo && (
              <span className="rounded-full border border-white/30 px-3 py-0.5 text-xs font-semibold text-white/80">
                Demo account, sample data
              </span>
            )}
          </motion.div>
          <motion.h1 variants={item} className="mt-1 font-display text-3xl font-extrabold leading-tight sm:text-4xl">
            {greeting()}, <span className="text-gold">{first}</span>
          </motion.h1>
          <motion.p variants={item} className="text-sm text-white/70 sm:text-base">
            {formatDay(new Date(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
          </motion.p>
        </div>
      </div>

      {shown.length > 0 && (
        <motion.dl variants={item} className="relative mt-5 flex flex-wrap gap-2">
          {shown.map((f) => (
            <div key={f.label} className="rounded-2xl bg-white/10 px-3.5 py-2 ring-1 ring-white/15">
              <dt className="text-[11px] font-semibold text-white/60">{f.label}</dt>
              <dd className="break-all font-display font-bold">{f.value}</dd>
            </div>
          ))}
        </motion.dl>
      )}

      {stats.length > 0 && (
        <div className="relative mt-5 grid grid-cols-2 gap-3 lg:grid-cols-4">
          {stats.map((s) => (
            <motion.div
              key={s.label}
              variants={item}
              whileHover={{ y: -6, rotate: -1.5 }}
              transition={POP}
              className="rounded-3xl bg-white p-4 text-ink"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold text-ink/70">{s.label}</span>
                <span className="text-xl" aria-hidden="true">{s.icon}</span>
              </div>
              <div className="font-display text-4xl font-extrabold leading-tight text-brand-600">
                {typeof s.value === 'number' ? <AnimatedCounter to={s.value} suffix={s.suffix || ''} duration={900} /> : s.value}
              </div>
              {s.hint && <div className="text-xs text-ink/70">{s.hint}</div>}
            </motion.div>
          ))}
        </div>
      )}
      {children}
    </motion.div>
  );
}

/** White content card with a sticker-style icon and title. */
export function Panel({ title, icon, action, children, className = '' }) {
  return (
    <motion.section
      className={`rounded-[1.75rem] border-2 border-ink/10 bg-white p-5 sm:p-6 ${className}`}
      style={{ boxShadow: '0 22px 40px -28px rgba(15, 45, 74, 0.35)' }}
      initial={{ opacity: 0, y: 30 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.15 }}
      transition={POP}
      data-no-reveal
    >
      <div className="mb-4 flex items-center gap-3">
        {icon && (
          <span className="grid h-11 w-11 flex-shrink-0 -rotate-6 place-items-center rounded-2xl bg-gold text-xl" style={{ boxShadow: '0 4px 0 #E5A800' }} aria-hidden="true">
            {icon}
          </span>
        )}
        <h2 className="heading flex-1 text-xl">{title}</h2>
        {action}
      </div>
      {children}
    </motion.section>
  );
}

/** Circular progress that fills when it scrolls into view. */
export function Ring({ pct = 0, size = 132, label }) {
  const id = useId();
  const r = 52;
  const c = 2 * Math.PI * r;
  return (
    <div className="relative flex-shrink-0" style={{ width: size, height: size }} role="img" aria-label={`${label || 'Progress'}: ${pct}%`}>
      <svg viewBox="0 0 120 120" className="h-full w-full -rotate-90">
        <defs>
          <linearGradient id={id} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stopColor="#FFC21A" />
            <stop offset="100%" stopColor="#FF6A00" />
          </linearGradient>
        </defs>
        <circle cx="60" cy="60" r={r} fill="none" stroke="#FFF1C2" strokeWidth="13" />
        <motion.circle
          cx="60"
          cy="60"
          r={r}
          fill="none"
          stroke={`url(#${id})`}
          strokeWidth="13"
          strokeLinecap="round"
          strokeDasharray={c}
          initial={{ strokeDashoffset: c }}
          whileInView={{ strokeDashoffset: c * (1 - Math.min(100, Math.max(0, pct)) / 100) }}
          viewport={{ once: true }}
          transition={{ duration: 1.3, ease: [0.2, 0.8, 0.2, 1], delay: 0.2 }}
        />
      </svg>
      <div className="absolute inset-0 grid place-items-center text-center">
        <div>
          <div className="font-display text-3xl font-extrabold leading-none text-ink">
            <AnimatedCounter to={pct} suffix="%" duration={1100} />
          </div>
          {label && <div className="mt-0.5 text-[11px] font-semibold text-ink/70">{label}</div>}
        </div>
      </div>
    </div>
  );
}

/** Horizontal bar that grows to `value` out of `max`. */
export function Bar({ label, value, max = 5, right, delay = 0 }) {
  const pct = max ? Math.min(100, (value / max) * 100) : 0;
  return (
    <div>
      <div className="mb-1 flex items-baseline justify-between gap-2 text-sm">
        <span className="font-semibold capitalize text-ink/80">{label}</span>
        <span className="font-display font-bold text-ink">{right ?? `${value}/${max}`}</span>
      </div>
      <div className="h-3 overflow-hidden rounded-full bg-gold-100">
        <motion.div
          className="h-full rounded-full"
          style={{ background: 'linear-gradient(90deg, #FFC21A, #FF6A00)' }}
          initial={{ width: 0 }}
          whileInView={{ width: `${pct}%` }}
          viewport={{ once: true }}
          transition={{ type: 'spring', stiffness: 70, damping: 16, delay }}
        />
      </div>
    </div>
  );
}

/** Pill tabs with a yellow marker that slides to the selected one. */
export function Tabs({ tabs, value, onChange }) {
  const id = useId();
  return (
    <div className="tab-strip" role="tablist">
      {tabs.map((t) => {
        const selected = t.id === value;
        return (
          <button
            key={t.id}
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(t.id)}
            className={`relative whitespace-nowrap rounded-full border-2 px-4 py-2 font-display text-sm font-bold transition-colors sm:text-base ${
              selected ? 'border-ink text-ink' : 'border-ink/15 bg-white text-ink/70 hover:border-gold'
            }`}
          >
            {selected && (
              <motion.span layoutId={`tabs-${id}`} className="absolute inset-0 rounded-full bg-gold" transition={{ type: 'spring', stiffness: 400, damping: 30 }} />
            )}
            <span className="relative">
              {t.label}
              {t.count != null && <span className="ml-1.5 rounded-full bg-ink px-1.5 py-0.5 text-[11px] text-white">{t.count}</span>}
            </span>
          </button>
        );
      })}
    </div>
  );
}

export function Empty({ children }) {
  return <p className="rounded-2xl bg-gold-50 px-4 py-6 text-center text-sm font-semibold text-ink/70">{children}</p>;
}
