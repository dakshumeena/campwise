process.env.NODE_ENV = 'test';
process.env.MONGO_URI = '';
const request = require('supertest');
const app = require('../app');

test('reports liveness without starting a session', async () => {
  const response = await request(app).get('/api/health').expect(200);
  expect(response.body.data.status).toBe('ok');
  expect(response.headers['set-cookie']).toBeUndefined();
});

test('unknown API routes return JSON instead of the React app', async () => {
  await request(app).get('/api/admin').expect(404).expect('Content-Type', /json/);
});

test.each(['/api/dashboard', '/api/host', '/api/bookings/me', '/api/wishlist'])(
  'protects %s', async url => {
    await request(app).get(url).expect(401).expect('Content-Type', /json/);
  });

