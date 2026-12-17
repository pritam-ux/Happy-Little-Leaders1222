import { useEffect, useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../api.js';
import { PHONES, WHATSAPP_URL } from '../config.js';
import { AccountHero, Bar, Empty, Panel, Ring, formatDay, initials } from '../components/AccountUI.jsx';
import { PhoneIcon, WhatsAppIcon } from '../components/BrandIcons.jsx';
import { ComingUpPanel, DiaryPanel, FeesPanel, ReviewPanel } from '../components/family/ParentPanels.jsx';

const STATUS = {
  present: { label: 'Present', face: '😀', tile: 'bg-emerald-100 text-emerald-800 border-emerald-300' },
  late: { label: 'Late', face: '⏰', tile: 'bg-amber-100 text-amber-800 border-amber-300' },
  absent: { label: 'Absent', face: '🏠', tile: 'bg-red-100 text-red-800 border-red-300' },
};

export default function ParentDashboard() {
  const { user } = useAuth();
  const [attendance, setAttendance] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [reports, setReports] = useState([]);
  const [err, setErr] = useState(null);

  useEffect(() => {
    Promise.all([
      api('/attendance', { auth: true }).catch((e) => { setErr(e.message); return []; }),
      api('/announcements', { auth: true }).catch(() => []),
      api('/reports', { auth: true }).catch(() => []),
    ]).then(([a, n, r]) => {
      setAttendance(a);
      setAnnouncements(n);
      setReports(r);
    });
  }, []);

  const child = user?.childName || 'your child';

  const att = useMemo(() => {
    const days = [...attendance].sort((a, b) => new Date(b.date) - new Date(a.date));
    const count = (s) => days.filter((d) => d.status === s).length;
    const present = count('present');
    const late = count('late');
    const absent = count('absent');
    let streak = 0;
    for (const d of days) {
      if (d.status === 'absent') break;
      streak += 1;
    }
    return {
      days,
      present,
      late,
      absent,
      total: days.length,
      pct: days.length ? Math.round(((present + late) / days.length) * 100) : 0,
      streak,
      classroom: days[0]?.classroom || user?.classroom,
    };
  }, [attendance, user]);

  const latest = reports[reports.length - 1];
  const previous = reports[reports.length - 2];
  const skills = latest?.skills ? Object.entries(latest.skills) : [];
  const average = skills.length ? skills.reduce((sum, [, v]) => sum + v, 0) / skills.length : 0;
  const best = skills.length ? [...skills].sort((a, b) => b[1] - a[1])[0] : null;
  const news = [...announcements].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

  return (
    <section className="relative overflow-hidden bg-section-warm">
      <div className="section py-6 sm:py-10 relative space-y-6">
        <AccountHero
          user={user}
          role="Parent account"
          facts={[
            { label: 'Child', value: user?.childName },
            { label: 'Classroom', value: att.classroom },
            { label: 'Signed in as', value: user?.email },
          ]}
          stats={[
            { label: 'Attendance', value: att.pct, suffix: '%', icon: '📅', hint: `${att.present + att.late} of ${att.total} days at school` },
            { label: 'Days in a row', value: att.streak, icon: '🔥', hint: att.streak ? 'without an absence' : 'starts with the next day in' },
            { label: 'Latest report', value: average ? `${average.toFixed(1)}/5` : 'None yet', icon: '⭐', hint: latest ? latest.term : 'published by the teacher' },
            { label: 'School news', value: news.length, icon: '📣', hint: news[0] ? `latest ${formatDay(news[0].createdAt, { day: 'numeric', month: 'short' })}` : 'nothing new' },
          ]}
        />

        {err && <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-red-700">Couldn't load attendance: {err}</p>}

        <DiaryPanel child={child} classroom={att.classroom} />

        <div className="grid gap-6 lg:grid-cols-5">
          <Panel title={`${user?.childName ? `${user.childName}'s` : 'Attendance'} last ${att.days.slice(0, 7).length || ''} school days`} icon="🗓️" className="lg:col-span-3">
            {att.total === 0 ? (
              <Empty>No attendance has been recorded yet. It appears here once the teacher marks the register.</Empty>
            ) : (
              <>
                <div className="flex flex-wrap items-center gap-5">
                  <Ring pct={att.pct} label="at school" />
                  <div className="grid flex-1 grid-cols-3 gap-2 min-w-[14rem]">
                    {['present', 'late', 'absent'].map((s) => (
                      <div key={s} className={`rounded-2xl border-2 px-3 py-2 text-center ${STATUS[s].tile}`}>
                        <div className="font-display text-3xl font-extrabold leading-none">{att[s]}</div>
                        <div className="text-xs font-bold">{STATUS[s].label}</div>
                      </div>
                    ))}
                  </div>
                </div>

                <ul className="mt-5 grid grid-cols-7 gap-1.5 sm:gap-2">
                  {att.days.slice(0, 7).reverse().map((d, i) => {
                    const s = STATUS[d.status] || { label: d.status, face: '❔', tile: 'bg-ink/5 text-ink/70 border-ink/10' };
                    return (
                      <motion.li
                        key={d._id}
                        className={`rounded-2xl border-2 px-1 py-2 text-center ${s.tile}`}
                        initial={{ opacity: 0, y: 20, scale: 0.6 }}
                        whileInView={{ opacity: 1, y: 0, scale: 1 }}
                        viewport={{ once: true }}
                        transition={{ type: 'spring', stiffness: 320, damping: 16, delay: 0.3 + i * 0.07 }}
                        whileHover={{ y: -5, rotate: i % 2 ? 3 : -3 }}
                        title={`${formatDay(d.date)}: ${s.label}`}
                      >
                        <div className="text-[11px] font-bold">{formatDay(d.date, { weekday: 'short' })}</div>
                        <div className="text-xl sm:text-2xl" aria-hidden="true">{s.face}</div>
                        <div className="font-display text-sm font-extrabold">{formatDay(d.date, { day: 'numeric' })}</div>
                        <span className="sr-only">{s.label}</span>
                      </motion.li>
                    );
                  })}
                </ul>
                <p className="mt-3 text-sm text-ink/70">
                  {att.absent === 0
                    ? `${child} hasn't missed a day in this period.`
                    : `${child} missed ${att.absent} ${att.absent === 1 ? 'day' : 'days'} and was late ${att.late} ${att.late === 1 ? 'time' : 'times'} in this period.`}
                </p>
              </>
            )}
          </Panel>

          <Panel title="From the school" icon="📣" className="lg:col-span-2">
            {news.length === 0 ? (
              <Empty>No announcements right now.</Empty>
            ) : (
              <ul className="space-y-3">
                {news.map((n, i) => (
                  <motion.li
                    key={n._id}
                    className={`rounded-2xl p-4 ${i === 0 ? 'bg-ink text-white' : 'bg-gold-50 border-2 border-gold/50'}`}
                    initial={{ opacity: 0, x: 40 }}
                    whileInView={{ opacity: 1, x: 0 }}
                    viewport={{ once: true }}
                    transition={{ type: 'spring', stiffness: 220, damping: 22, delay: i * 0.1 }}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${i === 0 ? 'bg-gold text-ink' : 'bg-white text-ink/70'}`}>
                        {i === 0 ? 'Newest' : formatDay(n.createdAt)}
                      </span>
                      {i === 0 && <span className="text-xs text-white/70">{formatDay(n.createdAt)}</span>}
                    </div>
                    <div className="mt-1.5 font-display text-lg font-bold leading-snug">{n.title}</div>
                    <div className={`mt-0.5 text-sm ${i === 0 ? 'text-white/80' : 'text-ink/70'}`}>{n.body}</div>
                  </motion.li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className="grid gap-6 lg:grid-cols-5">
          <FeesPanel className="lg:col-span-3" />
          <ComingUpPanel className="lg:col-span-2" />
        </div>

        <Panel
          title={latest ? `Progress report, ${latest.term}` : 'Progress reports'}
          icon="📈"
          action={best && <span className="chip hidden sm:inline-flex">Strongest: {best[0]}</span>}
        >
          {!latest ? (
            <Empty>Reports appear here once {user?.childName ? `${user.childName}'s` : 'the'} teacher publishes them.</Empty>
          ) : (
            <div className="grid gap-6 md:grid-cols-2">
              <div>
                <blockquote className="rounded-3xl bg-gold-50 border-2 border-gold/50 p-5 font-display text-lg font-semibold leading-snug text-ink">
                  “{latest.summary}”
                  <footer className="mt-2 font-sans text-sm font-semibold text-ink/70">Teacher's note, {latest.term}</footer>
                </blockquote>
                {reports.length > 1 && (
                  <div className="mt-4">
                    <div className="mb-2 text-sm font-bold text-ink/70">Earlier reports</div>
                    <ul className="space-y-2">
                      {reports.slice(0, -1).reverse().map((r) => (
                        <li key={r._id} className="rounded-2xl border-2 border-ink/10 px-4 py-3">
                          <div className="font-display font-bold">{r.term}</div>
                          <div className="text-sm text-ink/70">{r.summary}</div>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              <div className="space-y-3.5">
                {skills.map(([k, v], i) => {
                  const before = previous?.skills?.[k];
                  const change = before == null ? null : v - before;
                  return (
                    <Bar
                      key={k}
                      label={k}
                      value={v}
                      delay={i * 0.08}
                      right={
                        <>
                          {v}/5
                          {change > 0 && <span className="ml-1.5 text-emerald-700">▲ up {change}</span>}
                          {change < 0 && <span className="ml-1.5 text-red-700">▼ down {-change}</span>}
                        </>
                      }
                    />
                  );
                })}
                {previous && <p className="text-xs text-ink/70">Arrows compare with {previous.term}.</p>}
              </div>
            </div>
          )}
        </Panel>

        <ReviewPanel user={user} />

        <Panel title="Need to reach the school?" icon="👋">
          <div className="flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-3 mr-auto">
              <span className="grid h-12 w-12 flex-shrink-0 place-items-center rounded-2xl bg-ink font-display font-extrabold text-gold" aria-hidden="true">
                {initials(user?.name)}
              </span>
              <p className="text-sm text-ink/70 max-w-md">
                Tell us if {child} will be away, or ask anything about the day. Mention {user?.childName ? `${user.childName}'s` : "your child's"} name
                {att.classroom ? ` and ${att.classroom}` : ''} so we can help quickly.
              </p>
            </div>
            <a href={`tel:+91${PHONES[0]}`} className="btn-primary"><PhoneIcon className="h-5 w-5" /> Call {PHONES[0]}</a>
            <a href={WHATSAPP_URL} target="_blank" rel="noopener noreferrer" className="btn text-ink" style={{ background: '#25D366', '--edge': '#128C4B' }}>
              <WhatsAppIcon className="h-5 w-5" /> WhatsApp
            </a>
          </div>
        </Panel>
      </div>
    </section>
  );
}
