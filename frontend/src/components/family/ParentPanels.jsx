import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import { Empty, Panel, formatDay } from '../AccountUI.jsx';
import { DiaryDay, dayName, todayKey } from './Diary.jsx';

const rupees = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const shortDate = (d) => formatDay(`${d}T00:00:00`, { day: 'numeric', month: 'short', year: 'numeric' });

/* ---------- Class diary ---------- */

export function DiaryPanel({ child, classroom }) {
  const [entries, setEntries] = useState(null);
  const [showAll, setShowAll] = useState(false);

  useEffect(() => {
    api('/diary', { auth: true }).then(setEntries).catch(() => setEntries([]));
  }, []);

  const [latest, ...earlier] = entries || [];
  const shown = showAll ? earlier : earlier.slice(0, 3);
  const title = latest ? (latest.date === todayKey() ? 'Today at school' : `At school, ${dayName(latest.date).toLowerCase()}`) : 'Class diary';

  return (
    <Panel title={title} icon="📔" action={latest?.authorName && <span className="hidden text-xs text-ink/70 sm:inline">from {latest.authorName}</span>}>
      {entries === null ? (
        <p className="text-sm text-ink/70">Loading the diary…</p>
      ) : !latest ? (
        <Empty>
          {classroom
            ? `${child}'s teacher writes here about the day: the theme, stories, play and photos.`
            : "Once the school puts your child in a class, the class diary shows here."}
        </Empty>
      ) : (
        <>
          <DiaryDay entry={latest} />
          {earlier.length > 0 && (
            <div className="mt-6">
              <h3 className="mb-2 text-sm font-bold text-ink/70">Earlier days</h3>
              <ul className="space-y-2">
                {shown.map((e) => (
                  <li key={e._id}>
                    <details className="group rounded-2xl border-2 border-ink/10 px-4 py-3 open:border-gold/60">
                      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 font-display font-bold">
                        {dayName(e.date)}
                        <span className="text-xs font-semibold text-ink/60">
                          {e.photos?.length ? `${e.photos.length} photo${e.photos.length > 1 ? 's' : ''}` : ''}
                          <span className="ml-2 inline-block transition-transform group-open:rotate-180" aria-hidden="true">▾</span>
                        </span>
                      </summary>
                      <div className="mt-3">
                        <DiaryDay entry={e} compact />
                      </div>
                    </details>
                  </li>
                ))}
              </ul>
              {earlier.length > 3 && (
                <button type="button" onClick={() => setShowAll((v) => !v)} className="mt-3 text-sm font-bold text-brand-600 hover:underline">
                  {showAll ? 'Show fewer days' : `Show all ${earlier.length} earlier days`}
                </button>
              )}
            </div>
          )}
        </>
      )}
    </Panel>
  );
}

/* ---------- Fees ---------- */

