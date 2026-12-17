import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../api.js';
import { AccountHero, Empty, Panel, Tabs, formatDay, initials } from '../components/AccountUI.jsx';

// What a teacher can do in the app, as the principal reads it
const ACTIONS = {
  login: { label: 'Sign-ins', icon: '🔑', color: '#0F2D4A' },
  attendance: { label: 'Attendance', icon: '✅', color: '#FF6A00' },
  report: { label: 'Reports', icon: '📝', color: '#FFC21A' },
  announcement: { label: 'Announcements', icon: '📣', color: '#2BA88C' },
  diary: { label: 'Diary', icon: '📔', color: '#7B5CE6' },
};
const ACTION_KEYS = Object.keys(ACTIONS);

const PERIODS = [
  { id: 7, label: '7 days' },
  { id: 30, label: '30 days' },
  { id: 90, label: '90 days' },
];

const DAY_MS = 86400000;
const todayKey = () => new Date().toISOString().slice(0, 10);

function sinceText(value) {
  if (!value) return null;
  const mins = Math.round((Date.now() - new Date(value).getTime()) / 60000);
  if (mins < 1) return 'just now';
  if (mins < 60) return `${mins} min ago`;
  const hrs = Math.round(mins / 60);
  if (hrs < 24) return `${hrs} h ago`;
  const days = Math.round(hrs / 24);
  return days === 1 ? 'yesterday' : `${days} days ago`;
}

function timeOf(value) {
  return new Date(value).toLocaleTimeString('en-IN', { hour: 'numeric', minute: '2-digit' });
}

/** How a teacher is doing at a glance: active today, quiet for a while, or never seen. */
function standing(t) {
  if (!t.lastActiveAt) return { text: 'No activity yet', tone: 'bg-ink/10 text-ink/70' };
  const days = Math.floor((Date.now() - new Date(t.lastActiveAt).getTime()) / DAY_MS);
  if (new Date(t.lastActiveAt).toISOString().slice(0, 10) === todayKey()) return { text: 'Active today', tone: 'bg-[#2BA88C]/15 text-[#16715D]' };
  if (days <= 2) return { text: `Active ${sinceText(t.lastActiveAt)}`, tone: 'bg-gold/25 text-ink' };
  return { text: `Quiet for ${days} days`, tone: 'bg-brand/15 text-brand-800' };
}

/** One sentence per log entry, e.g. "marked Aarav late on 2026-12-08". */
function describe(e) {
  switch (e.action) {
    case 'login':
      return 'signed in';
    case 'attendance': {
      const [status, , date] = (e.detail || '').split(' ');
      return `marked ${e.student || 'a child'} ${status || 'present'}${date ? ` for ${formatDay(date)}` : ''}`;
    }
    case 'report':
      return `wrote ${e.detail ? `a ${e.detail}` : 'a'} report for ${e.student || 'a child'}`;
    case 'announcement':
      return `posted “${e.detail || 'an announcement'}”`;
    case 'diary': {
      const m = /^(Wrote|Updated) the diary for (\d{4}-\d{2}-\d{2})$/.exec(e.detail || '');
      return m ? `${m[1] === 'Wrote' ? 'wrote' : 'updated'} the class diary for ${formatDay(m[2])}` : 'wrote the class diary';
    }
    default:
      return e.action;
  }
}

