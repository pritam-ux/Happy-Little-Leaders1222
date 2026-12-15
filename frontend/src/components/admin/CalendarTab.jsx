import { useEffect, useState } from 'react';
import { api, apiUrl } from '../../api.js';
import { Empty, Panel, formatDay } from '../AccountUI.jsx';

export const EVENT_KINDS = {
  holiday: { label: 'Holiday', icon: '🏖️', chip: 'bg-sky-100 border-sky-300 text-sky-900' },
  meeting: { label: 'Parent–teacher meeting', icon: '🤝', chip: 'bg-violet-100 border-violet-300 text-violet-900' },
  celebration: { label: 'Celebration', icon: '🎉', chip: 'bg-gold-100 border-gold text-ink' },
  event: { label: 'School event', icon: '📌', chip: 'bg-emerald-100 border-emerald-300 text-emerald-900' },
};

const BLANK = { title: '', date: '', endDate: '', kind: 'event', branch: 'Both', notes: '' };
const todayIso = () => new Date().toISOString().slice(0, 10);

export default function CalendarTab() {
  const [events, setEvents] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [form, setForm] = useState(BLANK);
  const [editingId, setEditingId] = useState(null);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    api('/events', { auth: true })
      .then(setEvents)
      .catch((e) => setMsg({ ok: false, text: e.message }))
      .finally(() => setLoaded(true));
  }, []);

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  async function save(e) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const body = { ...form, endDate: form.endDate || '' };
      if (editingId) {
        const updated = await api(`/events/${editingId}`, { auth: true, method: 'PATCH', body });
        setEvents((list) => list.map((x) => (x._id === editingId ? updated : x)));
        setMsg({ ok: true, text: 'Event updated.' });
      } else {
        const created = await api('/events', { auth: true, method: 'POST', body });
        setEvents((list) => [...list, created]);
        setMsg({ ok: true, text: 'Event added to the calendar.' });
      }
      setForm(BLANK);
      setEditingId(null);
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    } finally {
      setBusy(false);
    }
  }

  function edit(ev) {
    setEditingId(ev._id);
    setForm({ ...BLANK, ...ev, endDate: ev.endDate || '', notes: ev.notes || '' });
    setMsg(null);
  }

  async function remove(ev) {
    if (!confirm(`Delete "${ev.title}" from the calendar?`)) return;
    try {
      await api(`/events/${ev._id}`, { auth: true, method: 'DELETE' });
      setEvents((list) => list.filter((x) => x._id !== ev._id));
      if (editingId === ev._id) { setEditingId(null); setForm(BLANK); }
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    }
  }

  const feed = apiUrl('/events/calendar.ics');
  const feedAbsolute = feed.startsWith('http') ? feed : `${window.location.origin}${feed}`;
  async function copyFeed() {
    try {
      await navigator.clipboard.writeText(feedAbsolute);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {}
  }

  const sorted = [...events].sort((a, b) => a.date.localeCompare(b.date));
  const today = todayIso();
  const upcoming = sorted.filter((e) => (e.endDate || e.date) >= today);
  const past = sorted.filter((e) => (e.endDate || e.date) < today).reverse();

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <div className="space-y-6 lg:col-span-2">
        <form onSubmit={save} className="premium-card space-y-3">
          <h3 className="heading flex items-center gap-2 text-lg">
            <span>{editingId ? '✏️' : '➕'}</span> {editingId ? 'Edit event' : 'Add to the calendar'}
          </h3>
          <div>
            <label className="label" htmlFor="ev-title">What's happening</label>
            <input id="ev-title" className="input" required maxLength={120} placeholder="e.g. Sankranti holidays" value={form.title} onChange={set('title')} />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="ev-date">First day</label>
              <input id="ev-date" type="date" className="input" required value={form.date} onChange={set('date')} />
            </div>
            <div>
              <label className="label" htmlFor="ev-end">Last day (optional)</label>
              <input id="ev-end" type="date" className="input" min={form.date || undefined} value={form.endDate} onChange={set('endDate')} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label" htmlFor="ev-kind">Type</label>
              <select id="ev-kind" className="input" value={form.kind} onChange={set('kind')}>
                {Object.entries(EVENT_KINDS).map(([k, v]) => <option key={k} value={k}>{v.label}</option>)}
              </select>
            </div>
            <div>
              <label className="label" htmlFor="ev-branch">Campus</label>
              <select id="ev-branch" className="input" value={form.branch} onChange={set('branch')}>
                <option value="Both">Both campuses</option>
                <option value="Chintalkunta">Chintalkunta</option>
                <option value="Vanasthalipuram">Vanasthalipuram</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label" htmlFor="ev-notes">Notes for families (optional)</label>
            <textarea id="ev-notes" className="input min-h-[90px]" maxLength={500} placeholder="e.g. School reopens on Monday the 19th." value={form.notes} onChange={set('notes')} />
          </div>
          <div className="flex gap-2">
            <button className="btn-cool flex-1" disabled={busy}>{busy ? 'Saving…' : editingId ? 'Save changes' : 'Add event'}</button>
            {editingId && <button type="button" className="btn-ghost" onClick={() => { setEditingId(null); setForm(BLANK); }}>Cancel</button>}
          </div>
          {msg && <p role="status" className={`text-sm ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>{msg.text}</p>}
        </form>

        <div className="premium-card space-y-2">
          <h3 className="heading flex items-center gap-2 text-lg"><span>🔗</span> Subscribe link</h3>
          <p className="text-sm text-ink/70">
            Families and staff can add this link to Google Calendar or their phone's calendar ("From URL"), and new dates appear on their own.
          </p>
          <div className="flex gap-2">
            <input className="input flex-1 text-xs" readOnly value={feedAbsolute} onFocus={(e) => e.target.select()} aria-label="Calendar subscribe link" />
            <button type="button" className="btn-ghost !px-3 text-sm" onClick={copyFeed}>{copied ? 'Copied' : 'Copy'}</button>
          </div>
        </div>
      </div>

      <div className="space-y-6 lg:col-span-3">
        <Panel title="Coming up" icon="🗓️">
          {!loaded ? <Empty>Loading the calendar…</Empty> : upcoming.length === 0 ? (
            <Empty>Nothing on the calendar yet. Add holidays and meetings so families can plan.</Empty>
          ) : (
            <EventList items={upcoming} onEdit={edit} onDelete={remove} />
          )}
        </Panel>
        {past.length > 0 && (
          <Panel title="Recently passed" icon="📜">
            <EventList items={past.slice(0, 10)} onEdit={edit} onDelete={remove} muted />
          </Panel>
        )}
      </div>
    </div>
  );
}

function EventList({ items, onEdit, onDelete, muted = false }) {
  return (
    <ul className={`space-y-2.5 ${muted ? 'opacity-70' : ''}`}>
      {items.map((ev) => {
        const kind = EVENT_KINDS[ev.kind] || EVENT_KINDS.event;
        const range = ev.endDate && ev.endDate !== ev.date
          ? `${formatDay(ev.date, { day: 'numeric', month: 'short' })} to ${formatDay(ev.endDate, { day: 'numeric', month: 'short' })}`
          : formatDay(ev.date, { weekday: 'long', day: 'numeric', month: 'short' });
        return (
          <li key={ev._id} className="flex items-start gap-3 rounded-2xl border-2 border-ink/10 p-3">
            <span className="grid h-14 w-14 flex-shrink-0 place-items-center rounded-2xl bg-ink text-center leading-none text-white">
              <span>
                <span className="block font-display text-xl font-extrabold text-gold">{formatDay(ev.date, { day: 'numeric' })}</span>
                <span className="block text-[11px] font-semibold">{formatDay(ev.date, { month: 'short' })}</span>
              </span>
            </span>
            <span className="min-w-0 flex-1">
              <span className="block font-display font-bold">{ev.title}</span>
              <span className="block text-sm text-ink/70">{[range, ev.branch && ev.branch !== 'Both' ? `${ev.branch} campus` : 'Both campuses'].join(', ')}</span>
              <span className={`mt-1 inline-block rounded-full border px-2 py-0.5 text-[11px] font-bold ${kind.chip}`}>{kind.icon} {kind.label}</span>
              {ev.notes && <span className="mt-1 block text-sm text-ink/70">{ev.notes}</span>}
            </span>
            <span className="flex flex-shrink-0 flex-col items-end gap-1">
              <button type="button" onClick={() => onEdit(ev)} className="text-xs font-bold text-brand-600 hover:underline">Edit</button>
              <button type="button" onClick={() => onDelete(ev)} className="text-xs font-bold text-red-500 hover:underline">Delete</button>
            </span>
          </li>
        );
      })}
    </ul>
  );
}
