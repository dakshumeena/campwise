// Run against an isolated local MongoDB. External service boundaries are stubbed.
const assert = require('node:assert/strict');
const { randomUUID } = require('node:crypto');
const request = require('supertest');
const mongoose = require('mongoose');
const port = Number(process.env.TEST_MONGO_PORT || 27017);
assert.ok(Number.isInteger(port) && port > 0 && port <= 65535);
process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://127.0.0.1:' + port + '/campwise_test_' + randomUUID();
process.env.SESSION_SECRET = randomUUID();
const app = require('../app');
const Campground = require('../models/campground');
const Review = require('../models/review');
const Booking = require('../models/booking');
const { cloudinary } = require('../cloudinary');
const geometry = { type: 'Point', coordinates: [77, 31] };
require('@maptiler/client').geocoding.forward = async location => ({
  features: location === 'unknown' ? [] : [{ geometry, place_name: location }],
});
let uploads = 0;
const destroyed = [];
cloudinary.uploader.upload_stream = (options, callback) => ({
  end() {
    uploads++;
    if (uploads === 3) return callback(new Error('Simulated failure'));
    callback(null, { public_id: 'Campwise/' + uploads, secure_url: 'https://example.com/image.jpg' });
  },
});
cloudinary.uploader.destroy = async name => destroyed.push(name);
const base = '/api/campgrounds';
const jpg = Buffer.from('ffd8ff00', 'hex');

async function account(username) {
  const agent = request.agent(app);
  const guest = (await agent.get('/api/auth/me')).body.data;
  const { body } = await agent.post('/api/auth/register').set('X-CSRF-Token', guest.csrfToken)
    .send({ username, password: 'example password', email: username + '@example.com' }).expect(201);
  return { id: body.data.user.id, agent,
    write: (method, path) => agent[method](path).set('X-CSRF-Token', body.data.csrfToken) };
}