export function FeesPanel({ className = '' }) {
  const [fees, setFees] = useState(null);

  useEffect(() => {
    api('/fees', { auth: true }).then(setFees).catch(() => setFees([]));
  }, []);

  const today = todayKey();
  const list = (fees || []).map((f) => ({ ...f, state: f.paidOn ? 'paid' : f.dueDate < today ? 'overdue' : 'due' }));
  // Overdue first, then due soonest, then paid most recent
  const order = { overdue: 0, due: 1, paid: 2 };
  list.sort((a, b) => order[a.state] - order[b.state] || (a.state === 'paid' ? b.paidOn.localeCompare(a.paidOn) : a.dueDate.localeCompare(b.dueDate)));
  const owed = list.filter((f) => f.state !== 'paid').reduce((s, f) => s + f.amount, 0);
  const overdue = list.filter((f) => f.state === 'overdue');

  const STATE = {
    overdue: { label: 'Overdue', tile: 'border-red-300 bg-red-50', chip: 'bg-red-600 text-white' },
    due: { label: 'Due', tile: 'border-gold/60 bg-gold-50', chip: 'bg-gold text-ink' },
    paid: { label: 'Paid', tile: 'border-emerald-200 bg-emerald-50', chip: 'bg-emerald-600 text-white' },
  };

  return (
    <Panel title="Fees" icon="🧾" className={className}>
      {fees === null ? (
        <p className="text-sm text-ink/70">Loading fees…</p>
      ) : list.length === 0 ? (
        <Empty>No fees recorded yet.</Empty>
      ) : (
        <>
          <div className="mb-4 flex flex-wrap items-baseline gap-x-3 gap-y-1">
            <span className="font-display text-3xl font-extrabold">{rupees(owed)}</span>
            <span className="text-sm text-ink/70">
              {owed ? 'still to pay' : 'nothing to pay right now'}
              {overdue.length ? `, ${overdue.length} overdue` : ''}
            </span>
          </div>
          <ul className="space-y-2">
            {list.map((f) => (
              <li key={f._id} className={`flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl border-2 px-4 py-3 ${STATE[f.state].tile}`}>
                <div className="mr-auto min-w-0">
                  <div className="font-display font-bold leading-tight">{f.title}</div>
                  <div className="text-xs text-ink/70">
                    {f.state === 'paid' ? `Received ${shortDate(f.paidOn)}` : `Due ${shortDate(f.dueDate)}`}
                    {f.note ? `. ${f.note}` : ''}
                  </div>
                </div>
                <span className="font-display text-lg font-extrabold">{rupees(f.amount)}</span>
                <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${STATE[f.state].chip}`}>{STATE[f.state].label}</span>
              </li>
            ))}
          </ul>
        </>
      )}
      <p className="mt-3 text-xs text-ink/70">Paid at the school office? It shows here once the office marks it received.</p>
    </Panel>
  );
}

/* ---------- Coming up ---------- */

const KIND = {
  holiday: { icon: '🏖️', label: 'Holiday' },
  meeting: { icon: '🤝', label: 'Parent–teacher meeting' },
  celebration: { icon: '🎉', label: 'Celebration' },
  event: { icon: '📌', label: 'Event' },
};

export function ComingUpPanel({ className = '' }) {
  const [events, setEvents] = useState(null);

  useEffect(() => {
    api('/events').then(setEvents).catch(() => setEvents([]));
  }, []);

  const today = todayKey();
  const next = (events || []).filter((e) => (e.endDate || e.date) >= today).slice(0, 5);

  return (
    <Panel
      title="Coming up"
      icon="📅"
      className={className}
      action={<Link to="/calendar" className="text-sm font-bold text-brand-600 hover:underline">Full calendar</Link>}
    >
      {events === null ? (
        <p className="text-sm text-ink/70">Loading the calendar…</p>
      ) : next.length === 0 ? (
        <Empty>Nothing on the school calendar yet.</Empty>
      ) : (
        <ul className="space-y-2">
          {next.map((e) => {
            const k = KIND[e.kind] || KIND.event;
            const running = e.date < today;
            return (
              <li key={e._id} className="flex items-center gap-3 rounded-2xl border-2 border-ink/10 px-3 py-2.5">
                <span className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-xl bg-ink text-center leading-none text-white">
                  <span>
                    <span className="block font-display text-lg font-extrabold">{formatDay(`${e.date}T00:00:00`, { day: 'numeric' })}</span>
                    <span className="block text-[10px] font-bold uppercase">{formatDay(`${e.date}T00:00:00`, { month: 'short' })}</span>
                  </span>
                </span>
                <div className="min-w-0">
                  <div className="font-display font-bold leading-tight">
                    <span aria-hidden="true">{k.icon}</span> {e.title}
                  </div>
                  <div className="text-xs text-ink/70">
                    {k.label}
                    {e.endDate && e.endDate !== e.date ? `, until ${shortDate(e.endDate)}` : ''}
                    {running ? ' (on now)' : ''}
                    {e.branch && e.branch !== 'Both' ? `, ${e.branch} campus` : ''}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}

/* ---------- Review ---------- */

const STATUS = {
  pending: { text: 'Waiting for the school to approve', tone: 'bg-gold-50 text-ink border-gold/60' },
  approved: { text: 'Shown on the home page', tone: 'bg-emerald-50 text-emerald-800 border-emerald-200' },
  hidden: { text: 'Not shown', tone: 'bg-ink/5 text-ink/70 border-ink/10' },
};

/** "Ravi Kumar" → "Ravi K." */
function shortName(name = '') {
  const [first, ...rest] = name.trim().split(/\s+/);
  return first ? `${first}${rest.length ? ` ${rest[rest.length - 1][0].toUpperCase()}.` : ''}` : '';
}

export function ReviewPanel({ user }) {
  const [mine, setMine] = useState(undefined);
  const [form, setForm] = useState({ displayName: shortName(user?.name), text: '', rating: 5 });
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    api('/testimonials/mine', { auth: true })
      .then((r) => {
        setMine(r || null);
        if (r) setForm({ displayName: r.displayName, text: r.text, rating: r.rating });
      })
      .catch(() => setMine(null));
  }, []);

  async function submit(e) {
    e.preventDefault();
    setMsg(null);
    setBusy(true);
    try {
      const saved = await api('/testimonials/mine', { method: 'PUT', auth: true, body: form });
      setMine(saved);
      setMsg({ ok: true, text: 'Thank you! The school will read it before it goes on the home page.' });
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    } finally {
      setBusy(false);
    }
  }

  return (
    <Panel title="Share your experience" icon="💬">
      <form onSubmit={submit} className="grid gap-4 md:grid-cols-2">
        <div className="space-y-3">
          <p className="text-sm text-ink/70">
            A few words about your family's time at Happy Little Leaders helps other parents decide. Approved reviews appear on the home page with the name you choose.
          </p>
          {mine && (
            <p className={`rounded-2xl border-2 px-4 py-2 text-sm font-semibold ${STATUS[mine.status]?.tone || STATUS.pending.tone}`}>
              Your review: {STATUS[mine.status]?.text || STATUS.pending.text}
              {mine.status === 'approved' && '. Saving changes sends it back for approval.'}
            </p>
          )}
          <div>
            <label className="label" htmlFor="review-name">Name to show</label>
            <input
              id="review-name"
              className="input"
              maxLength={40}
              required
              placeholder="e.g. Ravi K."
              value={form.displayName}
              onChange={(e) => setForm({ ...form, displayName: e.target.value })}
            />
          </div>
          <fieldset>
            <legend className="label">Rating</legend>
            <div className="flex gap-1">
              {[1, 2, 3, 4, 5].map((n) => (
                <label key={n} className="cursor-pointer">
                  <input type="radio" name="rating" value={n} checked={form.rating === n} onChange={() => setForm({ ...form, rating: n })} className="sr-only peer" />
                  <span
                    className={`block rounded-lg px-1 text-3xl leading-none peer-focus-visible:outline peer-focus-visible:outline-2 peer-focus-visible:outline-ink ${n <= form.rating ? 'text-gold' : 'text-ink/20'}`}
                    aria-hidden="true"
                  >
                    ★
                  </span>
                  <span className="sr-only">{n} star{n > 1 ? 's' : ''}</span>
                </label>
              ))}
            </div>
          </fieldset>
        </div>
        <div className="flex flex-col gap-3">
          <div className="flex flex-1 flex-col">
            <label className="label" htmlFor="review-text">Your review</label>
            <textarea
              id="review-text"
              className="input min-h-[8rem] flex-1"
              maxLength={400}
              required
              minLength={20}
              placeholder="What has changed for your child since joining?"
              value={form.text}
              onChange={(e) => setForm({ ...form, text: e.target.value })}
            />
            <span className="mt-1 text-right text-xs text-ink/60">{form.text.length} / 400</span>
          </div>
          <button className="btn-cool" disabled={busy || mine === undefined}>
            {busy ? 'Sending…' : mine ? 'Save changes' : 'Send my review'}
          </button>
          {msg && <p role="status" className={`text-sm font-semibold ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>{msg.text}</p>}
        </div>
      </form>
    </Panel>
  );
}
