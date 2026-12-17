import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import { apiUrl } from '../../api.js';
import { formatDay } from '../AccountUI.jsx';

// The seven parts of a classroom's day, in the order they are shown
export const DIARY_SECTIONS = [
  { key: 'theme', label: "Today's theme", emoji: '🎨', gradient: 'linear-gradient(135deg, #FF6A00 0%, #FF8F1F 100%)' },
  { key: 'story', label: 'Storytime', emoji: '📖', gradient: 'linear-gradient(135deg, #FFB000 0%, #F25C00 100%)' },
  { key: 'music', label: 'Music and dance', emoji: '🎵', gradient: 'linear-gradient(135deg, #FFC21A 0%, #FF8F1F 100%)' },
  { key: 'art', label: 'Art and craft', emoji: '🖌️', gradient: 'linear-gradient(135deg, #FF8F1F 0%, #FFC21A 100%)' },
  { key: 'outdoor', label: 'Outdoor play', emoji: '🌳', gradient: 'linear-gradient(135deg, #FFD23F 0%, #FFB000 100%)' },
  { key: 'snack', label: 'Snack and meal', emoji: '🍎', gradient: 'linear-gradient(135deg, #FF6A00 0%, #FFC21A 100%)' },
  { key: 'note', label: 'Note to parents', emoji: '📝', gradient: 'linear-gradient(135deg, #F25C00 0%, #FF6A00 100%)' },
];

export const todayKey = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** "Today", "Yesterday" or a short date, for a YYYY-MM-DD day. */
export function dayName(date) {
  const t = todayKey();
  const y = new Date();
  y.setDate(y.getDate() - 1);
  const yk = `${y.getFullYear()}-${String(y.getMonth() + 1).padStart(2, '0')}-${String(y.getDate()).padStart(2, '0')}`;
  if (date === t) return 'Today';
  if (date === yk) return 'Yesterday';
  return formatDay(`${date}T00:00:00`, { weekday: 'long', day: 'numeric', month: 'short' });
}

/** Photos in a small grid; clicking one opens it full size. */
export function PhotoGrid({ photos = [], label = 'Class photo' }) {
  const [open, setOpen] = useState(null);

  useEffect(() => {
    if (open === null) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') setOpen(null);
      if (e.key === 'ArrowRight') setOpen((i) => (i + 1) % photos.length);
      if (e.key === 'ArrowLeft') setOpen((i) => (i - 1 + photos.length) % photos.length);
    };
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener('keydown', onKey);
    };
  }, [open, photos.length]);

  if (!photos.length) return null;
  return (
    <>
      <ul className="grid grid-cols-3 gap-2">
        {photos.map((p, i) => (
          <li key={p.id}>
            <button
              type="button"
              onClick={() => setOpen(i)}
              className="block aspect-square w-full overflow-hidden rounded-xl bg-gold-50 focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
              aria-label={`Open ${label.toLowerCase()} ${i + 1} of ${photos.length}`}
            >
              <img src={apiUrl(p.src)} alt="" loading="lazy" className="h-full w-full object-cover transition-transform duration-300 hover:scale-105" />
            </button>
          </li>
        ))}
      </ul>
      {open !== null &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`${label} ${open + 1} of ${photos.length}`}
            className="fixed inset-0 z-[100] grid place-items-center bg-ink/90 p-4"
            onClick={() => setOpen(null)}
          >
            <img
              src={apiUrl(photos[open].src)}
              alt={`${label} ${open + 1} of ${photos.length}`}
              className="max-h-[85vh] max-w-full rounded-2xl object-contain"
              onClick={(e) => e.stopPropagation()}
            />
            <button
              type="button"
              autoFocus
              onClick={() => setOpen(null)}
              className="absolute right-4 top-4 grid h-11 w-11 place-items-center rounded-full bg-white text-xl font-bold text-ink"
              aria-label="Close photo"
            >
              ✕
            </button>
            {photos.length > 1 && (
              <div className="absolute bottom-6 left-1/2 flex -translate-x-1/2 gap-3" onClick={(e) => e.stopPropagation()}>
                <button type="button" onClick={() => setOpen((open - 1 + photos.length) % photos.length)} className="rounded-full bg-white px-4 py-2 font-bold text-ink">
                  ‹ Previous
                </button>
                <button type="button" onClick={() => setOpen((open + 1) % photos.length)} className="rounded-full bg-white px-4 py-2 font-bold text-ink">
                  Next ›
                </button>
              </div>
            )}
          </div>,
          document.body
        )}
    </>
  );
}

/** One day of the diary: the filled-in sections, then the photos. */
export function DiaryDay({ entry, compact = false }) {
  const filled = DIARY_SECTIONS.filter((s) => entry.sections?.[s.key]);
  return (
    <div className="space-y-3">
      {filled.length > 0 && (
        <ul className={`grid gap-2 ${compact ? '' : 'sm:grid-cols-2'}`}>
          {filled.map((s) => (
            <li key={s.key} className={`rounded-2xl border-2 border-gold/40 bg-gold-50 px-4 py-3 ${s.key === 'note' && !compact ? 'sm:col-span-2' : ''}`}>
              <div className="text-xs font-bold text-ink/70">
                <span aria-hidden="true">{s.emoji}</span> {s.label}
              </div>
              <div className="mt-0.5 font-semibold leading-snug text-ink whitespace-pre-line">{entry.sections[s.key]}</div>
            </li>
          ))}
        </ul>
      )}
      <PhotoGrid photos={entry.photos} label={`Photo from ${dayName(entry.date).toLowerCase()}`} />
    </div>
  );
}
