// Run with node against a disposable local MongoDB. Never read the application database URI.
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
const User = require('../models/user');

async function run() {
  await mongoose.connection.asPromise();
  await User.init();
  const agent = request.agent(app);
  const credentials = { username: 'camper', password: 'example password' };
  const account = { ...credentials, email: 'camper@example.com' };
  const me = async () => (await agent.get('/api/auth/me').expect(200)).body.data;
  const guest = await me();
  const registration = await agent.post('/api/auth/register')
    .set('X-CSRF-Token', guest.csrfToken).send(account).expect(201);
  const { csrfToken, user } = registration.body.data;
  assert.notEqual(csrfToken, guest.csrfToken);
  assert.deepEqual(Object.keys(user).sort(), ['email', 'favorites', 'fullName', 'id', 'phone', 'username']);
  assert.deepEqual((await me()).user, user);
  const patch = body => agent.patch('/api/auth/profile').set('X-CSRF-Token', csrfToken).send(body);
  await patch({ role: 'admin' }).expect(400);
  await patch({ phone: 'invalid' }).expect(400);
  await patch({ fullName: 'Test Camper', phone: '+919876543210', email: 'new@example.com' }).expect(200);
  assert.equal((await me()).user.email, 'new@example.com');
  await agent.post('/api/auth/logout').set('X-CSRF-Token', guest.csrfToken).expect(403);
  await agent.post('/api/auth/logout').set('X-CSRF-Token', csrfToken).expect(200);
  const previousCookie = registration.headers['set-cookie'][0].split(';')[0];
  const replay = await request(app).get('/api/auth/me').set('Cookie', previousCookie).expect(200);
  assert.equal(replay.body.data.user, null);
  const signedOut = await me();
  assert.equal(signedOut.user, null);
  const post = (path, data) => agent.post('/api/auth/' + path).set('X-CSRF-Token', signedOut.csrfToken).send(data);
  await post('register', account).expect(409);
  await post('login', { ...credentials, password: 'wrong' }).expect(401);
  await post('login', credentials).expect(200);
  assert.equal((await me()).user.fullName, 'Test Camper');
  await agent.get('/api/dashboard').expect(200);
  console.log('Registration, profile, session restoration, logout, duplicate signup, login and account dashboard passed.');
}

run().catch(error => {
  console.error(error);
  process.exitCode = 1;
}).finally(async () => {
  if (mongoose.connection.readyState === 1) await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
  await app.locals.sessionStore.close();
});
