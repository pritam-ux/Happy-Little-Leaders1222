// The school's Google reviews, read through the Google Places API (New).
// Google returns up to 5 reviews per listing. Results are kept in memory for
// six hours, so visitors never wait on Google and the key's quota stays tiny.
// When Google can't be reached, the last good copy is served.
const config = require('../config');

const API = 'https://places.googleapis.com/v1';
const TTL_MS = 6 * 60 * 60 * 1000;
const NAME_MATCH = /happy\s*little\s*leaders/i;

let cache = { at: 0, data: null };
let resolvedIds = null;

async function call(url, { method = 'GET', body, fieldMask }) {
  const res = await fetch(url, {
    method,
    headers: {
      'Content-Type': 'application/json',
      'X-Goog-Api-Key': config.google.apiKey,
      'X-Goog-FieldMask': fieldMask,
    },
    body: body ? JSON.stringify(body) : undefined,
    signal: AbortSignal.timeout(8000),
  });
  if (!res.ok) {
    const detail = await res.text().catch(() => '');
    throw new Error(`Google Places ${res.status}: ${detail.slice(0, 200)}`);
  }
  return res.json();
}

/** The campuses' place ids: configured, or found by name (only listings actually named Happy Little Leaders). */
async function placeIds() {
  if (config.google.placeIds.length) return config.google.placeIds;
  if (resolvedIds) return resolvedIds;
  const found = [];
  for (const textQuery of config.google.searches) {
    const data = await call(`${API}/places:searchText`, {
      method: 'POST',
      body: { textQuery, languageCode: 'en', regionCode: 'IN' },
      fieldMask: 'places.id,places.displayName,places.formattedAddress',
    });
    const match = (data.places || []).find((p) => NAME_MATCH.test(p.displayName?.text || ''));
    if (match && !found.includes(match.id)) {
      found.push(match.id);
      console.log(`Google listing found: ${match.displayName.text}, ${match.formattedAddress} (GOOGLE_PLACE_IDS=${match.id})`);
    }
  }
  if (!found.length) throw new Error('No Google listing named Happy Little Leaders was found');
  resolvedIds = found;
  return found;
}

function shapeReview(r, place) {
  return {
    id: r.name,
    rating: r.rating,
    text: r.text?.text || r.originalText?.text || '',
    when: r.relativePublishTimeDescription,
    publishedAt: r.publishTime,
    author: r.authorAttribution?.displayName || 'A Google user',
    authorUrl: r.authorAttribution?.uri,
    // Link to the review itself on Google Maps when given, otherwise the listing
    url: r.googleMapsUri || place.googleMapsUri,
    place: place.displayName?.text,
  };
}

async function load() {
  const ids = await placeIds();
  const places = await Promise.all(
    ids.map((id) =>
      call(`${API}/places/${encodeURIComponent(id)}?languageCode=en`, {
        fieldMask: 'id,displayName,rating,userRatingCount,googleMapsUri,reviews',
      })
    )
  );
  const count = places.reduce((n, p) => n + (p.userRatingCount || 0), 0);
  // Overall rating, weighted by each listing's number of ratings
  const rating = count ? places.reduce((s, p) => s + (p.rating || 0) * (p.userRatingCount || 0), 0) / count : null;
  const reviews = places
    .flatMap((p) => (p.reviews || []).map((r) => shapeReview(r, p)))
    .filter((r) => r.text)
    .sort((a, b) => new Date(b.publishedAt || 0) - new Date(a.publishedAt || 0));
  return {
    available: true,
    rating: rating && Math.round(rating * 10) / 10,
    count,
    places: places.map((p) => ({ name: p.displayName?.text, rating: p.rating, count: p.userRatingCount, url: p.googleMapsUri })),
    reviews,
  };
}

async function googleReviews(now = Date.now()) {
  if (!config.google.apiKey) return { available: false, reason: 'not-configured', reviews: [] };
  if (cache.data && now - cache.at < TTL_MS) return cache.data;
  try {
    cache = { at: now, data: await load() };
  } catch (err) {
    console.error('Google reviews not refreshed:', err.message);
    if (!cache.data) return { available: false, reason: 'unreachable', reviews: [] };
    cache.at = now - TTL_MS + 15 * 60 * 1000; // stale copy: try again in 15 minutes
  }
  return cache.data;
}

function resetGoogleCache() {
  cache = { at: 0, data: null };
  resolvedIds = null;
}

module.exports = { googleReviews, resetGoogleCache };
