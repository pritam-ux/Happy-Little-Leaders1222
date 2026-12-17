import { useEffect, useId, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { AnimatePresence, motion } from 'framer-motion';
import { api } from '../api.js';
import { useAuth } from '../context/AuthContext.jsx';
import { PLAY } from '../lib/palette.js';

const roleHome = {
  admin: '/dashboard-admin',
  teacher: '/dashboard-teacher',
  parent: '/dashboard-parent',
};

const STEPS = [
  { key: 'email', label: 'Email' },
  { key: 'code', label: 'Code' },
  { key: 'password', label: 'New password' },
];
const RESEND_SECONDS = 60;
const SLIDE = {
  initial: { opacity: 0, x: 40 },
  animate: { opacity: 1, x: 0, transition: { type: 'spring', stiffness: 260, damping: 26 } },
  exit: { opacity: 0, x: -40, transition: { duration: 0.15 } },
};

// The same rules the server checks, shown as a live checklist
const RULES = [
  { test: (p) => p.length >= 8, text: 'At least 8 characters' },
  { test: (p) => /[a-z]/i.test(p), text: 'A letter' },
  { test: (p) => /\d/.test(p), text: 'A number' },
];

/**
 * Forgot password, in three steps:
 *   1. enter the account's email; the server emails a 6-digit code
 *   2. enter the code (it works for 10 minutes; resend after a minute)
 *   3. choose a new password; the user is then signed in
 */
export default function ForgotPassword() {
  const id = useId();
  const location = useLocation();
  const navigate = useNavigate();
  const { acceptSession } = useAuth();

  const [step, setStep] = useState('email');
  const [email, setEmail] = useState(location.state?.email || '');
  const [code, setCode] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [notice, setNotice] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(false);
  const [resendIn, setResendIn] = useState(0);
  const [done, setDone] = useState(null);
  const codeRef = useRef(null);

  useEffect(() => {
    if (resendIn <= 0) return undefined;
    const t = setTimeout(() => setResendIn((s) => s - 1), 1000);
    return () => clearTimeout(t);
  }, [resendIn]);

  useEffect(() => {
    if (step === 'code') codeRef.current?.focus();
  }, [step]);

  async function run(fn) {
    setError(null);
    setBusy(true);
    try {
      await fn();
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const sendCode = (e) => {
    e?.preventDefault();
    return run(async () => {
      const data = await api('/auth/forgot-password', { method: 'POST', body: { email } });
      setNotice(data.message);
      setCode('');
      setResendIn(RESEND_SECONDS);
      setStep('code');
    });
  };

  const checkCode = (e) => {
    e.preventDefault();
    return run(async () => {
      await api('/auth/verify-reset-code', { method: 'POST', body: { email, code } });
      setStep('password');
    });
  };

  const save = (e) => {
    e.preventDefault();
    if (password !== confirm) {
      setError("The two passwords don't match.");
      return undefined;
    }
    return run(async () => {
      const data = await api('/auth/reset-password', { method: 'POST', body: { email, code, newPassword: password } });
      acceptSession(data.user);
      setDone(data.user);
      setTimeout(() => navigate(roleHome[data.user.role] || '/'), 1800);
    });
  };

  const stepIndex = STEPS.findIndex((s) => s.key === step);
  const passwordOk = RULES.every((r) => r.test(password));

  return (
    <section className="relative overflow-hidden bg-section-warm">
      <div className="section py-10 sm:py-16 relative">
        <motion.div
          className="mx-auto max-w-md rounded-[2rem] border-2 border-ink/10 bg-white p-6 sm:p-8"
          style={{ boxShadow: '0 10px 0 #FFC21A, 0 30px 50px -30px rgba(15, 45, 74, 0.45)' }}
          initial={{ opacity: 0, y: 30, scale: 0.97 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ type: 'spring', stiffness: 140, damping: 18 }}
          data-no-reveal
        >
          {done ? (
            <motion.div
              className="py-6 text-center"
              initial={{ opacity: 0, scale: 0.9 }}
              animate={{ opacity: 1, scale: 1 }}
              role="status"
            >
              <motion.div
                className="mx-auto mb-4 grid h-20 w-20 place-items-center rounded-full text-4xl text-white"
                style={{ background: PLAY.mint.solid }}
                initial={{ scale: 0, rotate: -120 }}
                animate={{ scale: 1, rotate: 0 }}
                transition={{ type: 'spring', stiffness: 260, damping: 14 }}
                aria-hidden="true"
              >
                ✓
              </motion.div>
              <h1 className="heading text-2xl">Password changed</h1>
              <p className="mt-2 text-ink/70">You're signed in, {done.name.split(' ')[0]}. Taking you to your dashboard…</p>
            </motion.div>
          ) : (
            <>
              <div className="flex items-center gap-3">
                <span className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-2xl bg-ink text-2xl" aria-hidden="true">🔑</span>
                <div>
                  <h1 className="heading text-2xl">Forgot your password?</h1>
                  <p className="text-sm text-ink/70">We'll email you a code to set a new one.</p>
                </div>
              </div>

              {/* Progress through the three steps */}
              <ol className="mt-6 flex items-center gap-2" aria-label="Steps">
                {STEPS.map((s, i) => (
                  <li key={s.key} className="flex flex-1 flex-col gap-1.5" aria-current={i === stepIndex ? 'step' : undefined}>
                    <div className="h-1.5 overflow-hidden rounded-full bg-ink/10">
                      <motion.div
                        className="h-full rounded-full bg-brand"
                        initial={false}
                        animate={{ width: i <= stepIndex ? '100%' : '0%' }}
                        transition={{ duration: 0.4, ease: [0.2, 0.8, 0.2, 1] }}
                      />
                    </div>
                    <span className={`text-xs font-bold ${i <= stepIndex ? 'text-ink' : 'text-ink/40'}`}>{s.label}</span>
                  </li>
                ))}
              </ol>

              <div className="mt-6">
                <AnimatePresence mode="wait" initial={false}>
                  {step === 'email' && (
                    <motion.form key="email" {...SLIDE} onSubmit={sendCode} className="space-y-3">
                      <div>
                        <label className="label" htmlFor={`${id}-email`}>Your account's email</label>
                        <input
                          id={`${id}-email`}
                          type="email"
                          required
                          autoComplete="email"
                          className="input"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                        />
                      </div>
                      <button disabled={busy} className="btn-primary w-full !mt-5">
                        {busy ? 'Sending…' : 'Email me a code'}
                      </button>
                    </motion.form>
                  )}

                  {step === 'code' && (
                    <motion.form key="code" {...SLIDE} onSubmit={checkCode} className="space-y-3">
                      {notice && <p className="rounded-2xl bg-teal-50 px-4 py-3 text-sm text-ink/80">{notice}</p>}
                      <div>
                        <label className="label" htmlFor={`${id}-code`}>6-digit code</label>
                        <input
                          ref={codeRef}
                          id={`${id}-code`}
                          required
                          inputMode="numeric"
                          autoComplete="one-time-code"
                          pattern="\d{6}"
                          maxLength={6}
                          className="input text-center font-display text-3xl font-extrabold tracking-[0.5em]"
                          value={code}
                          onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                        />
                        <p className="mt-1 text-xs text-ink/70">Sent to <b>{email}</b>. Check your spam folder too.</p>
                      </div>
                      <button disabled={busy || code.length !== 6} className="btn-primary w-full !mt-5">
                        {busy ? 'Checking…' : 'Continue'}
                      </button>
                      <div className="flex items-center justify-between text-sm">
                        <button type="button" className="font-bold text-ink/70 hover:text-ink" onClick={() => { setStep('email'); setError(null); }}>
                          ← Different email
                        </button>
                        <button
                          type="button"
                          disabled={busy || resendIn > 0}
                          onClick={() => sendCode()}
                          className="font-bold text-brand-600 disabled:text-ink/40"
                        >
                          {resendIn > 0 ? `Resend code in ${resendIn}s` : 'Resend code'}
                        </button>
                      </div>
                    </motion.form>
                  )}

                  {step === 'password' && (
                    <motion.form key="password" {...SLIDE} onSubmit={save} className="space-y-3">
                      <div>
                        <label className="label" htmlFor={`${id}-new`}>New password</label>
                        <div className="relative">
                          <input
                            id={`${id}-new`}
                            type={showPassword ? 'text' : 'password'}
                            required
                            autoComplete="new-password"
                            className="input pr-20"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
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
                        <ul className="mt-2 flex flex-wrap gap-2" aria-label="Password rules">
                          {RULES.map((r) => {
                            const ok = r.test(password);
                            return (
                              <li
                                key={r.text}
                                className={`rounded-full px-2.5 py-1 text-xs font-bold transition-colors ${ok ? '' : 'bg-ink/5 text-ink/60'}`}
                                style={ok ? { background: PLAY.mint.bg, color: PLAY.mint.deep } : undefined}
                              >
                                {ok ? '✓' : '○'} {r.text}
                              </li>
                            );
                          })}
                        </ul>
                      </div>
                      <div>
                        <label className="label" htmlFor={`${id}-confirm`}>Type it again</label>
                        <input
                          id={`${id}-confirm`}
                          type={showPassword ? 'text' : 'password'}
                          required
                          autoComplete="new-password"
                          className="input"
                          value={confirm}
                          onChange={(e) => setConfirm(e.target.value)}
                        />
                        {confirm && confirm !== password && <p className="mt-1 text-xs font-semibold text-red-600">The passwords don't match yet.</p>}
                      </div>
                      <button disabled={busy || !passwordOk || password !== confirm} className="btn-primary w-full !mt-5">
                        {busy ? 'Saving…' : 'Save new password'}
                      </button>
                      <p className="text-xs text-ink/60">This also signs you out on your other devices.</p>
                    </motion.form>
                  )}
                </AnimatePresence>
              </div>

              <AnimatePresence>
                {error && (
                  <motion.p
                    role="alert"
                    className="mt-4 rounded-2xl border-2 border-red-200 bg-red-50 px-4 py-3 text-sm font-semibold text-red-700"
                    initial={{ opacity: 0, y: -8 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0 }}
                  >
                    {error}
                  </motion.p>
                )}
              </AnimatePresence>

              <p className="mt-6 text-center text-sm text-ink/70">
                Remembered it? <Link to="/login" className="font-bold text-brand-600">Back to log in</Link>
              </p>
            </>
          )}
        </motion.div>
      </div>
    </section>
  );
}
