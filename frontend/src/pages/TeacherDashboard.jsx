import { useCallback, useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import { useAuth } from '../context/AuthContext.jsx';
import { api } from '../api.js';
import { AccountHero, Panel, Tabs, formatDay, initials } from '../components/AccountUI.jsx';
import DiaryEditor from '../components/family/DiaryEditor.jsx';
import { todayKey } from '../components/family/Diary.jsx';

const TABS = [
  { id: 'attendance', label: '📅 Mark attendance', gradient: 'linear-gradient(135deg, #FF6A00 0%, #FF8F1F 100%)' },
  { id: 'announcement', label: '📣 Post announcement', gradient: 'linear-gradient(135deg, #FFB000 0%, #F25C00 100%)' },
  { id: 'diary', label: '📔 Daily diary', gradient: 'linear-gradient(135deg, #FFC21A 0%, #FF8F1F 100%)' },
];

export default function TeacherDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState('attendance');
  const active = TABS.find((t) => t.id === tab);
  const [students, setStudents] = useState([]);
  const [announcements, setAnnouncements] = useState([]);

  useEffect(() => {
    api('/users', { auth: true }).then((all) => setStudents(all.filter((u) => u.role === 'parent'))).catch(() => {});
    api('/announcements', { auth: true }).then(setAnnouncements).catch(() => {});
  }, []);

  const [diary, setDiary] = useState([]);
  const loadDiary = useCallback(() => api('/diary', { auth: true }).then(setDiary).catch(() => {}), []);
  useEffect(() => { loadDiary(); }, [loadDiary]);
  const wroteToday = diary.some((d) => d.date === todayKey());
  const latestNews = [...announcements].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))[0];

  return (
    <section className="relative overflow-hidden bg-section-cool">
      <div className="section py-6 sm:py-10 relative space-y-6">
        <AccountHero
          user={user}
          role="Teacher account"
          facts={[
            { label: 'Classroom', value: user?.classroom },
            { label: 'Signed in as', value: user?.email },
          ]}
          stats={[
            { label: 'Children on your register', value: students.length, icon: '🧒', hint: user?.classroom || 'your class' },
            { label: 'Diary days, last 30', value: diary.length, icon: '📔', hint: wroteToday ? 'today is written' : 'today not written yet' },
            { label: 'School announcements', value: announcements.length, icon: '📣', hint: latestNews ? `latest ${formatDay(latestNews.createdAt, { day: 'numeric', month: 'short' })}` : 'none yet' },
            { label: 'Register for', value: formatDay(new Date(), { day: 'numeric', month: 'short' }), icon: '📅', hint: formatDay(new Date(), { weekday: 'long' }) },
          ]}
        />

        {students.length > 0 && (
          <Panel title={`Your class${user?.classroom ? `, ${user.classroom}` : ''}`} icon="🧒">
            <ul className="flex flex-wrap gap-3">
              {students.map((s, i) => (
                <motion.li
                  key={s.id}
                  className="flex items-center gap-2.5 rounded-full border-2 border-gold/60 bg-gold-50 py-1.5 pl-1.5 pr-4"
                  initial={{ opacity: 0, scale: 0.5 }}
                  whileInView={{ opacity: 1, scale: 1 }}
                  viewport={{ once: true }}
                  transition={{ type: 'spring', stiffness: 320, damping: 16, delay: i * 0.06 }}
                  whileHover={{ y: -4, rotate: i % 2 ? 2 : -2 }}
                >
                  <span className="grid h-9 w-9 place-items-center rounded-full bg-brand font-display font-extrabold text-ink" aria-hidden="true">
                    {initials(s.childName || s.name)}
                  </span>
                  <span>
                    <span className="block font-display font-bold leading-tight">{s.childName || s.name}</span>
                    <span className="block text-[11px] text-ink/70">Parent: {s.name}</span>
                  </span>
                </motion.li>
              ))}
            </ul>
          </Panel>
        )}

        <Tabs tabs={TABS} value={tab} onChange={setTab} />

        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, x: 30 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -30 }}
            transition={{ type: 'spring', stiffness: 300, damping: 28 }}
          >
            {tab === 'attendance' && <AttendanceTab gradient={active.gradient} />}
            {tab === 'announcement' && <AnnouncementTab gradient={active.gradient} />}
            {tab === 'diary' && <DiaryEditor entries={diary} reload={loadDiary} classroom={user?.classroom} />}
          </motion.div>
        </AnimatePresence>
      </div>
    </section>
  );
}

