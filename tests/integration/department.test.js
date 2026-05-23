const request = require('supertest');
const app = require('../../src/app');
const { sequelize, User, Department } = require('../../src/models');
const { hashPassword } = require('../../src/utils/password');

describe('Department Integration Tests', () => {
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

    await Department.bulkCreate([
      { name: 'Engineering', is_active: true },
      { name: 'Marketing', is_active: true },
      { name: 'Sales', is_active: false }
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

  describe('GET /api/v1/departments', () => {
    it('should fail with 401 without auth token', async () => {
      const response = await request(app)
        .get('/api/v1/departments');
      expect(response.status).toBe(401);
      expect(response.body.success).toBe(false);
    });

    it('should retrieve list of active departments by default (ordered alphabetically)', async () => {
      const response = await request(app)
        .get('/api/v1/departments')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeInstanceOf(Array);
      expect(response.body.data.length).toBe(2);
      expect(response.body.data[0].name).toBe('Engineering');
      expect(response.body.data[1].name).toBe('Marketing');
    });

    it('should filter by active status false', async () => {
      const response = await request(app)
        .get('/api/v1/departments')
        .query({ is_active: 'false' })
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBe(1);
      expect(response.body.data[0].name).toBe('Sales');
    });

    it('should retrieve all departments when is_active is all', async () => {
      const response = await request(app)
        .get('/api/v1/departments')
        .query({ is_active: 'all' })
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBe(3);
      expect(response.body.data[0].name).toBe('Engineering');
      expect(response.body.data[1].name).toBe('Marketing');
      expect(response.body.data[2].name).toBe('Sales');
    });
  });
});