export default function PrincipalDashboard() {
  const { user } = useAuth();
  const [days, setDays] = useState(30);
  const [teacherId, setTeacherId] = useState('');
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    const q = new URLSearchParams({ days: String(days), ...(teacherId ? { teacherId } : {}) });
    api(`/activity?${q}`, { auth: true })
      .then((d) => { if (!cancelled) setData(d); })
      .catch((err) => { if (!cancelled) setError(err.message || 'Could not load teacher activity'); });
    return () => { cancelled = true; };
  }, [days, teacherId]);

  const teachers = data?.teachers || [];
  const feed = data?.feed || [];
  const daily = data?.daily || [];
  const shown = teacherId ? teachers.filter((t) => String(t.id) === teacherId) : teachers;

  const totals = useMemo(() => {
    const sum = Object.fromEntries(ACTION_KEYS.map((k) => [k, 0]));
    for (const t of shown) for (const k of ACTION_KEYS) sum[k] += t.counts[k];
    return sum;
  }, [shown]);
  const activeToday = teachers.filter((t) => t.lastActiveAt && new Date(t.lastActiveAt).toISOString().slice(0, 10) === todayKey()).length;
  const quiet = teachers.filter((t) => !t.lastActiveAt || Date.now() - new Date(t.lastActiveAt).getTime() > 3 * DAY_MS).length;
  const busiest = Math.max(1, ...teachers.map((t) => ACTION_KEYS.reduce((n, k) => n + t.counts[k], 0)));

  // Feed grouped by calendar day, newest first
  const feedByDay = useMemo(() => {
    const groups = new Map();
    for (const e of feed) {
      const key = new Date(e.at).toISOString().slice(0, 10);
      if (!groups.has(key)) groups.set(key, []);
      groups.get(key).push(e);
    }
    return [...groups.entries()];
  }, [feed]);

  const teacherName = teacherId ? teachers.find((t) => String(t.id) === teacherId)?.name : null;

  return (
    <section className="relative overflow-hidden bg-section-indigo">
      <div className="section relative space-y-6 py-6 sm:py-10">
        <AccountHero
          user={user}
          role="Principal's desk"
          facts={[
            { label: 'Watching', value: teacherName || `All ${teachers.length} ${teachers.length === 1 ? 'teacher' : 'teachers'}` },
            { label: 'Period', value: `Last ${days} days` },
          ]}
          stats={[
            { label: 'Active today', value: activeToday, icon: '🟢', hint: `of ${teachers.length} ${teachers.length === 1 ? 'teacher' : 'teachers'}` },
            { label: 'Attendance marked', value: totals.attendance, icon: '✅', hint: `in the last ${days} days` },
            { label: 'Reports written', value: totals.report, icon: '📝', hint: `in the last ${days} days` },
            { label: 'Quiet 3+ days', value: quiet, icon: '⏳', hint: quiet ? 'worth a check-in' : 'everyone is active' },
          ]}
        >
          <div className="relative mt-5">
            <Link to="/dashboard-admin" className="text-sm font-bold text-gold hover:underline">← Back to the admin dashboard</Link>
          </div>
        </AccountHero>

        <div className="flex flex-wrap items-center gap-3">
          <Tabs tabs={PERIODS} value={days} onChange={setDays} />
          <label className="ml-auto flex items-center gap-2 text-sm font-semibold text-ink/80">
            Teacher
            <select
              value={teacherId}
              onChange={(e) => setTeacherId(e.target.value)}
              className="input !w-auto !py-2"
            >
              <option value="">Everyone</option>
              {teachers.map((t) => (
                <option key={t.id} value={t.id}>{t.name}{t.classroom ? ` (${t.classroom})` : ''}</option>
              ))}
            </select>
          </label>
        </div>

        {error && <p role="alert" className="rounded-2xl bg-brand/10 px-4 py-3 font-semibold text-brand-800">{error}</p>}
        {!data && !error && <Empty>Loading teacher activity…</Empty>}

        {data && (
          <div className="grid gap-6 lg:grid-cols-5">
            <Panel title="Teachers" icon="🧑‍🏫" className="lg:col-span-3">
              {shown.length === 0 ? (
                <Empty>No teacher accounts yet. Add teachers from the Users tab on the admin dashboard.</Empty>
              ) : (
                <ul className="space-y-3">
                  {shown.map((t) => {
                    const s = standing(t);
                    const total = ACTION_KEYS.reduce((n, k) => n + t.counts[k], 0);
                    return (
                      <li key={t.id} className="rounded-2xl border-2 border-ink/10 p-4">
                        <div className="flex flex-wrap items-center gap-3">
                          <span className="grid h-11 w-11 flex-shrink-0 place-items-center rounded-2xl bg-ink font-display font-extrabold text-gold" aria-hidden="true">
                            {initials(t.name)}
                          </span>
                          <span className="min-w-0 flex-1">
                            <span className="block font-display font-bold">{t.name}</span>
                            <span className="block truncate text-sm text-ink/70">
                              {[t.classroom || 'No classroom', t.lastLoginAt ? `signed in ${sinceText(t.lastLoginAt)}` : 'no sign-in in this period'].join(' · ')}
                            </span>
                          </span>
                          <span className={`rounded-full px-3 py-1 text-xs font-bold ${s.tone}`}>{s.text}</span>
                        </div>
                        <div className="mt-3">
                          <div className="mb-1 text-sm font-semibold text-ink/80">
                            {total} {total === 1 ? 'action' : 'actions'} on {t.activeDays} {t.activeDays === 1 ? 'day' : 'days'}
                          </div>
                          <div className="h-3 overflow-hidden rounded-full bg-gold-100">
                            <motion.div
                              className="h-full rounded-full"
                              style={{ background: 'linear-gradient(90deg, #FFC21A, #FF6A00)' }}
                              initial={{ width: 0 }}
                              animate={{ width: `${(total / busiest) * 100}%` }}
                              transition={{ duration: 0.6, ease: [0.23, 1, 0.32, 1] }}
                            />
                          </div>
                        </div>
                        <dl className="mt-3 grid grid-cols-3 gap-2 text-center sm:grid-cols-5">
                          {ACTION_KEYS.map((k) => (
                            <div key={k} className="rounded-xl bg-gold-50 px-1 py-2">
                              <dt className="truncate text-[11px] font-semibold text-ink/70">{ACTIONS[k].label}</dt>
                              <dd className="font-display text-lg font-extrabold">{t.counts[k]}</dd>
                            </div>
                          ))}
                        </dl>
                        {!teacherId && (
                          <button onClick={() => setTeacherId(String(t.id))} className="mt-2 text-sm font-bold text-brand-600 hover:underline">
                            See all of {t.name}'s activity
                          </button>
                        )}
                      </li>
                    );
                  })}
                </ul>
              )}
            </Panel>

            <Panel title="Day by day" icon="📈" className="lg:col-span-2">
              <DailyChart daily={daily} />
            </Panel>

            <Panel
              title={teacherName ? `${teacherName}'s activity` : 'Latest activity'}
              icon="🕒"
              className="lg:col-span-5"
              action={teacherId && <button onClick={() => setTeacherId('')} className="text-sm font-bold text-brand-600 hover:underline">Show everyone</button>}
            >
              {feed.length === 0 ? (
                <Empty>Nothing in the last {days} days. Sign-ins, attendance, diary days, reports and announcements appear here as teachers use the site.</Empty>
              ) : (
                <div className="space-y-5">
                  {feedByDay.map(([day, items]) => (
                    <div key={day}>
                      <h3 className="mb-2 font-display text-sm font-bold text-ink/70">
                        {day === todayKey() ? 'Today' : formatDay(day, { weekday: 'long', day: 'numeric', month: 'long' })}
                      </h3>
                      <ul className="divide-y-2 divide-ink/5">
                        {items.map((e, i) => (
                          <motion.li
                            key={e.id}
                            className="flex items-center gap-3 py-2.5"
                            initial={{ opacity: 0, y: 8 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ duration: 0.25, ease: [0.23, 1, 0.32, 1], delay: Math.min(i, 8) * 0.03 }}
                          >
                            <span className="grid h-9 w-9 flex-shrink-0 place-items-center rounded-xl text-base" style={{ background: `${ACTIONS[e.action].color}1f` }} aria-hidden="true">
                              {ACTIONS[e.action].icon}
                            </span>
                            <span className="min-w-0 flex-1 text-sm">
                              <b className="font-display">{e.teacher.name}</b> {describe(e)}
                              {e.classroom && e.action !== 'login' && <span className="text-ink/60"> · {e.classroom}</span>}
                            </span>
                            <time dateTime={e.at} className="flex-shrink-0 text-xs font-semibold text-ink/60">{timeOf(e.at)}</time>
                          </motion.li>
                        ))}
                      </ul>
                    </div>
                  ))}
                  {feed.length >= 150 && <p className="text-xs text-ink/60">Showing the latest 150 entries. Pick a teacher or a shorter period to see further back.</p>}
                </div>
              )}
            </Panel>

            <WeeklySummary />
          </div>
        )}
      </div>
    </section>
  );
}

