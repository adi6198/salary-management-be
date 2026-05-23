const request = require('supertest');
const app = require('../../src/app');
const { sequelize, User, JobTitle } = require('../../src/models');
const { hashPassword } = require('../../src/utils/password');

describe('JobTitle Integration Tests', () => {
  let token;
  let seededUser;
  const rawPassword = 'adminPassword123';

  beforeAll(async () => {
    await sequelize.sync({ force: true });

    const passwordHash = await hashPassword(rawPassword);
    seededUser = await User.create({
      email: 'admin@company.com',
      password_hash: passwordHash,
      first_name: 'Admin',
      last_name: 'User',
      role: 'HR_MANAGER',
      is_active: true
    });

    await JobTitle.bulkCreate([
      { name: 'Software Engineer', is_active: true },
      { name: 'Product Manager', is_active: true },
      { name: 'HR Recruiter', is_active: false }
    ]);

    const loginResponse = await request(app)
      .post('/api/v1/auth/login')
      .send({
        email: 'admin@company.com',
        password: rawPassword
      });
    token = loginResponse.body.data.token;
  });

  afterAll(async () => {
    await sequelize.close();
  });

  describe('GET /api/v1/job-titles', () => {
    it('should fail with 401 without auth token', async () => {
      const response = await request(app)
        .get('/api/v1/job-titles');
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should retrieve list of active job titles by default (ordered alphabetically)', async () => {
      const response = await request(app)
        .get('/api/v1/job-titles')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.data.length).toBe(2);
      expect(response.body.data[0].name).toBe('Product Manager');
      expect(response.body.data[1].name).toBe('Software Engineer');
    });

    it('should filter by active status false', async () => {
      const response = await request(app)
        .get('/api/v1/job-titles')
        .query({ is_active: 'false' })
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBe(1);
      expect(response.body.data[0].name).toBe('HR Recruiter');
    });

    it('should retrieve all job titles when is_active is all', async () => {
      const response = await request(app)
        .get('/api/v1/job-titles')
        .query({ is_active: 'all' })
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBe(3);
      expect(response.body.data[0].name).toBe('HR Recruiter');
      expect(response.body.data[1].name).toBe('Product Manager');
      expect(response.body.data[2].name).toBe('Software Engineer');
    });
  });
});
