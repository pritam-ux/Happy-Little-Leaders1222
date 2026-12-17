const { test, before, after, beforeEach, describe } = require('node:test');
const assert = require('node:assert/strict');
const { app, request, startDb, stopDb, resetDb, makeUser, loginAs } = require('./helpers');
const Activity = require('../models/Activity');
const { sent } = require('../lib/mailer');
const { weekKey } = require('../lib/digest');
const { removeOrphanPhotos } = require('../lib/cleanup');
const Photo = require('../models/Photo');

before(startDb);
after(stopDb);
beforeEach(resetDb);

const ORIGIN = 'https://school.example';
// Smallest valid-looking files: the magic bytes are what the server checks
const JPEG = Buffer.concat([Buffer.from([0xff, 0xd8, 0xff, 0xe0]), Buffer.alloc(64, 1)]);
const NOT_IMAGE = Buffer.from('<script>alert(1)</script> pretending to be a photo');
const today = new Date().toISOString().slice(0, 10);

async function cast() {
  const admin = await makeUser({ role: 'admin', name: 'Office' });
  const teacher = await makeUser({ role: 'teacher', name: 'Ms Rao', classroom: 'Playgroup' });
  const family = await makeUser({ role: 'parent', name: 'Ravi', childName: 'Aarav', classroom: 'Playgroup' });
  const otherFamily = await makeUser({ role: 'parent', name: 'Meena', childName: 'Diya', classroom: 'Nursery' });
  return {
    admin, teacher, family, otherFamily,
    a: await loginAs(admin),
    t: await loginAs(teacher),
    f: await loginAs(family),
    o: await loginAs(otherFamily),
  };
}

const upload = (agent, query, body = JPEG) =>
  agent.post(`/api/photos?${new URLSearchParams(query)}`).set('Origin', ORIGIN).set('Content-Type', 'image/jpeg').send(body);

describe('daily diary', () => {
  test('a teacher writes their class diary; only that class reads it', async () => {
    const { t, f, o } = await cast();
    const saved = await t.put('/api/diary').set('Origin', ORIGIN).send({ date: today, sections: { theme: 'Leaves', snack: 'Idli' } });
    assert.equal(saved.status, 201);
    assert.equal(saved.body.classroom, 'Playgroup');

    const mine = await f.get('/api/diary');
    assert.equal(mine.body.length, 1);
    assert.equal(mine.body[0].sections.theme, 'Leaves');
    // Asking for another class changes nothing for a family
    assert.equal((await o.get('/api/diary?classroom=Playgroup')).body.length, 0);
  });

  test('saving the same day again updates it, and the principal sees it', async () => {
    const { t, a } = await cast();
    await t.put('/api/diary').set('Origin', ORIGIN).send({ date: today, sections: { theme: 'Leaves' } });
    const again = await t.put('/api/diary').set('Origin', ORIGIN).send({ date: today, sections: { theme: 'Rain' } });
    assert.equal(again.status, 200);
    assert.equal((await a.get('/api/diary')).body.length, 1);
    assert.equal(await Activity.countDocuments({ action: 'diary' }), 2);
  });

  test('an empty day is refused, and families cannot write', async () => {
    const { t, f } = await cast();
    assert.equal((await t.put('/api/diary').set('Origin', ORIGIN).send({ date: today, sections: {} })).status, 400);
    assert.equal((await f.put('/api/diary').set('Origin', ORIGIN).send({ date: today, sections: { theme: 'x' } })).status, 403);
  });
});

