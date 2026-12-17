import { useEffect, useRef, useState } from 'react';
import { api, apiUrl, uploadFile } from '../../api.js';
import { resizeImage } from '../../lib/resizeImage.js';
import { DIARY_SECTIONS, DiaryDay, dayName, todayKey } from './Diary.jsx';

const MAX_PHOTOS = 6;
const blankSections = () => Object.fromEntries(DIARY_SECTIONS.map((s) => [s.key, '']));

/**
 * The teacher's daily diary: write a day (sections and photos), and see,
 * edit or delete the last 30 days. `entries` and `reload` come from the page,
 * which also counts the days for its banner.
 */
export default function DiaryEditor({ entries, reload, classroom }) {
  const [date, setDate] = useState(todayKey());
  const [sections, setSections] = useState(blankSections);
  const [photos, setPhotos] = useState([]);
  const [busy, setBusy] = useState(false);
  const [uploading, setUploading] = useState(0);
  const [msg, setMsg] = useState(null);
  const fileRef = useRef(null);
  const formRef = useRef(null);

  const existing = entries.find((e) => e.date === date);

  // Picking a date that already has an entry loads it for editing
  useEffect(() => {
    setSections({ ...blankSections(), ...(existing?.sections || {}) });
    setPhotos(existing?.photos || []);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [date, existing?._id, existing?.updatedAt]);

  async function addPhotos(files) {
    setMsg(null);
    const room = MAX_PHOTOS - photos.length;
    const list = [...files].slice(0, room);
    if (files.length > room) setMsg({ ok: false, text: `Up to ${MAX_PHOTOS} photos a day. The first ${room} were added.` });
    for (const file of list) {
      setUploading((n) => n + 1);
      try {
        const { blob, width, height } = await resizeImage(file);
        const saved = await uploadFile('/photos', blob, { kind: 'diary', width, height });
        setPhotos((p) => [...p, { id: saved.id, src: saved.src }]);
      } catch (err) {
        setMsg({ ok: false, text: err.message || "A photo couldn't be uploaded. Try again." });
      } finally {
        setUploading((n) => n - 1);
      }
    }
  }

  async function save(e) {
    e.preventDefault();
    setMsg(null);
    const filled = Object.fromEntries(Object.entries(sections).map(([k, v]) => [k, v.trim()]).filter(([, v]) => v));
    if (!Object.keys(filled).length && !photos.length) {
      setMsg({ ok: false, text: 'Write at least one section or add a photo.' });
      return;
    }
    setBusy(true);
    try {
      await api('/diary', { method: 'PUT', auth: true, body: { date, sections: filled, photos: photos.map((p) => p.id) } });
      setMsg({ ok: true, text: existing ? 'Diary updated. Families see the changes now.' : 'Diary saved. Families in your class can read it now.' });
      await reload();
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    } finally {
      setBusy(false);
    }
  }

  async function remove(entry) {
    if (!window.confirm(`Delete the diary for ${dayName(entry.date).toLowerCase()}? Its photos are deleted too.`)) return;
    try {
      await api(`/diary/${entry._id}`, { method: 'DELETE', auth: true });
      await reload();
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    }
  }

  function edit(entry) {
    setDate(entry.date);
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <form ref={formRef} onSubmit={save} className="premium-card space-y-4 lg:col-span-2">
        <div>
          <h3 className="heading text-lg">{existing ? 'Edit the diary' : 'Write the diary'}</h3>
          <p className="text-sm text-ink/70">
            Families in your class see this on their dashboard{classroom ? ` (${classroom})` : ''}. Fill in only what happened today.
          </p>
        </div>

        <div>
          <label className="label" htmlFor="diary-date">Day</label>
          <input id="diary-date" type="date" className="input" value={date} max={todayKey()} onChange={(e) => { setMsg(null); setDate(e.target.value || todayKey()); }} required />
        </div>

        {DIARY_SECTIONS.map((s) => (
          <div key={s.key}>
            <label className="label" htmlFor={`diary-${s.key}`}>
              <span aria-hidden="true">{s.emoji}</span> {s.label}
            </label>
            <textarea
              id={`diary-${s.key}`}
              className="input min-h-[2.75rem]"
              rows={s.key === 'note' ? 3 : 1}
              maxLength={600}
              value={sections[s.key]}
              onChange={(e) => setSections({ ...sections, [s.key]: e.target.value })}
            />
          </div>
        ))}

        <div>
          <div className="label">Photos ({photos.length} of {MAX_PHOTOS})</div>
          {photos.length > 0 && (
            <ul className="mb-2 grid grid-cols-3 gap-2">
              {photos.map((p, i) => (
                <li key={p.id} className="relative">
                  <img src={apiUrl(p.src)} alt={`Diary photo ${i + 1}`} className="aspect-square w-full rounded-xl object-cover" />
                  <button
                    type="button"
                    onClick={() => setPhotos((list) => list.filter((x) => x.id !== p.id))}
                    className="absolute right-1 top-1 grid h-7 w-7 place-items-center rounded-full bg-white text-xs font-bold text-ink shadow"
                    aria-label={`Remove photo ${i + 1}`}
                  >
                    ✕
                  </button>
                </li>
              ))}
            </ul>
          )}
          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            multiple
            className="sr-only"
            id="diary-photos"
            onChange={(e) => {
              addPhotos(e.target.files);
              e.target.value = '';
            }}
          />
          <label
            htmlFor="diary-photos"
            className={`btn-ghost w-full cursor-pointer justify-center ${photos.length >= MAX_PHOTOS ? 'pointer-events-none opacity-50' : ''}`}
            aria-disabled={photos.length >= MAX_PHOTOS}
          >
            {uploading ? `Uploading ${uploading} photo${uploading > 1 ? 's' : ''}…` : '📷 Add photos'}
          </label>
        </div>

        <button className="btn-cool w-full" disabled={busy || uploading > 0}>
          {busy ? 'Saving…' : existing ? 'Save changes' : 'Save the diary'}
        </button>
        {msg && <p role="status" className={`text-sm font-semibold ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>{msg.text}</p>}
      </form>

      <div className="premium-card lg:col-span-3">
        <h3 className="heading mb-3 text-lg">The last 30 days</h3>
        {entries.length === 0 ? (
          <p className="text-sm text-ink/70">Nothing written yet. Today's diary is a good place to start.</p>
        ) : (
          <ul className="space-y-4">
            {entries.map((e) => (
              <li key={e._id} className="rounded-2xl border-2 border-ink/10 p-4">
                <div className="mb-3 flex flex-wrap items-center gap-2">
                  <span className="font-display text-lg font-bold">{dayName(e.date)}</span>
                  {e.authorName && <span className="text-xs text-ink/70">by {e.authorName}</span>}
                  <span className="ml-auto flex gap-2">
                    <button type="button" onClick={() => edit(e)} className="rounded-full border-2 border-ink/15 px-3 py-1 text-xs font-bold hover:border-gold">
                      Edit
                    </button>
                    <button type="button" onClick={() => remove(e)} className="rounded-full border-2 border-red-200 px-3 py-1 text-xs font-bold text-red-700 hover:bg-red-50">
                      Delete
                    </button>
                  </span>
                </div>
                <DiaryDay entry={e} compact />
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
