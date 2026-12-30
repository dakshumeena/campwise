process.env.NODE_ENV = 'test';
process.env.MONGO_URI = '';
const request = require('supertest');
const app = require('../app');

test('rejects cross-origin requests and permits the configured development client', async () => {
  await request(app).get('/api/auth/me').set('Origin', 'https://other.example').expect(403);
  await request(app).options('/api/auth/profile').set('Origin', 'http://localhost:5173')
    .expect('Access-Control-Allow-Origin', 'http://localhost:5173')
    .expect('Access-Control-Allow-Credentials', 'true').expect(204);
});

test('requires a session-bound CSRF token before accepting credentials', async () => {
  const agent = request.agent(app);
  const response = await agent.get('/api/auth/me').expect(200);
  expect(response.body.data.user).toBeNull();
  expect(response.headers['set-cookie'][0]).toMatch(/HttpOnly; SameSite=Lax/);
  const token = response.body.data.csrfToken;
  await agent.post('/api/auth/login').expect(403);
  await request(app).post('/api/auth/login').set('X-CSRF-Token', token).expect(403);
  await agent.patch('/api/auth/profile').set('X-CSRF-Token', token).expect(401);
  await agent.post('/api/auth/register').set('X-CSRF-Token', token)
    .send({ username: 'a', email: 'invalid', password: 'short' }).expect(400);
  await agent.post('/api/auth/login').set('X-CSRF-Token', token)
    .send({ username: 'camper', password: 'samplepass', role: 'admin' }).expect(400);
});