/**
 * The weekly summary email: preview it here exactly as it will arrive, and
 * send it now. It also goes out by itself every Monday morning once the
 * server has email settings.
 */
function WeeklySummary() {
  const [digest, setDigest] = useState(null);
  const [state, setState] = useState({ busy: false, msg: null, ok: true });

  async function preview() {
    setState({ busy: true, msg: null, ok: true });
    try {
      setDigest(await api('/activity/digest', { auth: true }));
      setState({ busy: false, msg: null, ok: true });
    } catch (err) {
      setState({ busy: false, msg: err.message, ok: false });
    }
  }

  async function send() {
    setState({ busy: true, msg: null, ok: true });
    try {
      const res = await api('/activity/digest/send', { method: 'POST', auth: true });
      setState({ busy: false, ok: true, msg: `Sent to ${res.to.join(', ')}.` });
    } catch (err) {
      setState({ busy: false, ok: false, msg: err.message });
    }
  }

  return (
    <Panel
      title="Weekly summary email"
      icon="✉️"
      className="lg:col-span-5"
      action={!digest && (
        <button onClick={preview} disabled={state.busy} className="text-sm font-bold text-brand-600 hover:underline disabled:opacity-50">
          {state.busy ? 'Loading…' : 'Preview this week'}
        </button>
      )}
    >
      {!digest ? (
        <p className="text-sm text-ink/75">
          Every Monday morning the principal gets one email with the past week: what each teacher did, attendance, new
          admission enquiries, fees overdue and the dates coming up.
        </p>
      ) : (
        <div className="space-y-3">
          <p className="text-sm text-ink/75">
            {digest.emailReady
              ? <>Goes to <b>{digest.recipients.join(', ') || 'no one yet'}</b> every Monday from 8 am.</>
              : 'Email is not set up on the server yet, so this is a preview only. Once SMTP settings are added, it goes out every Monday from 8 am.'}
          </p>
          <iframe
            title="Weekly summary preview"
            sandbox=""
            srcDoc={digest.html}
            className="h-[28rem] w-full rounded-2xl border-2 border-ink/10 bg-white"
          />
          <div className="flex flex-wrap items-center gap-3">
            <button onClick={send} disabled={state.busy || !digest.emailReady} className="btn-cool disabled:opacity-50">
              {state.busy ? 'Sending…' : 'Email it now'}
            </button>
            <button onClick={preview} disabled={state.busy} className="btn-ghost">Refresh</button>
          </div>
        </div>
      )}
      {state.msg && <p role="status" className={`mt-3 text-sm font-semibold ${state.ok ? 'text-emerald-700' : 'text-red-700'}`}>{state.msg}</p>}
    </Panel>
  );
}

