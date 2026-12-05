// The school's own photos, served from /public/photos.
const P = (n) => `/photos/hll-${String(n).padStart(2, '0')}.jpg`;

export const HERO_SLIDES = [
  { src: P(20), caption: 'Celebrating together' },
  { src: P(1), caption: 'Rainy Day fun in the garden' },
  { src: P(13), caption: 'Little heroes in costume' },
  { src: P(7), caption: 'Flags, smiles and friends' },
  { src: P(23), caption: 'One big happy family' },
];

export const PROGRAM_IMAGES = {
  Playgroup: P(6),
  Nursery: P(3),
  LKG: P(16),
  UKG: P(5),
};

// Stock photos (Pexels / Unsplash, free licences, see public/photos/activities/CREDITS.md)
// for activities the school's own photo set doesn't show. Swap in real ones when available.
const A = (n) => `/photos/activities/${n}.jpg`;

export const ACTIVITY_IMAGES = {
  story: A('stories'),
  art: A('art'),
  music: A('create'),
  outdoor: A('outdoor'),
  rhymes: A('hello'),
  sensory: A('discover'),
  festival: A('celebrate'),
  speaking: P(14),
};

const RAINY = 'Rainy Day';
const FLAG = 'Flag Day';
const TEAM = 'Our Teachers';

export const GALLERY_PHOTOS = [
  { id: 1, src: P(1), category: RAINY, label: 'Rainy Day in the garden' },
  { id: 20, src: P(20), category: FLAG, label: 'Everyone with their flags' },
  { id: 17, src: P(17), category: FLAG, label: 'A badge for the day', tall: true },
  { id: 13, src: P(13), category: FLAG, label: 'Our little officer gets a flag' },
  { id: 2, src: P(2), category: RAINY, label: 'Umbrellas and balloons' },
  { id: 22, src: P(22), category: TEAM, label: 'The team behind the smiles', tall: true },
  { id: 7, src: P(7), category: FLAG, label: 'Waving the tricolour' },
  { id: 4, src: P(4), category: FLAG, label: 'Flags up high' },
  { id: 3, src: P(3), category: RAINY, label: 'Raincoats on' },
  { id: 21, src: P(21), category: FLAG, label: 'Dressed in white and green', tall: true },
  { id: 14, src: P(14), category: FLAG, label: 'Ready for the parade' },
  { id: 10, src: P(10), category: FLAG, label: 'Marching in' },
  { id: 6, src: P(6), category: RAINY, label: 'Friends in the rain garden' },
  { id: 18, src: P(18), category: FLAG, label: 'A treat for everyone', tall: true },
  { id: 5, src: P(5), category: FLAG, label: 'All lined up' },
  { id: 16, src: P(16), category: FLAG, label: 'One flag each' },
  { id: 23, src: P(23), category: FLAG, label: 'A group photo to remember' },
  { id: 24, src: P(24), category: TEAM, label: 'Our teachers under the flag', tall: true },
  { id: 9, src: P(9), category: FLAG, label: 'Cheering together' },
  { id: 15, src: P(15), category: FLAG, label: 'Smiles all round' },
  { id: 11, src: P(11), category: FLAG, label: 'Here comes the line' },
  { id: 19, src: P(19), category: FLAG, label: 'Pinned with pride', tall: true },
  { id: 8, src: P(8), category: FLAG, label: 'Getting everyone ready' },
  { id: 12, src: P(12), category: FLAG, label: 'Under the bunting' },
];

export const GALLERY_CATEGORIES = ['All', RAINY, FLAG, TEAM];

export const SAFETY_IMAGES = {
  cctv: P(10),
  sanitize: P(6),
  caregivers: P(24),
  entry: P(11),
  snacks: P(23),
  emergency: P(12),
};

export const DAYCARE_IMAGES = [P(7), P(15)];

export const FOUNDER_IMAGE = '/founder.jpg';

// The campus tour is a vertical (9:16) YouTube Short; the poster is its own cover frame
export const TOUR_THUMB = '/photos/tour-poster.jpg';
export const TOUR_VIDEO_ID = 'frLRbonmq6Q';

// About page: the hero collage and the "a day at HLL" moments.
export const ABOUT_IMAGES = {
  collage: [P(1), P(22), P(20)],
  day: {
    hello: A('hello'),
    discover: A('discover'),
    stories: A('stories'),
    outdoor: A('outdoor'),
    create: A('create'),
    celebrate: A('celebrate'),
  },
};
