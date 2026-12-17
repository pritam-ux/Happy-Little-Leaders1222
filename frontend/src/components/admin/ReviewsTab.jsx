import { useState } from 'react';
import { api } from '../../api.js';
import { Empty, Panel, formatDay } from '../AccountUI.jsx';

const STATUS = {
  pending: { label: 'Waiting for approval', chip: 'bg-gold-100 border-gold text-ink' },
  approved: { label: 'On the website', chip: 'bg-emerald-100 border-emerald-300 text-emerald-900' },
  hidden: { label: 'Hidden', chip: 'bg-ink/5 border-ink/20 text-ink/70' },
};
const ORDER = { pending: 0, approved: 1, hidden: 2 };

/** The reviews list lives in the dashboard, so the tab label can show how many are waiting. */
export default function ReviewsTab({ items, setItems, loaded, loadError }) {
  const [msg, setMsg] = useState(loadError ? { ok: false, text: loadError } : null);

  async function setStatus(t, status) {
    try {
      const updated = await api(`/testimonials/${t._id}`, { auth: true, method: 'PATCH', body: { status } });
      setItems((list) => list.map((x) => (x._id === t._id ? updated : x)));
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    }
  }

  async function remove(t) {
    if (!confirm(`Delete the review from ${t.displayName}? They can write a new one from their dashboard.`)) return;
    try {
      await api(`/testimonials/${t._id}`, { auth: true, method: 'DELETE' });
      setItems((list) => list.filter((x) => x._id !== t._id));
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    }
  }

  const sorted = [...items].sort((a, b) => ORDER[a.status] - ORDER[b.status] || new Date(b.updatedAt) - new Date(a.updatedAt));
  const pending = items.filter((t) => t.status === 'pending').length;

  return (
    <Panel title="Parent reviews" icon="💬">
      <p className="mb-4 text-sm text-ink/70">
        Parents write these from their dashboard. Nothing appears on the home page until you approve it, and an edited review comes back here for approval.
        {pending > 0 && <strong className="text-ink"> {pending} waiting for you.</strong>}
      </p>
      {msg && <p role="status" className="mb-3 text-sm text-red-600">{msg.text}</p>}
      {!loaded ? <Empty>Loading reviews…</Empty> : sorted.length === 0 ? (
        <Empty>No reviews yet. Parents can write one from their dashboard.</Empty>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2">
          {sorted.map((t) => {
            const s = STATUS[t.status] || STATUS.pending;
            return (
              <li key={t._id} className={`flex flex-col rounded-2xl border-2 p-4 ${t.status === 'pending' ? 'border-gold bg-gold-50' : 'border-ink/10 bg-white'}`}>
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-display font-bold">{t.displayName}</span>
                  <span className="text-gold" aria-label={`${t.rating} out of 5 stars`}>
                    {'★'.repeat(t.rating)}<span className="text-ink/20">{'★'.repeat(5 - t.rating)}</span>
                  </span>
                  <span className={`ml-auto rounded-full border px-2 py-0.5 text-[11px] font-bold ${s.chip}`}>{s.label}</span>
                </div>
                <blockquote className="mt-2 flex-1 text-sm text-ink/80">“{t.text}”</blockquote>
                <div className="mt-2 text-xs text-ink/60">Written {formatDay(t.updatedAt || t.createdAt)}</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  {t.status !== 'approved' && (
                    <button type="button" onClick={() => setStatus(t, 'approved')} className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-700">
                      Approve
                    </button>
                  )}
                  {t.status !== 'hidden' && (
                    <button type="button" onClick={() => setStatus(t, 'hidden')} className="rounded-full border-2 border-ink/15 px-3 py-1 text-xs font-bold text-ink/70 hover:border-ink/40">
                      {t.status === 'approved' ? 'Take off the website' : 'Hide'}
                    </button>
                  )}
                  <button type="button" onClick={() => remove(t)} className="ml-auto text-xs font-bold text-red-500 hover:underline">Delete</button>
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </Panel>
  );
}
