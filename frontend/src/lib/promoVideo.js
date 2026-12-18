// The admissions promo comes in a vertical and a landscape cut, three sizes each.
// pickSource chooses the smallest file that is still sharp for the player's width
// (CSS px × device pixel ratio, with 10% slack so a 390px phone at 3x gets 1080, not 1440).
export const SOURCES = [
  { width: 720, src: '/videos/hll-promo-720.mp4' },
  { width: 1080, src: '/videos/hll-promo-1080.mp4' },
  { width: 1440, src: '/videos/hll-promo-1440.mp4' },
];
export const SOURCES_WIDE = [
  { width: 1280, src: '/videos/hll-promo-wide-720.mp4' },
  { width: 1920, src: '/videos/hll-promo-wide-1080.mp4' },
  { width: 2560, src: '/videos/hll-promo-wide-1440.mp4' },
];
export const POSTER = '/videos/hll-promo-poster.jpg';
export const POSTER_WIDE = '/videos/hll-promo-wide-poster.jpg';
// Phones never need more than the 1080 file: sharp enough, and lighter on mobile data
export const PHONE_MAX_WIDTH = 1080;

export function pickSource(cssWidth, sources = SOURCES, maxWidth = Infinity) {
  const list = sources.filter((s) => s.width <= maxWidth);
  const needed = cssWidth * (window.devicePixelRatio || 1) * 0.9;
  return (list.find((s) => s.width >= needed) || list[list.length - 1]).src;
}
