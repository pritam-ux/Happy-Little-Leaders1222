// Playful accents for the About and Admissions pages. Tangerine stays the lead
// colour; these sit beside it like a box of crayons.
//   bg:    soft tile background
//   solid: icons, dots, bars (decorative, never small text)
//   deep:  text on `bg`, or a background behind white text (all pass WCAG AA)
export const PLAY = {
  tangerine: { bg: '#FFEBDC', solid: '#FF6A00', deep: '#B34200' },
  sun: { bg: '#FFF4CF', solid: '#FFB800', deep: '#855C00' },
  sky: { bg: '#E6F3FF', solid: '#2F8FE6', deep: '#155A9C' },
  mint: { bg: '#E3F6EC', solid: '#22A06B', deep: '#11704A' },
  berry: { bg: '#FFE6EE', solid: '#E5487F', deep: '#A82257' },
  grape: { bg: '#EFE8FF', solid: '#7B5CE6', deep: '#5235B8' },
};

export function scrollToId(id) {
  const el = document.getElementById(id);
  if (!el) return;
  const reduce = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
  el.scrollIntoView({ behavior: reduce ? 'auto' : 'smooth', block: 'start' });
}