describe('photos', () => {
  test('diary photos are seen by their class only; gallery photos by anyone', async () => {
    const { a, t, f, o } = await cast();
    const diaryPhoto = await upload(t, { kind: 'diary' });
    assert.equal(diaryPhoto.status, 201);
    const src = `/api${diaryPhoto.body.src}`;
    assert.equal((await f.get(src)).status, 200);
    assert.equal((await o.get(src)).status, 403);
    assert.equal((await request(app).get(src)).status, 401);

    const galleryPhoto = await upload(a, { kind: 'gallery', category: 'Sports Day', label: 'Race' });
    assert.equal(galleryPhoto.status, 201);
    const pub = await request(app).get(`/api${galleryPhoto.body.src}`);
    assert.equal(pub.status, 200);
    assert.equal(pub.headers['content-type'], 'image/jpeg');
    const list = await request(app).get('/api/photos');
    assert.deepEqual(list.body.map((p) => p.category), ['Sports Day'], 'diary photos never appear in the public list');
  });

  test('only images are accepted, and only admins add to the gallery', async () => {
    const { a, t } = await cast();
    assert.equal((await upload(a, { kind: 'gallery', category: 'X' }, NOT_IMAGE)).status, 415);
    assert.equal((await upload(t, { kind: 'gallery', category: 'X' })).status, 403);
    assert.equal((await upload(a, { kind: 'gallery' })).status, 400, 'an album is required');
  });

  test('a diary can only attach photos of its own class', async () => {
    const { a, t } = await cast();
    const nursery = await upload(a, { kind: 'diary', classroom: 'Nursery' });
    const res = await t.put('/api/diary').set('Origin', ORIGIN).send({ date: today, photos: [nursery.body.id] });
    assert.equal(res.status, 400);
    const own = await upload(t, { kind: 'diary' });
    assert.equal((await t.put('/api/diary').set('Origin', ORIGIN).send({ date: today, photos: [own.body.id] })).status, 201);
  });
});

describe('photo cleanup', () => {
  test('diary photos never attached to a day are removed after a day; attached ones stay', async () => {
    const { t } = await cast();
    const kept = await upload(t, { kind: 'diary' });
    await upload(t, { kind: 'diary' }); // left behind
    await t.put('/api/diary').set('Origin', ORIGIN).send({ date: today, photos: [kept.body.id] });
    assert.equal(await removeOrphanPhotos(), 0, 'nothing is removed on the first day');
    assert.equal(await removeOrphanPhotos(new Date(Date.now() + 2 * 24 * 60 * 60 * 1000)), 1);
    assert.deepEqual((await Photo.find()).map((p) => String(p._id)), [kept.body.id]);
  });
});

describe('school calendar', () => {
  test('admins add events; anyone can read them and download them as a calendar file', async () => {
    const { a, f } = await cast();
    const made = await a.post('/api/events').set('Origin', ORIGIN)
      .send({ title: 'Sankranti break, no school', date: '2099-01-13', endDate: '2099-01-16', kind: 'holiday' });
    assert.equal(made.status, 201);
    assert.equal((await f.post('/api/events').set('Origin', ORIGIN).send({ title: 'x', date: '2099-01-01' })).status, 403);

    const list = await request(app).get('/api/events');
    assert.equal(list.body[0].title, 'Sankranti break, no school');
    const ics = await request(app).get('/api/events/calendar.ics');
    assert.match(ics.headers['content-type'], /text\/calendar/);
    assert.match(ics.text, /SUMMARY:Sankranti break\\, no school/);
    assert.match(ics.text, /DTEND;VALUE=DATE:20990117/, 'all-day events end the morning after the last day');
  });

  test('an event cannot end before it starts', async () => {
    const { a } = await cast();
    const res = await a.post('/api/events').set('Origin', ORIGIN).send({ title: 'Oops', date: '2099-02-10', endDate: '2099-02-01' });
    assert.equal(res.status, 400);
  });
});

describe('fees', () => {
  test('a family sees only its own fees; the office marks them paid', async () => {
    const { a, f, o, family } = await cast();
    const fee = await a.post('/api/fees').set('Origin', ORIGIN).send({ parentId: String(family._id), title: 'Term 2 tuition', amount: 18000, dueDate: '2099-01-10' });
    assert.equal(fee.status, 201);
    assert.equal((await f.get('/api/fees')).body.length, 1);
    assert.equal((await o.get('/api/fees')).body.length, 0);
    assert.equal((await f.patch(`/api/fees/${fee.body._id}`).set('Origin', ORIGIN).send({ paidOn: today })).status, 403);

    const paid = await a.patch(`/api/fees/${fee.body._id}`).set('Origin', ORIGIN).send({ paidOn: today });
    assert.equal(paid.body.paidOn, today);
    const unpaid = await a.patch(`/api/fees/${fee.body._id}`).set('Origin', ORIGIN).send({ paidOn: null });
    assert.equal(unpaid.body.paidOn, undefined);
  });

  test('teachers cannot see fees', async () => {
    const { t } = await cast();
    assert.equal((await t.get('/api/fees')).status, 403);
  });
});

