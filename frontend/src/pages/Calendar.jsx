import { useEffect, useMemo, useState } from 'react';
import { api, apiUrl } from '../api.js';
import { PLAY } from '../lib/palette.js';
import { Blob, Sparkle, GradientStripe } from '../components/Decor.jsx';

// What each kind of date looks like
export const EVENT_KINDS = {
  holiday: { label: 'Holiday', plural: 'Holidays', icon: '🏖️', tone: 'sky' },
  meeting: { label: 'Parent meeting', plural: 'Parent meetings', icon: '🤝', tone: 'grape' },
  celebration: { label: 'Celebration', plural: 'Celebrations', icon: '🎉', tone: 'berry' },
  event: { label: 'School event', plural: 'School events', icon: '📌', tone: 'tangerine' },
};

const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};
const asDate = (key) => new Date(`${key}T00:00:00`);
const compact = (key) => key.replace(/-/g, '');
function dayAfter(key) {
  const d = asDate(key);
  d.setDate(d.getDate() + 1);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function googleLink(e) {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: `${e.title} – Happy Little Leaders`,
    dates: `${compact(e.date)}/${compact(dayAfter(e.endDate || e.date))}`,
    details: e.notes || '',
    location: e.branch && e.branch !== 'Both' ? `${e.branch} campus` : 'Happy Little Leaders',
  });
  return `https://calendar.google.com/calendar/render?${params}`;
}

function spanLabel(e) {
  const opts = { day: 'numeric', month: 'short' };
  const first = asDate(e.date).toLocaleDateString('en-IN', { weekday: 'long', ...opts });
  if (!e.endDate || e.endDate === e.date) return first;
  const days = Math.round((asDate(e.endDate) - asDate(e.date)) / 86400000) + 1;
  return `${asDate(e.date).toLocaleDateString('en-IN', opts)} to ${asDate(e.endDate).toLocaleDateString('en-IN', opts)} · ${days} days`;
}

/** A tear-off calendar page: month on the binding strip, the day large below. */
function DateTile({ date, tone }) {
  const d = asDate(date);
  const t = PLAY[tone];
  return (
    <div className="w-16 shrink-0 overflow-hidden rounded-xl bg-white text-center shadow-soft ring-1 ring-ink/10" aria-hidden="true">
      <div className="py-1 font-display text-xs font-extrabold text-white" style={{ background: t.deep }}>
        {d.toLocaleDateString('en-IN', { month: 'short' })}
      </div>
      <div className="font-display text-3xl font-extrabold leading-none pt-1.5 tabular-nums text-ink">{d.getDate()}</div>
      <div className="pb-1.5 text-[11px] font-bold text-ink/60">{d.toLocaleDateString('en-IN', { weekday: 'short' })}</div>
    </div>
  );
}