function AttendanceTab({ gradient }) {
  const [students, setStudents] = useState([]);
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [statuses, setStatuses] = useState({});
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    api('/users', { auth: true })
      .then((all) => setStudents(all.filter((u) => u.role === 'parent')))
      .catch(() => {
        setStudents([
          { id: 'demo-1', name: 'Aarav (demo)', childName: 'Aarav' },
          { id: 'demo-2', name: 'Diya (demo)', childName: 'Diya' },
        ]);
      });
  }, []);

  function setStatus(id, status) {
    setStatuses((s) => ({ ...s, [id]: status }));
  }

  async function save() {
    setMsg(null);
    const tasks = Object.entries(statuses).map(([studentId, status]) =>
      api('/attendance', { auth: true, method: 'POST', body: { studentId, date, status } })
    );
    try {
      await Promise.all(tasks);
      setMsg({ ok: true, msg: 'Attendance saved!' });
    } catch (err) {
      setMsg({ ok: false, msg: err.message });
    }
  }

  return (
    <div className="premium-card">
      <div className="flex items-center gap-3 mb-4 flex-wrap">
        <label className="label !mb-0">Date</label>
        <input type="date" className="input flex-1 min-w-[9rem] max-w-[200px]" value={date} onChange={(e) => setDate(e.target.value)} />
        <button onClick={save} className="btn-primary !py-2 !px-4 w-full sm:w-auto sm:ml-auto">Save attendance</button>
      </div>
      <ul className="divide-y divide-ink/5">
        {students.length === 0 && <li className="py-4 text-ink/70 text-sm">No students yet. (Login as admin to seed users.)</li>}
        {students.map((s) => (
          <li key={s.id} className="py-3 flex items-center justify-between gap-3 flex-wrap">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl grid place-items-center text-lg text-white"
                   style={{ background: gradient }}>
                {(s.childName || s.name).charAt(0)}
              </div>
              <div>
                <div className="font-bold">{s.childName || s.name}</div>
                <div className="text-xs text-ink/70">Parent: {s.name}</div>
              </div>
            </div>
            <div className="flex gap-1">
              {[
                { st: 'present', cls: 'bg-emerald-500' },
                { st: 'absent', cls: 'bg-red-500' },
                { st: 'late', cls: 'bg-amber-500' },
              ].map(({ st, cls }) => (
                <button
                  key={st}
                  onClick={() => setStatus(s.id, st)}
                  className={`px-3 py-1.5 text-xs font-bold rounded-full capitalize transition ${
                    statuses[s.id] === st ? `${cls} text-white shadow` : 'bg-ink/5 hover:bg-ink/10'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>
          </li>
        ))}
      </ul>
      {msg && <p className={`text-sm mt-3 ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>{msg.msg}</p>}
    </div>
  );
}

function AnnouncementTab() {
  const [form, setForm] = useState({ title: '', body: '', audience: 'parents' });
  const [items, setItems] = useState([]);
  const [msg, setMsg] = useState(null);

  useEffect(() => {
    api('/announcements', { auth: true }).then(setItems).catch(() => {});
  }, []);

  async function post(e) {
    e.preventDefault();
    setMsg(null);
    try {
      const created = await api('/announcements', { auth: true, method: 'POST', body: form });
      setItems([{ _id: created.id, ...form, createdAt: new Date().toISOString() }, ...items]);
      setForm({ title: '', body: '', audience: 'parents' });
      setMsg({ ok: true, msg: 'Posted!' });
    } catch (err) {
      setMsg({ ok: false, msg: err.message });
    }
  }

  return (
    <div className="grid md:grid-cols-2 gap-6">
      <form onSubmit={post} className="premium-card space-y-3">
        <h3 className="heading text-lg flex items-center gap-2"><span>✏️</span> New announcement</h3>
        <div>
          <label className="label">Title</label>
          <input className="input" required value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />
        </div>
        <div>
          <label className="label">Audience</label>
          <select className="input" value={form.audience} onChange={(e) => setForm({ ...form, audience: e.target.value })}>
            <option value="all">Everyone</option>
            <option value="parents">Parents</option>
            <option value="teachers">Teachers</option>
          </select>
        </div>
        <div>
          <label className="label">Message</label>
          <textarea className="input min-h-[120px]" required value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} />
        </div>
        <button className="btn-cool w-full">Post announcement</button>
        {msg && <p className={`text-sm ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>{msg.msg}</p>}
      </form>

      <div className="premium-card">
        <h3 className="heading text-lg mb-3 flex items-center gap-2"><span>📣</span> Recent announcements</h3>
        {items.length === 0 ? (
          <p className="text-ink/70 text-sm">Nothing posted yet.</p>
        ) : (
          <ul className="space-y-3 max-h-96 overflow-auto scroll-shadow pr-2">
            {items.map((n) => (
              <li key={n._id} className="rounded-2xl pl-4 pr-3 py-3"
                  style={{ background: 'linear-gradient(90deg, rgba(255, 176, 0,0.10), transparent)', borderLeft: '4px solid #FFB000' }}>
                <div className="font-bold">{n.title}</div>
                <div className="text-sm text-ink/70">{n.body}</div>
                <div className="text-xs text-ink/70 mt-1">to {n.audience}</div>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