describe('reviews', () => {
  test('a parent review shows on the site only after approval', async () => {
    const { a, f } = await cast();
    const mine = await f.put('/api/testimonials/mine').set('Origin', ORIGIN)
      .send({ displayName: 'Ravi K.', text: 'Aarav runs in every morning. The teachers know him so well.', rating: 5 });
    assert.equal(mine.body.status, 'pending');
    assert.equal((await request(app).get('/api/testimonials')).body.length, 0);

    await a.patch(`/api/testimonials/${mine.body._id}`).set('Origin', ORIGIN).send({ status: 'approved' });
    const pub = (await request(app).get('/api/testimonials')).body;
    assert.equal(pub.length, 1);
    assert.equal(pub[0].name, 'Ravi K.');
    assert.equal(pub[0].parent, undefined, 'the public list does not identify the account');

    // Editing sends it back for approval
    await f.put('/api/testimonials/mine').set('Origin', ORIGIN).send({ displayName: 'Ravi K.', text: 'Changed my mind about the wording here.', rating: 4 });
    assert.equal((await request(app).get('/api/testimonials')).body.length, 0);
  });
});

describe('weekly summary', () => {
  test('the principal can preview and send it; it counts teacher work', async () => {
    const { a, t } = await cast();
    await t.put('/api/diary').set('Origin', ORIGIN).send({ date: today, sections: { theme: 'Leaves' } });
    const preview = await a.get('/api/activity/digest');
    assert.equal(preview.status, 200);
    assert.equal(preview.body.teachers[0].diary, 1);
    assert.match(preview.body.html, /Ms Rao/);

    sent.length = 0;
    const res = await a.post('/api/activity/digest/send').set('Origin', ORIGIN);
    assert.equal(res.status, 200);
    assert.equal(sent.length, 1);
    assert.equal((await t.get('/api/activity/digest')).status, 403);
  });

  test('the weekly send is due from Monday 8 am India time', () => {
    assert.equal(weekKey(new Date('2026-12-14T02:00:00Z')).isMondayMorning, false); // 7:30 am IST
    assert.equal(weekKey(new Date('2026-12-14T03:00:00Z')).isMondayMorning, true); // 8:30 am IST
    assert.equal(weekKey(new Date('2026-12-14T03:00:00Z')).key, '2026-12-14');
    assert.equal(weekKey(new Date('2026-12-19T10:00:00Z')).key, '2026-12-14');
  });
});

describe('google reviews', () => {
  const config = require('../config');
  const { resetGoogleCache } = require('../lib/googleReviews');
  const realFetch = global.fetch;
  const json = (body) => ({ ok: true, json: async () => body, text: async () => JSON.stringify(body) });

  test('without an API key the site is told they are not set up', async () => {
    resetGoogleCache();
    const res = await request(app).get('/api/testimonials/google');
    assert.equal(res.status, 200);
    assert.equal(res.body.available, false);
  });

  test('finds the school by name, merges both campuses, and serves from cache', async () => {
    resetGoogleCache();
    config.google.apiKey = 'test-key';
    let calls = 0;
    global.fetch = async (url) => {
      calls += 1;
      if (url.endsWith('places:searchText')) {
        return json({ places: [
          { id: 'other', displayName: { text: 'Some Other School' } },
          { id: url.length && calls === 1 ? 'pA' : 'pB', displayName: { text: 'Happy Little Leaders Preschool' }, formattedAddress: 'Hyderabad' },
        ] });
      }
      const id = url.includes('/places/pA') ? 'pA' : 'pB';
      return json({
        id, displayName: { text: `HLL ${id}` }, rating: id === 'pA' ? 5 : 4, userRatingCount: id === 'pA' ? 30 : 10, googleMapsUri: `https://maps.google.com/?cid=${id}`,
        reviews: [{ name: `r-${id}`, rating: 5, text: { text: `Lovely school ${id}` }, relativePublishTimeDescription: 'a month ago',
          publishTime: id === 'pA' ? '2026-10-01T00:00:00Z' : '2026-11-01T00:00:00Z', authorAttribution: { displayName: `Parent ${id}`, uri: 'https://maps.google.com/contrib/1' } }],
      });
    };
    try {
      const first = (await request(app).get('/api/testimonials/google')).body;
      assert.equal(first.available, true);
      assert.equal(first.count, 40);
      assert.equal(first.rating, 4.8, 'weighted by number of ratings');
      assert.deepEqual(first.reviews.map((r) => r.author), ['Parent pB', 'Parent pA'], 'newest first');
      const before = calls;
      await request(app).get('/api/testimonials/google');
      assert.equal(calls, before, 'second visit is served from the cache');
    } finally {
      global.fetch = realFetch;
      config.google.apiKey = '';
      resetGoogleCache();
    }
  });
});