export default function Calendar() {
  const [events, setEvents] = useState(null);
  const [error, setError] = useState(null);
  const [kind, setKind] = useState('all');

  useEffect(() => {
    api('/events')
      .then(setEvents)
      .catch((e) => {
        setError(e.message);
        setEvents([]);
      });
  }, []);

  const today = todayKey();
  const upcoming = useMemo(
    () => (events || []).filter((e) => (e.endDate || e.date) >= today && (kind === 'all' || e.kind === kind)),
    [events, kind, today]
  );

  // Grouped by month, in date order
  const months = useMemo(() => {
    const map = new Map();
    for (const e of upcoming) {
      const key = e.date.slice(0, 7);
      if (!map.has(key)) map.set(key, []);
      map.get(key).push(e);
    }
    return [...map.entries()];
  }, [upcoming]);

  const next = upcoming.find((e) => e.date >= today) || upcoming[0];
  const happening = (events || []).filter((e) => e.date <= today && (e.endDate || e.date) >= today);
  const subscribeUrl = new URL(apiUrl('/events/calendar.ics'), window.location.href).href;

  return (
    <>
      <GradientStripe />
      <section className="relative overflow-hidden bg-section-warm">
        <Blob tone="gold" size="w-80 h-80" className="-top-24 -right-16" />
        <div className="section py-10 sm:py-14 relative grid lg:grid-cols-[1.3fr_1fr] gap-8 items-end">
          <div>
            <span className="chip inline-flex items-center gap-2"><Sparkle size={12} /> For families</span>
            <h1 className="heading text-3xl xs:text-4xl sm:text-5xl lg:text-6xl mt-4 leading-[1.05]">School calendar</h1>
            <p className="mt-4 text-ink/70 max-w-2xl text-lg">
              Holidays, parent meetings and celebrations at both campuses. Add any date to your phone's calendar in one tap.
            </p>
          </div>
          <div className="rounded-3xl bg-white p-5 shadow-soft ring-1 ring-ink/5">
            {happening.length > 0 ? (
              <>
                <p className="text-sm font-bold text-ink/60">Today</p>
                {happening.map((e) => (
                  <p key={e._id} className="font-display text-xl font-extrabold text-ink mt-1">
                    {EVENT_KINDS[e.kind]?.icon} {e.title}
                  </p>
                ))}
              </>
            ) : next ? (
              <>
                <p className="text-sm font-bold text-ink/60">Next up</p>
                <p className="font-display text-xl font-extrabold text-ink mt-1">{EVENT_KINDS[next.kind]?.icon} {next.title}</p>
                <p className="text-ink/70 text-sm mt-1">{spanLabel(next)}</p>
              </>
            ) : (
              <p className="text-ink/70">{events === null ? 'Loading the calendar…' : 'Nothing on the calendar yet.'}</p>
            )}
            <a
              href={subscribeUrl}
              className="mt-4 inline-flex items-center gap-2 rounded-full bg-ink px-4 py-2 text-sm font-bold text-white"
            >
              <span aria-hidden="true">📲</span> Add every date to my calendar
            </a>
          </div>
        </div>
      </section>

      <section className="section pt-8 pb-16" data-no-reveal>
        <div className="mb-6 flex flex-wrap gap-2" role="group" aria-label="Show">
          {[['all', 'Everything', '🗓️', 'tangerine'], ...Object.entries(EVENT_KINDS).map(([k, v]) => [k, v.plural, v.icon, v.tone])].map(
            ([k, label, icon, tone]) => {
              const on = kind === k;
              const t = PLAY[tone];
              return (
                <button
                  key={k}
                  type="button"
                  aria-pressed={on}
                  onClick={() => setKind(k)}
                  className="rounded-full border-2 px-4 py-2 font-display text-sm font-bold transition-colors"
                  style={{ borderColor: on ? t.deep : 'rgba(15,45,74,0.12)', background: on ? t.deep : '#fff', color: on ? '#fff' : '#0F2D4A' }}
                >
                  <span aria-hidden="true">{icon}</span> {label}
                </button>
              );
            }
          )}
        </div>

        {error && (
          <p className="premium-card text-ink/80">
            The calendar couldn't be loaded right now. Please try again in a few minutes, or call the school.
          </p>
        )}

        {!error && events !== null && months.length === 0 && (
          <div className="premium-card text-center py-10">
            <div className="text-4xl" aria-hidden="true">🗓️</div>
            <p className="font-display text-xl font-extrabold text-ink mt-2">
              {kind === 'all' ? 'No dates coming up yet' : `No ${EVENT_KINDS[kind].plural.toLowerCase()} coming up`}
            </p>
            <p className="text-ink/70 mt-1">The school office adds holidays and events here as they are planned.</p>
          </div>
        )}

        <div className="space-y-10">
          {months.map(([month, list]) => (
            <div key={month}>
              <h2 className="heading text-2xl sm:text-3xl mb-4">
                {asDate(`${month}-01`).toLocaleDateString('en-IN', { month: 'long', year: 'numeric' })}
              </h2>
              <ul className="grid gap-3 md:grid-cols-2">
                {list.map((e) => {
                  const k = EVENT_KINDS[e.kind] || EVENT_KINDS.event;
                  const t = PLAY[k.tone];
                  return (
                    <li key={e._id} className="flex gap-4 rounded-2xl bg-white p-4 shadow-soft ring-1 ring-ink/5">
                      <DateTile date={e.date} tone={k.tone} />
                      <div className="min-w-0 flex-1">
                        <span className="inline-block rounded-full px-2 py-0.5 text-xs font-bold" style={{ background: t.bg, color: t.deep }}>
                          {k.icon} {k.label}
                        </span>
                        <h3 className="font-display text-lg font-extrabold text-ink leading-snug mt-1">{e.title}</h3>
                        <p className="text-sm text-ink/70">
                          {spanLabel(e)}
                          {e.branch && e.branch !== 'Both' ? ` · ${e.branch} campus only` : ''}
                        </p>
                        {e.notes && <p className="text-sm text-ink/80 mt-1.5">{e.notes}</p>}
                        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm font-bold">
                          <a href={googleLink(e)} target="_blank" rel="noreferrer" className="text-brand-600 hover:underline">
                            Add to Google Calendar
                          </a>
                          <a href={apiUrl(`/events/${e._id}/event.ics`)} className="text-brand-600 hover:underline">
                            Add to iPhone or Outlook
                          </a>
                        </div>
                      </div>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
