jest.mock('../src/config/database', () => ({
  query: jest.fn(async () => ({ rows: [{ result: 1 }] }))
}));

const request = require('supertest');
const app = require('../src/app');

process.env.JWT_SECRET = 'test-secret-for-peopleflow';

describe('PeopleFlow API', () => {
  test('database-backed health endpoint responds successfully', async () => {
    const response = await request(app).get('/api/health');
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.database).toBe('connected');
  });

  test('protected endpoints require authentication', async () => {
    const response = await request(app).get('/api/employees');
    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
  });

  test('login rejects invalid input with validation status', async () => {
    const response = await request(app).post('/api/auth/login').send({ email: 'not-an-email', password: 'x' });
    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  test('unknown routes use centralized not-found handling', async () => {
    const response = await request(app).get('/api/does-not-exist');
    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
  });
});
