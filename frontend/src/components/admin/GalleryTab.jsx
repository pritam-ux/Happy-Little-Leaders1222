import { useEffect, useMemo, useRef, useState } from 'react';
import { api, apiUrl, uploadFile } from '../../api.js';
import { resizeImage } from '../../lib/resizeImage.js';
import { Empty, Panel } from '../AccountUI.jsx';

const BUILT_IN_ALBUMS = ['Rainy Day', 'Flag Day', 'Our Teachers'];
const NEW_ALBUM = '__new__';

export default function GalleryTab() {
  const [photos, setPhotos] = useState([]);
  const [loaded, setLoaded] = useState(false);
  const [album, setAlbum] = useState(BUILT_IN_ALBUMS[0]);
  const [newAlbum, setNewAlbum] = useState('');
  const [caption, setCaption] = useState('');
  const [queue, setQueue] = useState([]); // [{ name, state: 'waiting'|'working'|'done'|'failed', error }]
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState(null);
  const fileRef = useRef(null);

  useEffect(() => {
    api('/photos')
      .then(setPhotos)
      .catch((e) => setMsg({ ok: false, text: e.message }))
      .finally(() => setLoaded(true));
  }, []);

  const albums = useMemo(
    () => [...new Set([...BUILT_IN_ALBUMS, ...photos.map((p) => p.category).filter(Boolean)])],
    [photos]
  );
  const chosenAlbum = album === NEW_ALBUM ? newAlbum.trim() : album;

  async function upload(e) {
    e.preventDefault();
    setMsg(null);
    const files = [...(fileRef.current?.files || [])];
    if (!files.length) return setMsg({ ok: false, text: 'Choose one or more photos first.' });
    if (!chosenAlbum) return setMsg({ ok: false, text: 'Type a name for the new album.' });

    setBusy(true);
    const status = files.map((f) => ({ name: f.name, state: 'waiting' }));
    setQueue(status);
    const mark = (i, patch) => {
      status[i] = { ...status[i], ...patch };
      setQueue([...status]);
    };

    let ok = 0;
    for (let i = 0; i < files.length; i += 1) {
      mark(i, { state: 'working' });
      try {
        const { blob, width, height } = await resizeImage(files[i]);
        const saved = await uploadFile('/photos', blob, {
          kind: 'gallery',
          category: chosenAlbum,
          label: caption.trim() || undefined,
          width,
          height,
        });
        setPhotos((list) => [saved, ...list]);
        mark(i, { state: 'done' });
        ok += 1;
      } catch (err) {
        mark(i, { state: 'failed', error: err.message });
      }
    }
    setBusy(false);
    if (ok === files.length) {
      setMsg({ ok: true, text: `${ok === 1 ? 'Photo' : `${ok} photos`} added to ${chosenAlbum}. ${ok === 1 ? 'It is' : 'They are'} on the Gallery page now.` });
      if (fileRef.current) fileRef.current.value = '';
      setCaption('');
      if (album === NEW_ALBUM) { setAlbum(chosenAlbum); setNewAlbum(''); }
    } else {
      setMsg({ ok: false, text: `${ok} of ${files.length} uploaded. See the list for what went wrong.` });
    }
  }

  async function save(photo, patch) {
    try {
      const updated = await api(`/photos/${photo.id}`, { auth: true, method: 'PATCH', body: patch });
      setPhotos((list) => list.map((p) => (p.id === photo.id ? updated : p)));
      return true;
    } catch (err) {
      setMsg({ ok: false, text: err.message });
      return false;
    }
  }

  async function remove(photo) {
    if (!confirm(`Delete this photo${photo.label ? ` ("${photo.label}")` : ''} from the gallery? This cannot be undone.`)) return;
    try {
      await api(`/photos/${photo.id}`, { auth: true, method: 'DELETE' });
      setPhotos((list) => list.filter((p) => p.id !== photo.id));
    } catch (err) {
      setMsg({ ok: false, text: err.message });
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-5">
      <form onSubmit={upload} className="premium-card space-y-3 self-start lg:col-span-2">
        <h3 className="heading flex items-center gap-2 text-lg"><span>📷</span> Add photos to the gallery</h3>
        <p className="text-sm text-ink/70">Photos are shrunk to screen size before upload, so phone photos are fine.</p>
        <div>
          <label className="label" htmlFor="gal-files">Photos</label>
          <input id="gal-files" ref={fileRef} type="file" accept="image/jpeg,image/png,image/webp,image/heic,image/heif" multiple className="input" disabled={busy} />
        </div>
        <div>
          <label className="label" htmlFor="gal-album">Album</label>
          <select id="gal-album" className="input" value={album} onChange={(e) => setAlbum(e.target.value)} disabled={busy}>
            {albums.map((a) => <option key={a} value={a}>{a}</option>)}
            <option value={NEW_ALBUM}>New album…</option>
          </select>
        </div>
        {album === NEW_ALBUM && (
          <div>
            <label className="label" htmlFor="gal-new">New album name</label>
            <input id="gal-new" className="input" maxLength={40} placeholder="e.g. Sports Day 2026" value={newAlbum} onChange={(e) => setNewAlbum(e.target.value)} disabled={busy} />
          </div>
        )}
        <div>
          <label className="label" htmlFor="gal-caption">Caption (optional, used for every photo in this upload)</label>
          <input id="gal-caption" className="input" maxLength={120} placeholder="e.g. Ready for the race" value={caption} onChange={(e) => setCaption(e.target.value)} disabled={busy} />
        </div>
        <button className="btn-cool w-full" disabled={busy}>{busy ? 'Uploading…' : 'Upload'}</button>
        {queue.length > 0 && (
          <ul className="space-y-1 text-sm" aria-live="polite">
            {queue.map((q, i) => (
              <li key={`${q.name}-${i}`} className="flex items-start gap-2">
                <span aria-hidden="true">{{ waiting: '⏳', working: '⬆️', done: '✅', failed: '⚠️' }[q.state]}</span>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-semibold">{q.name}</span>
                  {q.state === 'working' && <span className="block text-xs text-ink/60">Uploading…</span>}
                  {q.state === 'failed' && <span className="block text-xs text-red-600">{q.error}</span>}
                </span>
              </li>
            ))}
          </ul>
        )}
        {msg && <p role="status" className={`text-sm ${msg.ok ? 'text-emerald-700' : 'text-red-600'}`}>{msg.text}</p>}
      </form>

      <div className="lg:col-span-3">
        <Panel title="Uploaded photos" icon="🖼️">
          <p className="mb-3 text-sm text-ink/70">The site's original photos stay on the Gallery page; these are the ones added from here.</p>
          {!loaded ? <Empty>Loading photos…</Empty> : photos.length === 0 ? (
            <Empty>No photos uploaded yet. Add some with the form.</Empty>
          ) : (
            <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
              {photos.map((p) => <PhotoCard key={p.id} photo={p} albums={albums} onSave={save} onDelete={remove} />)}
            </ul>
          )}
        </Panel>
      </div>
    </div>
  );
}

function PhotoCard({ photo, albums, onSave, onDelete }) {
  const [editing, setEditing] = useState(false);
  const [label, setLabel] = useState(photo.label || '');
  const [category, setCategory] = useState(photo.category || albums[0]);

  async function submit(e) {
    e.preventDefault();
    if (await onSave(photo, { label: label.trim(), category: category.trim() })) setEditing(false);
  }

  return (
    <li className="overflow-hidden rounded-2xl border-2 border-ink/10 bg-white">
      <div className="aspect-[4/3] bg-gold-100">
        <img src={apiUrl(photo.src)} alt={photo.label || `Photo in ${photo.category}`} loading="lazy" className="h-full w-full object-cover" />
      </div>
      {editing ? (
        <form onSubmit={submit} className="space-y-2 p-2">
          <input className="input !py-1.5 text-sm" maxLength={120} placeholder="Caption" value={label} onChange={(e) => setLabel(e.target.value)} aria-label="Caption" />
          <input className="input !py-1.5 text-sm" maxLength={40} list={`albums-${photo.id}`} value={category} onChange={(e) => setCategory(e.target.value)} aria-label="Album" required />
          <datalist id={`albums-${photo.id}`}>{albums.map((a) => <option key={a} value={a} />)}</datalist>
          <div className="flex gap-2">
            <button className="btn-cool flex-1 !py-1.5 text-xs">Save</button>
            <button type="button" className="btn-ghost !px-2 !py-1.5 text-xs" onClick={() => setEditing(false)}>Cancel</button>
          </div>
        </form>
      ) : (
        <div className="p-2">
          <div className="truncate text-sm font-bold">{photo.label || 'No caption'}</div>
          <div className="truncate text-xs text-ink/60">{photo.category}</div>
          <div className="mt-1 flex gap-3">
            <button type="button" onClick={() => setEditing(true)} className="text-xs font-bold text-brand-600 hover:underline">Edit</button>
            <button type="button" onClick={() => onDelete(photo)} className="text-xs font-bold text-red-500 hover:underline">Delete</button>
          </div>
        </div>
      )}
    </li>
  );
}
