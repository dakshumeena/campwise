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
const Booking = require('../models/booking');

async function account(username) {
  const agent = request.agent(app);
  const guest = (await agent.get('/api/auth/me')).body.data;
  const { body } = await agent.post('/api/auth/register').set('X-CSRF-Token', guest.csrfToken)
    .send({ username, password: 'example password', email: username + '@example.com' }).expect(201);
  const write = (method, path) => agent[method](path).set('X-CSRF-Token', body.data.csrfToken);
  return { id: body.data.user.id, agent, write,
    act: (id, action) => write('patch', '/api/bookings/' + id + '/' + action) };
}

async function run() {
  await mongoose.connection.asPromise();
  const host = await account('host');
  const guest = await account('guest');
  const other = await account('other');
  const camp = await Campground.create({ title: 'Test stay', author: host.id, price: 1200.25, maxGuests: 3,
    geometry: { type: 'Point', coordinates: [77,31] } });
  const url = '/api/campgrounds/' + camp.id;
  const day = n => new Date(Date.now() + n*86400000).toISOString().slice(0,10);
  const stay = { checkIn: day(5), checkOut: day(8), guests: 2 };
  const book = (person, fields = {}) => person.write('post', url + '/bookings').send({ ...stay, ...fields });
  const quote = await guest.agent.get(url + '/quote').query(stay).expect(200);
  assert.equal(quote.body.data.totalPrice, 3600.75);
  for (const invalid of [{ checkIn: day(-1) }, { guests: 4 }, { guests: 1.5 }, { guests: 0 },
    { totalPrice: 1 }, { checkIn: '2032-02-31' }, { checkOut: day(5) }, { checkOut: day(4) }]) {
    await book(guest, invalid).expect(400);
  }
  await book(host).expect(403);
  await book(guest, { expectedTotal: 1 }).expect(409);
  const attempts = await Promise.all([book(guest), book(guest)]);
  assert.deepEqual(attempts.map(r => r.status).sort(), [201,409]);
  const first = attempts.find(r => r.status === 201).body.data;
  const second = (await book(other, { checkIn: day(7), checkOut: day(10) }).expect(201)).body.data;
  assert.notEqual(first.bookingReference, second.bookingReference);
  await other.agent.get('/api/bookings/' + first._id).expect(404);
  await other.act(first._id, 'approve').expect(403);
  await guest.act(first._id, 'reject').expect(403);
  await host.act(first._id, 'cancel').expect(403);
  const approvals = await Promise.all([first,second].map(b => host.act(b._id, 'approve')));
  assert.deepEqual(approvals.map(r => r.status).sort(), [200,409]);
  const dashboard = await guest.agent.get('/api/dashboard').expect(200);
  assert.equal(dashboard.body.data.bookings, 1);
  assert.equal((await guest.agent.get('/api/dashboard/campgrounds')).body.data.length, 0);
  assert.equal((await host.agent.get('/api/dashboard/campgrounds')).body.data.length, 1);
  assert.equal((await guest.agent.get('/api/bookings/me')).body.data[0]._id, first._id);
  const waiting = (await host.agent.get('/api/host?status=AWAITING_PAYMENT').expect(200)).body.data;
  assert.equal(waiting.stats.confirmed, 0);
  assert.equal(waiting.stats.awaitingPayment, 1);
  await book(other, { checkIn: day(7) }).expect(409);
  const winner = await Booking.findOne({ status: 'AWAITING_PAYMENT' });
  const payer = winner.user.equals(guest.id) ? guest : other;
  const path = '/api/bookings/' + winner.id;
  const signature = (value, secret) => require('node:crypto').createHmac('sha256', secret).update(value).digest('hex');
  process.env.RAZORPAY_KEY_ID = 'rzp_test_mock';
  process.env.RAZORPAY_KEY_SECRET = randomUUID();
  process.env.RAZORPAY_WEBHOOK_SECRET = randomUUID();
  const amount = Math.round(winner.totalPrice * 100);
  let captured = false;
  const orders = new Map();
  const axios = require('axios');
  const originalAdapter = axios.defaults.adapter;
  const refunds = [];
  let providerError;
  axios.defaults.adapter = async ({ baseURL, url, data, method, headers }) => {
    assert.equal(baseURL, 'https://api.razorpay.com');
    if (providerError) throw { response: { status: providerError, data: {} } };
    if (url === '/v1/orders') {
      assert.equal(method, 'post');
      const order = { ...JSON.parse(data), id: 'order_test' + (orders.size + 1) };
      orders.set(order.id, order);
      return { data: order };
    }
    if (url.endsWith('/refund')) {
      const input = JSON.parse(data);
      assert.equal(headers.get('X-Refund-Idempotency'), input.receipt);
      refunds.push(input.receipt);
      const payment_id = url.split('/')[3];
      return { data: { payment_id, id: 'rfnd_' + refunds.length, amount: input.amount, currency: 'INR',
        status: payment_id === 'pay_test' ? 'pending' : 'processed' } };
    }
    const id = url.split('/').pop();
    const order_id = { pay_next: 'order_test3', pay_late: 'order_test2' }[id] || 'order_test1';
    return { data: { id, order_id,
      amount: id === 'pay_wrong' ? 1 : orders.get(order_id).amount, currency: 'INR', captured, status: captured ? 'captured' : 'authorized' } };
  };
  await host.write('post', path + '/order').expect(404);
  const order = () => payer.write('post', path + '/order').send({ amount: 1 });
  providerError = 401;
  await order().expect(401);
  providerError = 503;
  await order().expect(500);
  providerError = null;
  assert.equal((await order().expect(200)).body.data.amount, amount);
  await order().expect(200);
  assert.equal(orders.size, 1);
  const verify = (id, sig) => payer.write('post', path + '/verify').send({
    razorpay_order_id: 'order_test1', razorpay_payment_id: id,
    razorpay_signature: sig || signature('order_test1|' + id, process.env.RAZORPAY_KEY_SECRET),
  });
  await payer.write('post', path + '/verify').send({ razorpay_order_id: 'order_test1' }).expect(400);
  await verify('pay_test', '0'.repeat(64)).expect(400);
  await verify('pay_test').expect(409);
  captured = true;
  await verify('pay_wrong').expect(409);
  assert.equal((await Booking.findById(winner.id)).status, 'AWAITING_PAYMENT');
  await verify('pay_test').expect(200);
  await verify('pay_test').expect(200);
  await order().expect(409);
  await host.agent.get(path + '/invoice').expect(404);
  const pdf = await payer.agent.get(path + '/invoice').expect('Content-Type', /pdf/).expect(200);
  assert.equal(pdf.body.subarray(0, 4).toString(), '%PDF');
  const history = (await payer.agent.get('/api/dashboard/payments').expect(200)).body.data;
  assert.equal(history[0].razorpayPaymentId, 'pay_test');
  assert.equal((await host.agent.get('/api/dashboard/payments').expect(200)).body.data.length, 0);
  const earnings = async person => (await person.agent.get('/api/host/earnings').expect(200)).body.data.totals;
  assert.equal((await earnings(host)).net, winner.totalPrice);
  assert.equal((await earnings(payer)).net, 0);
  const stats = (await host.agent.get('/api/host?status=CONFIRMED').expect(200)).body.data;
  assert.equal(stats.stats.confirmed, 1);
  assert.equal(stats.stats.pending, 1);
  assert.equal(stats.requests.length, 1);
  assert.equal(stats.stats.value, stats.requests[0].totalPrice);
  assert.equal((await other.agent.get('/api/host')).body.data.requests.length, 0);
  await host.agent.get('/api/host?status=invalid').expect(400);
  assert.ok((await Booking.findById(winner.id)).paidAt);
  const loser = await Booking.findOne({ status: 'PENDING' });
  await host.act(loser.id, 'approve').expect(409);
  await host.act(loser.id, 'reject').expect(200);
  await host.act(loser.id, 'approve').expect(409);
  const next = (await book(guest, { checkIn: winner.checkOut.toISOString().slice(0,10), checkOut: day(12) }).expect(201)).body.data;
  await host.act(next._id, 'approve').expect(200);
  await book(other, { checkIn: day(7) }).expect(409);
  providerError = 503;
  await payer.act(winner.id, 'cancel').expect(200);
  assert.equal((await Booking.findById(winner.id)).refundStatus, 'RETRY');
  providerError = null;
  await require('../services/retryPayments')();
  assert.equal(refunds.length, 1);
  assert.equal((await earnings(host)).outstanding, winner.totalPrice);
  const refundEvent = async (event, status) => {
    const raw = JSON.stringify({ event, payload: { refund: { entity: {
      id: 'rfnd_1', payment_id: 'pay_test', currency: 'INR', amount, status,
    } } } });
    await request(app).post('/api/payments/webhook').type('json').send(raw)
      .set('X-Razorpay-Signature', signature(raw, process.env.RAZORPAY_WEBHOOK_SECRET)).expect(200);
  };
  await refundEvent('refund.processed', 'processed');
  await refundEvent('refund.created', 'pending');
  assert.deepEqual(await earnings(host), { gross: winner.totalPrice, net: 0, outstanding: 0, refunded: winner.totalPrice });
  await verify('pay_test').expect(200);
  assert.equal(refunds.length, 1);
  const replacement = (await book(other, { checkIn: day(7) }).expect(201)).body.data;
  await host.act(replacement._id, 'approve').expect(200);
  await other.write('post', '/api/bookings/' + replacement._id + '/order').expect(200);
  await Booking.updateOne({ _id: replacement._id }, { paymentDue: new Date(0) });
  const body = JSON.stringify({ event: 'payment.captured', payload: { payment: { entity: {
    order_id: 'order_test2', id: 'pay_late',
  } } } });
  const webhook = sig => request(app).post('/api/payments/webhook').type('json')
    .set('X-Razorpay-Signature', sig).send(body);
  await webhook('invalid').expect(400);
  await webhook(signature(body, process.env.RAZORPAY_WEBHOOK_SECRET)).expect(200);
  const expired = await Booking.findById(replacement._id);
  assert.equal(expired.status, 'EXPIRED');
  assert.ok(expired.paidAt);
  assert.equal(expired.refundStatus, 'REFUNDED');
  await webhook(signature(body, process.env.RAZORPAY_WEBHOOK_SECRET)).expect(200);
  const another = await guest.write('post', '/api/bookings/' + next._id + '/order').expect(200);
  const paidEvent = body.replace('order_test2', another.body.data.order_id).replace('pay_late', 'pay_next');
  await request(app).post('/api/payments/webhook').type('json')
    .set('X-Razorpay-Signature', signature(paidEvent, process.env.RAZORPAY_WEBHOOK_SECRET)).send(paidEvent).expect(200);
  assert.equal((await Booking.findById(next._id)).status, 'CONFIRMED');
  assert.equal(refunds.length, 2);
  axios.defaults.adapter = originalAdapter;
  const pending = (await book(other).expect(201)).body.data;
  await other.act(pending._id, 'cancel').expect(200);
  await other.act(pending._id, 'cancel').expect(409);
  const legacy = await Booking.collection.insertOne({ campground: camp._id, user: winner.user, guests: 1,
    checkIn: new Date(day(5)), checkOut: new Date(day(7)), totalPrice: 4000, status: 'confirmed' });
  await book(other).expect(409);
  const old = await host.agent.get('/api/bookings/' + legacy.insertedId).expect(200);
  assert.equal(old.body.data.pricePerNight, 2000);
  assert.equal(old.body.data.status, 'CONFIRMED');
  const migrate = require('../scripts/migrateBookings');
  const dryRun = await migrate(Booking.collection);
  assert.equal(dryRun.changes, 1);
  assert.equal(dryRun.applied, 0);
  assert.equal((await migrate(Booking.collection, true)).applied, 1);
  assert.equal((await migrate(Booking.collection, true)).changes, 0);
  const migrated = await Booking.collection.findOne({ _id: legacy.insertedId });
  assert.equal(migrated.bookingReference, old.body.data.bookingReference);
  assert.equal(migrated.totalPrice, 4000);
  const today = require('../services/bookings').today();
  const started = await Booking.create({ user: guest.id, campground: camp.id, checkIn: today, checkOut: day(1) });
  await guest.act(started.id, 'cancel').expect(409);
  console.log('Booking validation, pricing, concurrency, authorization, legacy and turnover passed.');
}
run().catch(error => { console.error(error); process.exitCode = 1; }).finally(async () => {
  if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  await app.locals.sessionStore.close();
});
