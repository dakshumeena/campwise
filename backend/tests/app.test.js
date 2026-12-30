process.env.NODE_ENV = 'test';
process.env.MONGO_URI = '';
const request = require('supertest');
const app = require('../app');

test('reports liveness without starting a session', async () => {
  const response = await request(app).get('/api/health').expect(200);
  expect(response.body.data.status).toBe('ok');
  expect(response.headers['set-cookie']).toBeUndefined();
  expect(response.headers['cross-origin-opener-policy']).toBe('same-origin');
});

test.each(['/', '/login', '/bookings/123'])('allows Razorpay popups when entering the SPA at %s', async path => {
  const response = await request(app).get(path);
  expect(response.headers['cross-origin-opener-policy']).toBe('same-origin-allow-popups');
  const directives = response.headers['content-security-policy'].split(';').map(value => value.trim());
  expect(directives).toContain("form-action 'self' https://api.razorpay.com https://checkout.razorpay.com");
  expect(directives).toContain("script-src 'self' https://checkout.razorpay.com");
});

test('unknown API routes return JSON instead of the React app', async () => {
  await request(app).get('/api/admin').expect(404).expect('Content-Type', /json/);
});

test.each(['/api/dashboard', '/api/host', '/api/bookings/me', '/api/wishlist'])(
  'protects %s', async url => {
    await request(app).get(url).expect(401).expect('Content-Type', /json/);
  });

