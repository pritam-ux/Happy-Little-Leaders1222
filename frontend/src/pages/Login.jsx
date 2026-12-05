import { useId, useState } from 'react';
import { Link, Navigate, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext.jsx';
import { DEMO_MODE } from '../api.js';
import Sunburst from '../components/Sunburst.jsx';

const roleHome = {
  admin: '/dashboard-admin',
  teacher: '/dashboard-teacher',
  parent: '/dashboard-parent',
};

const DEMO = {
  parent: { email: 'parent@hll.com', password: 'parent123' },
  teacher: { email: 'teacher@hll.com', password: 'teacher123' },
  admin: { email: 'admin@hll.com', password: 'admin123' },
};

// What each kind of account opens onto, shown as a preview beside the form
const ROLES = [
  {
    role: 'parent',
    label: 'Parent',
    icon: '👪',
    line: "Follow your child's days at school",
    sees: [
      { icon: '📅', text: 'Attendance for the last school days, with a running streak' },
      { icon: '📈', text: "Progress reports with the teacher's note and skill scores" },
      { icon: '📣', text: 'Announcements from the school, newest first' },
    ],
  },
  {
    role: 'teacher',
    label: 'Teacher',
    icon: '👩‍🏫',
    line: 'Run your classroom',
    sees: [
      { icon: '🧒', text: 'Your class register, child by child' },
      { icon: '✅', text: 'Mark who is present, late or absent each day' },
      { icon: '✏️', text: 'Post class updates and announcements for parents' },
    ],
  },
  {
    role: 'admin',
    label: 'Admin',
    icon: '🧑‍💼',
    line: 'Look after the whole school',
    sees: [
      { icon: '📨', text: 'Admission enquiries, grouped by programme and campus' },
      { icon: '🗓️', text: 'Campus visits that are booked and coming up' },
      { icon: '👥', text: 'Every parent, teacher and admin account' },
    ],
  },
];

const POP = { type: 'spring', stiffness: 300, damping: 20 };

export default function Login() {
  const { user, login, register, loading } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const [mode, setMode] = useState('login');
  const [picked, setPicked] = useState('parent');
  const [showPassword, setShowPassword] = useState(false);
  const [form, setForm] = useState({ name: '', email: '', password: '', role: 'parent', childName: '' });
  const [error, setError] = useState(null);
  const [shake, setShake] = useState(0);
  const id = useId();

  if (user) {
    return <Navigate to={location.state?.from?.pathname || roleHome[user.role]} replace />;
  }

  async function submit(e) {
    e.preventDefault();
    setError(null);
    try {
      const u = mode === 'login'
        ? await login(form.email, form.password)
        : await register(form);
      navigate(roleHome[u.role]);
    } catch (err) {
      setError(err.message);
      setShake((n) => n + 1);
    }
  }

  function pickRole(role) {
    setPicked(role);
    setMode('login');
    setError(null);
    if (DEMO_MODE) setForm((f) => ({ ...f, email: DEMO[role].email, password: DEMO[role].password }));
  }

  const current = ROLES.find((r) => r.role === picked);

  return (
    <section className="relative overflow-hidden bg-section-warm">
      <div className="section py-8 sm:py-14 grid lg:grid-cols-2 gap-8 items-stretch relative">
        {/* Who are you? Pick an account type and see what it opens onto */}
        <motion.div
          className="relative flex min-w-0 flex-col overflow-hidden rounded-[2rem] bg-ink p-6 text-white sm:p-8"
          style={{ boxShadow: '0 10px 0 #FFC21A, 0 40px 60px -30px rgba(15, 45, 74, 0.6)' }}
          initial={{ opacity: 0, x: -60, rotate: -3 }}
          animate={{ opacity: 1, x: 0, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 120, damping: 18 }}
          data-no-reveal
        >
          <div className="pointer-events-none absolute -right-16 -top-20 h-44 w-44 sm:-right-20 sm:-top-24 sm:h-60 sm:w-60">
            <Sunburst className="h-full w-full" delay={0.2} />
          </div>

          <div className="relative flex flex-1 flex-col">
            <div className="flex items-center gap-3">
              <img src="/logo.png" alt="" className="h-14 w-14 rounded-2xl border-2 border-white object-cover" />
              <span className="rounded-full bg-brand px-3 py-0.5 font-display text-sm font-bold text-ink">School portal</span>
            </div>
            <h1 className="mt-4 font-display text-4xl font-extrabold leading-none sm:text-5xl">
              Welcome <span className="text-gold">back</span>
            </h1>
            <p className="mt-3 max-w-sm text-white/75">
              Choose who you are to see what's waiting inside.{DEMO_MODE ? ' On this demo it also fills in a sample login for you.' : ''}
            </p>

            <div className="mt-6 grid grid-cols-3 gap-2 sm:gap-3" role="radiogroup" aria-label="Account type">
              {ROLES.map((r) => {
                const selected = r.role === picked;
                return (
                  <motion.button
                    type="button"
                    key={r.role}
                    role="radio"
                    aria-checked={selected}
                    onClick={() => pickRole(r.role)}
                    whileHover={{ y: -5 }}
                    whileTap={{ scale: 0.94 }}
                    transition={POP}
                    className={`relative rounded-3xl px-2 py-3 text-center font-display font-bold transition-colors ${
                      selected ? 'text-ink' : 'bg-white/10 text-white ring-1 ring-white/20 hover:bg-white/15'
                    }`}
                    data-no-fx
                  >
                    {selected && (
                      <motion.span
                        layoutId={`role-${id}`}
                        className="absolute inset-0 rounded-3xl bg-gold"
                        style={{ boxShadow: '0 5px 0 #E5A800' }}
                        transition={{ type: 'spring', stiffness: 380, damping: 28 }}
                      />
                    )}
                    <motion.span
                      className="relative block text-3xl sm:text-4xl"
                      animate={selected ? { rotate: [0, -12, 12, 0], scale: [1, 1.2, 1] } : { rotate: 0, scale: 1 }}
                      transition={{ duration: 0.5 }}
                      aria-hidden="true"
                    >
                      {r.icon}
                    </motion.span>
                    <span className="relative block text-sm sm:text-base">{r.label}</span>
                  </motion.button>
                );
              })}
            </div>

            <div className="mt-5 min-h-[13.5rem] flex-1 rounded-3xl bg-white/10 p-4 ring-1 ring-white/15 sm:p-5">
              <AnimatePresence mode="wait">
                <motion.div
                  key={current.role}
                  initial={{ opacity: 0, y: 16 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -16 }}
                  transition={{ duration: 0.2 }}
                >
                  <div className="font-display text-xl font-bold text-gold">{current.line}</div>
                  <ul className="mt-3 space-y-2.5">
                    {current.sees.map((s, i) => (
                      <motion.li
                        key={s.text}
                        className="flex items-start gap-3"
                        initial={{ opacity: 0, x: -24 }}
                        animate={{ opacity: 1, x: 0 }}
                        transition={{ ...POP, delay: 0.08 + i * 0.09 }}
                      >
                        <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-xl bg-white text-lg" aria-hidden="true">{s.icon}</span>
                        <span className="pt-1 text-sm text-white/90 sm:text-base">{s.text}</span>
                      </motion.li>
                    ))}
                  </ul>
                </motion.div>
              </AnimatePresence>
            </div>
          </div>
        </motion.div>

        {/* The form */}
        <motion.div
          className="min-w-0 rounded-[2rem] border-2 border-ink/10 bg-white p-5 sm:p-8"
          style={{ boxShadow: '0 30px 50px -30px rgba(15, 45, 74, 0.45)' }}
          initial={{ opacity: 0, x: 60, rotate: 3 }}
          animate={{ opacity: 1, x: 0, rotate: 0 }}
          transition={{ type: 'spring', stiffness: 120, damping: 18, delay: 0.1 }}
          data-no-reveal
        >
          <div className="flex rounded-full bg-gold-50 p-1.5 border-2 border-gold/50" role="tablist">
            {[
              { key: 'login', label: 'Log in' },
              { key: 'register', label: 'Create account' },
            ].map((t) => (
              <button
                type="button"
                key={t.key}
                role="tab"
                aria-selected={mode === t.key}
                onClick={() => { setMode(t.key); setError(null); }}
                className="relative flex-1 rounded-full py-2 font-display font-bold text-ink"
                data-no-fx
              >
                {mode === t.key && (
                  <motion.span layoutId={`mode-${id}`} className="absolute inset-0 rounded-full bg-gold" transition={{ type: 'spring', stiffness: 400, damping: 30 }} />
                )}
                <span className="relative">{t.label}</span>
              </button>
            ))}
          </div>

          <div className="mt-5 flex items-center gap-3">
            <motion.span
              key={mode === 'login' ? picked : 'parent'}
              className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-2xl bg-ink text-2xl"
              initial={{ scale: 0, rotate: -90 }}
              animate={{ scale: 1, rotate: 0 }}
              transition={POP}
              aria-hidden="true"
            >
              {ROLES.find((r) => r.role === (mode === 'login' ? picked : 'parent'))?.icon}
            </motion.span>
            <div>
              <h2 className="heading text-2xl">{mode === 'login' ? `Log in as ${current.label.toLowerCase()}` : 'Create your account'}</h2>
              <p className="text-sm text-ink/70">
                {mode === 'login' ? 'Use the email and password the school gave you.' : 'For parents. Teacher accounts are set up by the school office.'}
              </p>
            </div>
          </div>

          <motion.form
            key={shake}
            onSubmit={submit}
            className="mt-5 space-y-3"
            animate={shake ? { x: [0, -12, 12, -8, 8, 0] } : undefined}
            transition={{ duration: 0.4 }}
          >
            <AnimatePresence initial={false}>
              {mode === 'register' && (
                <motion.div
                  key="register-fields"
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  exit={{ height: 0, opacity: 0 }}
                  style={{ overflow: 'hidden' }}
                  className="space-y-3"
                >
                  <div>
                    <label className="label" htmlFor={`${id}-name`}>Full name</label>
                    <input id={`${id}-name`} className="input" required autoComplete="name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
                  </div>
                  <div>
                    <label className="label" htmlFor={`${id}-child`}>Child's name</label>
                    <input id={`${id}-child`} className="input" maxLength={80} value={form.childName} onChange={(e) => setForm({ ...form, childName: e.target.value })} />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>

            <div>
              <label className="label" htmlFor={`${id}-email`}>Email</label>
              <input id={`${id}-email`} type="email" required autoComplete="email" className="input" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div>
              <label className="label" htmlFor={`${id}-password`}>Password</label>
              <div className="relative">
                <input
                  id={`${id}-password`}
                  type={showPassword ? 'text' : 'password'}
                  required
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  className="input pr-20"
                  value={form.password}
                  onChange={(e) => setForm({ ...form, password: e.target.value })}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-pressed={showPassword}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-full bg-gold-100 px-3.5 py-2 text-xs font-bold text-ink"
                >
                  {showPassword ? 'Hide' : 'Show'}
                </button>
              </div>
              {mode === 'register' && <p className="mt-1 text-xs text-ink/70">At least 10 characters, with a letter and a number.</p>}
            </div>

            <button disabled={loading} className="btn-primary w-full !mt-5">
              {loading ? 'Please wait…' : mode === 'login' ? 'Log in' : 'Create account'}
            </button>

            <AnimatePresence>
              {error && (
                <motion.p
                  role="alert"
                  className="rounded-2xl border-2 border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
                  initial={{ opacity: 0, y: -8 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0 }}
                >
                  {error}
                </motion.p>
              )}
            </AnimatePresence>
          </motion.form>

          {DEMO_MODE && (
          <div className="mt-5 rounded-3xl border-2 border-dashed border-gold bg-gold-50 p-4">
            <div className="font-display font-bold text-ink">Sample logins for this demo</div>
            <div className="mt-2 grid gap-1.5">
              {ROLES.map((r) => (
                <button
                  type="button"
                  key={r.role}
                  onClick={() => pickRole(r.role)}
                  className={`flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm ${picked === r.role && mode === 'login' ? 'bg-white ring-2 ring-gold' : 'hover:bg-white'}`}
                >
                  <span aria-hidden="true">{r.icon}</span>
                  <span className="font-bold">{r.label}</span>
                  <span className="ml-auto min-w-0 truncate text-ink/70">{DEMO[r.role].email} / {DEMO[r.role].password}</span>
                </button>
              ))}
            </div>
            <p className="mt-2 text-xs text-ink/70">
              Any email works here. The password decides the account: it must contain <b>parent</b>, <b>teacher</b> or <b>admin</b>.
            </p>
          </div>
          )}

          <p className="mt-5 text-center text-sm text-ink/70">
            New to the school? <Link to="/admissions" className="font-bold text-brand-600">Apply for admission</Link>
          </p>
        </motion.div>
      </div>
    </section>
  );
}
