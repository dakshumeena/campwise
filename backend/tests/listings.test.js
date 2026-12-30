process.env.MONGO_URI = '';
const request = require('supertest');
const app = require('../app');
const { validate, create, review } = require('../validations/listings');
const base = '/api/campgrounds';

test('exports the categories and both current and legacy amenities', async () => {
  const { body } = await request(app).get(base + '/options').expect(200);
  expect(body.data.categories).toHaveLength(8);
  expect(body.data.amenities).toEqual(expect.arrayContaining(['Toilets', 'Bonfire', 'River View']));
});

test.each(['?guests=1.5', '?sort=random', '?lat=30', '?minPrice=40&maxPrice=10',
  '?minRating=6', '?page=0', '/invalid', '/507f1f77bcf86cd799439011/reviews/invalid'])(
  'rejects invalid requests %s', async suffix => {
    const response = await request(app).get(base + suffix).expect(400);
    expect(response.body.success).toBe(false);
  });

test('checks the session before accepting uploads', async () => {
  const agent = request.agent(app);
  const { body } = await agent.get('/api/auth/me');
  await agent.post(base).set('X-CSRF-Token', body.data.csrfToken).expect(401);
});

test('validates host fields and strips markup', () => {
  const fields = { title: '<b>Camp</b>', price: 500, category: 'Cottage',
    location: 'Shimla', description: 'Near the forest', maxGuests: 4 };
  expect(validate(create, fields).title).toBe('Camp');
  for (const invalid of [{ maxGuests: 0 }, { category: 'Other' }, { author: 'someone' },
    { checkInTime: '27:00' }, { price: -1 }, { title: '<script>test</script>' }]) {
    expect(() => validate(create, { ...fields, ...invalid })).toThrow();
  }
  expect(() => validate(review, { rating: 3.5 })).toThrow();
});
