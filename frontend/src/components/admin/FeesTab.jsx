import { useEffect, useMemo, useState } from 'react';
import { api } from '../../api.js';
import { Empty, Panel, formatDay } from '../AccountUI.jsx';

export const rupees = (n) => `₹${Number(n || 0).toLocaleString('en-IN')}`;
const todayIso = () => new Date().toISOString().slice(0, 10);

const FILTERS = [
  { id: 'all', label: 'All' },
  { id: 'unpaid', label: 'Unpaid' },
  { id: 'overdue', label: 'Overdue' },
  { id: 'paid', label: 'Paid' },
];

const BLANK = { parentId: '', title: '', amount: '', dueDate: '', note: '' };

export default function FeesTab({ users = [] }) {
  const [fees, setFees] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [filter, setFilter] = useState('all');
  const [form, setForm] = useState(BLANK);
  const [msg, setMsg] = useState(null);
  const [busy, setBusy] = useState(false);

  const families = useMemo(
    () => users.filter((u) => u.role === 'parent').sort((a, b) => (a.childName || a.name).localeCompare(b.childName || b.name)),
    [users]
  );

  useEffect(() => {
    api('/fees', { auth: true })
      .then(setFees)
      .catch((e) => setMsg({ ok: false, text: e.message }))
      .finally(() => setLoaded(true));
  }, []);

  const today = todayIso();
  const isOverdue = (f) => !f.paidOn && f.dueDate < today;
  const totals = useMemo(() => {
    const sum = (list) => list.reduce((s, f) => s + (f.amount || 0), 0);
    const unpaid = fees.filter((f) => !f.paidOn);
    return {
      outstanding: sum(unpaid),
      overdue: sum(unpaid.filter(isOverdue)),
      overdueCount: unpaid.filter(isOverdue).length,
      received: sum(fees.filter((f) => f.paidOn)),
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fees, today]);

  const shown = fees
    .filter((f) => filter === 'all'
      || (filter === 'unpaid' && !f.paidOn)
      || (filter === 'overdue' && isOverdue(f))
      || (filter === 'paid' && f.paidOn))
    .sort((a, b) => (a.paidOn ? 1 : 0) - (b.paidOn ? 1 : 0) || a.dueDate.localeCompare(b.dueDate));

  const familyOf = (id) => families.find((p) => String(p.id) === String(id));

  async function add(e) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    try {
      const created = await api('/fees', { auth: true, method: 'POST', body: { ...form, amount: Number(form.amount) } });
      const p = familyOf(form.parentId);
      setFees((list) => [{ ...created, family: p ? { name: p.name, childName: p.childName, classroom: p.classroom } : undefined }, ...list]);
      setForm({ ...BLANK, title: form.title, amount: form.amount, dueDate: form.dueDate });
      setMsg({ ok: true, text: `Fee added${p ? ` for ${p.childName || p.name}` : ''}. Choose another family to add the same fee again.` });
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function patch(fee, body) {
    try {
      const updated = await api(`/fees/${fee._id}`, { auth: true, method: 'PATCH', body });
      setFees((list) => list.map((f) => (f._id === fee._id ? { ...updated, family: f.family } : f)));
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    }
  }

  async function remove(fee) {
    if (!confirm(`Delete "${fee.title}" (${rupees(fee.amount)}) for ${fee.family?.childName || fee.family?.name || 'this family'}?`)) return;
    try {
      await api(`/fees/${fee._id}`, { auth: true, method: 'DELETE' });
      setFees((list) => list.filter((f) => f._id !== fee._id));
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    }
  }

  const set = (k) => (e) => setForm({ ...form, [k]: e.target.value });

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <Total label="Still to come in" value={rupees(totals.outstanding)} hint={`${fees.filter((f) => !f.paidOn).length} unpaid`} />
        <Total label="Overdue" value={rupees(totals.overdue)} hint={`${totals.overdueCount} past the due date`} warn={totals.overdueCount > 0} />
        <Total label="Received" value={rupees(totals.received)} hint={`${fees.filter((f) => f.paidOn).length} paid`} />
      </div>

      <div className="grid gap-6 lg:grid-cols-5">
        <form onSubmit={add} className="premium-card space-y-3 lg:col-span-2 self-start">
          <h3 className="heading flex items-center gap-2 text-lg"><span>➕</span> Add a fee</h3>
          {families.length === 0 ? (
            <p className="text-sm text-ink/70">There are no parent accounts yet. Add families in the Users tab first.</p>
          ) : (
            <>
              <div>
                <label className="label" htmlFor="fee-family">Family</label>
                <select id="fee-family" className="input" required value={form.parentId} onChange={set('parentId')}>
                  <option value="">Choose a family…</option>
                  {families.map((p) => (
                    <option key={p.id} value={p.id}>
                      {p.childName ? `${p.childName} (${p.name})` : p.name}{p.classroom ? `, ${p.classroom}` : ''}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="label" htmlFor="fee-title">What it's for</label>
                <input id="fee-title" className="input" required maxLength={80} placeholder="e.g. Term 2 tuition" value={form.title} onChange={set('title')} />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="label" htmlFor="fee-amount">Amount (₹)</label>
                  <input id="fee-amount" className="input" required type="number" inputMode="numeric" min="0" step="1" placeholder="18000" value={form.amount} onChange={set('amount')} />
                </div>
                <div>
                  <label className="label" htmlFor="fee-due">Due date</label>
                  <input id="fee-due" className="input" required type="date" value={form.dueDate} onChange={set('dueDate')} />
                </div>
              </div>
              <div>
                <label className="label" htmlFor="fee-note">Note (optional)</label>
                <input id="fee-note" className="input" maxLength={200} placeholder="e.g. Includes the uniform" value={form.note} onChange={set('note')} />
              </div>
              <button className="btn-cool w-full" disabled={busy}>{busy ? 'Adding…' : 'Add fee'}</button>
            </>
          )}
          {msg && <p role="status" className={`text-sm ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>{msg.text}</p>}
        </form>

        <div className="lg:col-span-3">
          <Panel
            title="Fees"
            icon="💰"
            action={
              <div className="flex flex-wrap gap-1" role="group" aria-label="Show fees">
                {FILTERS.map((f) => (
                  <button
                    key={f.id}
                    type="button"
                    aria-pressed={filter === f.id}
                    onClick={() => setFilter(f.id)}
                    className={`rounded-full border-2 px-3 py-1 text-xs font-bold ${filter === f.id ? 'border-ink bg-gold text-ink' : 'border-ink/15 bg-white text-ink/70 hover:border-gold'}`}
                  >
                    {f.label}
                  </button>
                ))}
              </div>
            }
          >
            {!loaded ? <Empty>Loading fees…</Empty> : shown.length === 0 ? (
              <Empty>{fees.length === 0 ? 'No fees recorded yet. Add one with the form.' : 'Nothing here for this filter.'}</Empty>
            ) : (
              <ul className="divide-y-2 divide-ink/5">
                {shown.map((f) => {
                  const overdue = isOverdue(f);
                  return (
                    <li key={f._id} className="flex flex-wrap items-center gap-3 py-3">
                      <span className="min-w-0 flex-1">
                        <span className="block font-display font-bold">
                          {f.family?.childName || f.family?.name || 'Family'}
                          {f.family?.classroom && <span className="ml-1 text-xs font-semibold text-ink/60">{f.family.classroom}</span>}
                        </span>
                        <span className="block text-sm text-ink/70">
                          {f.title}{f.note ? `, ${f.note}` : ''}
                        </span>
                        <span className={`block text-xs font-semibold ${f.paidOn ? 'text-emerald-700' : overdue ? 'text-red-600' : 'text-ink/60'}`}>
                          {f.paidOn ? `Paid on ${formatDay(f.paidOn)}` : `${overdue ? 'Overdue since' : 'Due'} ${formatDay(f.dueDate)}`}
                        </span>
                      </span>
                      <span className="font-display text-lg font-extrabold">{rupees(f.amount)}</span>
                      <span className="flex flex-col items-end gap-1">
                        {f.paidOn ? (
                          <button type="button" onClick={() => patch(f, { paidOn: null })} className="text-xs font-bold text-ink/60 hover:underline">Mark unpaid</button>
                        ) : (
                          <button type="button" onClick={() => patch(f, { paidOn: todayIso() })} className="rounded-full bg-emerald-600 px-3 py-1 text-xs font-bold text-white hover:bg-emerald-700">Mark paid</button>
                        )}
                        <button type="button" onClick={() => remove(f)} className="text-xs font-bold text-red-500 hover:underline">Delete</button>
                      </span>
                    </li>
                  );
                })}
              </ul>
            )}
          </Panel>
        </div>
      </div>
    </div>
  );
}

function Total({ label, value, hint, warn = false }) {
  return (
    <div className={`rounded-2xl border-2 bg-white p-4 ${warn ? 'border-red-300' : 'border-ink/10'}`}>
      <div className="text-xs font-semibold text-ink/70">{label}</div>
      <div className={`font-display text-2xl font-extrabold ${warn ? 'text-red-600' : 'text-ink'}`}>{value}</div>
      <div className="text-xs text-ink/60">{hint}</div>
    </div>
  );
}