async function run() {
  await mongoose.connection.asPromise();
  await Promise.all([Campground.init(), Review.init()]);
  const host = await account('host');
  const guest = await account('guest');
  const fields = { title: 'Forest stay', city: 'Manali', state: 'Himachal Pradesh', price: 1500,
    location: 'Solang', maxGuests: 4, category: 'Glamping', description: 'Near the trail' };
  await host.write('post', base).field(fields).attach('image', Buffer.from('invalid'), 'x.jpg').expect(400);
  await host.write('post', base).field({ ...fields, location: 'unknown' }).attach('image', jpg, 'x.jpg').expect(400);
  assert.equal(uploads, 0);
  const created = await host.write('post', base).field(fields).field('amenities', 'WiFi')
    .field('amenities', 'Parking').attach('image', jpg, 'image.jpg').expect(201);
  const id = created.body.data._id;

  const url = base + '/' + id;
  const saved = '/api/wishlist/' + id;
  await request(app).get('/api/wishlist').expect(401);
  await guest.write('put', saved).expect(200);
  await guest.write('put', saved).expect(200);
  assert.equal((await guest.agent.get('/api/wishlist')).body.data.length, 1);
  assert.deepEqual((await guest.agent.get('/api/auth/me')).body.data.user.favorites, [id]);
  assert.equal((await host.agent.get('/api/wishlist')).body.data.length, 0);
  await guest.write('delete', saved).expect(200);
  assert.equal((await guest.agent.get('/api/wishlist')).body.data.length, 0);
  await guest.write('put', saved).expect(200);
  const reviews = url + '/reviews';
  const get = async path => (await request(app).get(path).expect(200)).body.data;
  assert.equal((await get('/api/home')).featured[0]._id, id);
  await guest.write('patch', url).send({ price: 10 }).expect(403);
  await guest.write('delete', url).expect(403);
  await host.write('patch', url).send({ deleteImages: ['Campwise/other'] }).expect(400);
  await host.write('patch', url).attach('image', jpg, 'a.jpg').attach('image', jpg, 'b.jpg').expect(502);
  assert.deepEqual(destroyed, ['Campwise/2']);
  await host.write('patch', url).send({ price: 1800, deleteImages: ['Campwise/1'] }).expect(200);
  assert.deepEqual(destroyed, ['Campwise/2', 'Campwise/1']);
  assert.equal((await get(url)).campground.images.length, 0);
  const legacy = await Campground.collection.insertMany(Array.from({ length: 13 }, (_, i) => ({
    title: 'Legacy ' + i, location: 'Shimla', price: 500 + i, description: 'Camp',
    author: new mongoose.Types.ObjectId(host.id), geometry,
  })));
  const other = base + '/' + legacy.insertedIds[0];
  assert.equal((await get(base + '?amenities[]=Parking&amenities[]=WiFi')).total, 1);
  const home = await get('/api/home');
  assert.equal(home.destinations[0]._id, 'Shimla');
  assert.equal(home.destinations[0].count, 13);
  assert.equal(home.recent.length, 4);
  assert.equal(home.featured.length, 0);
  assert.equal(home.top.length, 0);
  const first = await get(base + '?sort=priceAsc');
  assert.equal(first.total, 14);
  assert.equal(first.campgrounds.length, 12);
  assert.equal(first.campgrounds[0].price, 500);
  assert.equal((await get(base + '?page=2')).campgrounds.length, 2);
  assert.equal((await get(base + '?guests=10')).total, 13);
  assert.equal((await get(base + '?q=Manali&category=Glamping&guests=4&amenities=WiFi&amenities=Parking')).total, 1);
  assert.equal((await get(base + '?lat=31&lng=77&sort=nearest&guests=4')).total, 14);
  assert.equal((await get(base + '?q=Himachal&minPrice=1800&maxPrice=1800')).total, 1);
  assert.equal((await get(base + '?q=.*')).total, 0);
  const payload = { body: 'Loved the trails', rating: 4 };
  await host.write('post', reviews).send(payload).expect(403);
  const eligible = async () => (await guest.agent.get(url).expect(200)).body.data.hasCompletedStay;
  assert.equal(await eligible(), false);
  await guest.write('post', reviews).send(payload).expect(403);
  const past = { campground: id, user: guest.id, checkIn: '2020-02-01', checkOut: '2020-02-02', status: 'CONFIRMED' };
  const booking = await Booking.create({ ...past, campground: legacy.insertedIds[0] });
  for (const changes of [null, { campground: id, user: host.id }, { user: guest.id, status: 'PENDING' },
    { status: 'CANCELLED' }, { status: 'REJECTED' }, { status: 'CONFIRMED', checkOut: '2099-01-01' }]) {
    if (changes) await booking.set(changes).save();
    assert.equal(await eligible(), false);
    await guest.write('post', reviews).send(payload).expect(403);
  }
  await booking.set(past).save();
  assert.equal(await eligible(), true);
  assert.equal((await get(url)).hasCompletedStay, false);
  const attempts = await Promise.all([1, 2].map(() => guest.write('post', reviews).send(payload)));
  assert.deepEqual(attempts.map(r => r.status).sort(), [201, 409]);
  const reviewId = (await get(reviews)).reviews[0]._id;
  const review = reviews + '/' + reviewId;
  assert.equal((await get(review)).author.username, 'guest');
  await host.write('patch', review).send({ rating: 2 }).expect(403);
  await guest.write('delete', other + '/reviews/' + reviewId).expect(404);
  await booking.set({ status: 'CANCELLED' }).save();
  await guest.write('patch', review).send({ rating: 5 }).expect(403);
  await booking.set({ status: 'confirmed' }).save();
  await guest.write('patch', review).send({ rating: 5 }).expect(200);
  assert.equal((await get(base + '?minRating=5')).total, 1);
  const detail = (await get(url)).campground;
  assert.equal(detail.reviews[0].author.email, undefined);
  assert.equal(detail.author.phone, undefined);
  assert.equal(detail.avgRating, 5);
  await guest.write('delete', review).expect(200);
  assert.equal((await get(url)).campground.reviewCount, 0);
  await guest.write('post', reviews).send(payload).expect(201);
  await host.write('delete', url).expect(200);
  await request(app).get(url).expect(404);
  await guest.write('put', saved).expect(404);
  assert.equal((await guest.agent.get('/api/wishlist')).body.data.length, 0);
  assert.equal((await get(base)).total, 13);
  assert.equal(await Booking.countDocuments({ campground: id }), 1);
  assert.equal(await Review.countDocuments({ campground: id }), 1);
  const { execFileSync } = require('node:child_process');
  const path = require('node:path');
  for (const count of [10, 0]) {
    const output = execFileSync(process.execPath, [path.join(__dirname, '../seeds/index.js'), 'host'], { encoding: 'utf8' });
    assert.ok(output.includes('Sample stays added: ' + count));
  }
  assert.equal(await Campground.countDocuments(), 24);

  const migrateReviews = require('../scripts/backfill');
  const db = mongoose.connection.db;
  const [old, shared, linked] = await Review.create([
    { rating: 3 }, { rating: 2 }, { rating: 5, campground: id },
  ]);
  const ids = legacy.insertedIds;
  for (const [i, row] of [old, shared, shared, linked].entries()) {
    await Campground.collection.updateOne({ _id: ids[i] }, { $set: { reviews: [row._id] } });
  }
  const preview = await migrateReviews(db);
  assert.equal(preview.applied, 0);
  assert.equal(preview.links, 1);
  assert.deepEqual(preview.skipped.sort(), [ids[1], ids[2], ids[3]].map(String).sort());
  assert.equal((await Review.findById(old._id)).campground, undefined);
  assert.equal((await Campground.findById(ids[0]).lean()).avgRating, undefined);
  const applied = await migrateReviews(db, true);
  assert.equal(applied.applied, preview.links + preview.ratings);
  assert.ok((await Review.findById(old._id)).campground.equals(ids[0]));
  assert.equal((await Campground.findById(ids[0])).avgRating, 3);
  assert.equal((await Review.findById(shared._id)).campground, undefined);
  assert.ok((await Review.findById(linked._id)).campground.equals(id));
  assert.equal((await migrateReviews(db, true)).applied, 0);
  console.log('Listing, search, upload, legacy, authorization, review and archival checks passed.');
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(async () => {
  if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  await app.locals.sessionStore.close();
});