/** Stacked bars, one per day, coloured by kind of action. */
function DailyChart({ daily }) {
  const totals = daily.map((d) => ACTION_KEYS.reduce((n, k) => n + d[k], 0));
  const max = Math.max(1, ...totals);
  const sum = totals.reduce((a, b) => a + b, 0);
  if (!sum) return <Empty>No activity in this period yet.</Empty>;
  const busiestIndex = totals.indexOf(Math.max(...totals));
  return (
    <div>
      <div
        className="flex h-48 items-end gap-[2px]"
        role="img"
        aria-label={`${sum} teacher actions over ${daily.length} days. Busiest day: ${formatDay(daily[busiestIndex].date)} with ${totals[busiestIndex]}.`}
      >
        {daily.map((d, i) => (
          <div key={d.date} className="group relative flex h-full flex-1 flex-col justify-end" title={`${formatDay(d.date)}: ${totals[i]} ${totals[i] === 1 ? 'action' : 'actions'}`}>
            <div className="flex flex-col-reverse overflow-hidden rounded-t-md" style={{ height: `${(totals[i] / max) * 100}%` }}>
              {ACTION_KEYS.map((k) => d[k] > 0 && (
                <div key={k} style={{ height: `${(d[k] / totals[i]) * 100}%`, background: ACTIONS[k].color }} />
              ))}
            </div>
          </div>
        ))}
      </div>
      <div className="mt-1 flex justify-between text-[11px] font-semibold text-ink/60">
        <span>{formatDay(daily[0].date, { day: 'numeric', month: 'short' })}</span>
        <span>Today</span>
      </div>
      <ul className="mt-4 flex flex-wrap gap-x-4 gap-y-1.5 text-xs font-semibold text-ink/80">
        {ACTION_KEYS.map((k) => (
          <li key={k} className="flex items-center gap-1.5">
            <span className="h-3 w-3 rounded" style={{ background: ACTIONS[k].color }} aria-hidden="true" />
            {ACTIONS[k].label}
          </li>
        ))}
      </ul>
    </div>
  );
}
