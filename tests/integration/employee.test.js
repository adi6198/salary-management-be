const request = require('supertest');
const app = require('../../src/app');
const { sequelize, User, Department, JobTitle, Employee } = require('../../src/models');
const { hashPassword } = require('../../src/utils/password');

describe('Employee Integration Tests', () => {
  let token;
  let seededUser;
  let seededDept;
  let seededJob;
  let seededEmployeeId;
  const rawPassword = 'adminPassword123';

  beforeAll(async () => {
    // Sync database
    await sequelize.sync({ force: true });

    // Seed User
    const passwordHash = await hashPassword(rawPassword);
    seededUser = await User.create({
      email: 'admin@company.com',
      password_hash: passwordHash,
      first_name: 'Admin',
      last_name: 'User',
      role: 'HR_MANAGER',
      is_active: true
    });

    // Seed Department
    seededDept = await Department.create({
      name: 'Engineering',
      is_active: true
    });

    // Seed Job Title
    seededJob = await JobTitle.create({
      name: 'Software Engineer',
      is_active: true
    });

    // Log in to get token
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

  describe('POST /api/v1/employees', () => {
    it('should create employee successfully and generate sequential employee code', async () => {
      const response = await request(app)
        .post('/api/v1/employees')
        .set('Authorization', `Bearer ${token}`)
        .send({
          first_name: 'John',
          last_name: 'Doe',
          email: 'john.doe@example.com',
          phone: '+1234567890',
          gender: 'MALE',
          date_of_birth: '1990-01-15',
          hire_date: '2023-05-01',
          department_id: seededDept.id,
          job_title_id: seededJob.id,
          country: 'United States',
          city: 'New York',
          salary_local: 85000.00,
          currency: 'USD',
          salary_usd: 85000.00,
          employment_type: 'FULL_TIME'
        });

      expect(response.status).toBe(201);
      expect(response.body.success).toBe(true);
      expect(response.body.data.employee_code).toBe('EMP-1');
      expect(response.body.data.email).toBe('john.doe@example.com');
      seededEmployeeId = response.body.data.id;
    });

    it('should fail with validation error for missing fields', async () => {
      const response = await request(app)
        .post('/api/v1/employees')
        .set('Authorization', `Bearer ${token}`)
        .send({
          first_name: 'John'
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
    });

    it('should fail with 401 without token', async () => {
      const response = await request(app)
        .post('/api/v1/employees')
        .send({
          first_name: 'John'
        });

      expect(response.status).toBe(401);
    });
  });

  describe('GET /api/v1/employees', () => {
    it('should retrieve list of employees with default pagination', async () => {
      const response = await request(app)
        .get('/api/v1/employees')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.length).toBe(1);
      expect(response.body.pagination.total).toBe(1);
      expect(response.body.pagination.page).toBe(1);
    });

    it('should filter employees by country and search term', async () => {
      const response = await request(app)
        .get('/api/v1/employees')
        .set('Authorization', `Bearer ${token}`)
        .query({ search: 'John', country: 'United States' });

      expect(response.status).toBe(200);
      expect(response.body.data.length).toBe(1);
    });

    it('should return empty list if filters do not match', async () => {
      const response = await request(app)
        .get('/api/v1/employees')
        .set('Authorization', `Bearer ${token}`)
        .query({ country: 'Canada' });

      expect(response.status).toBe(200);
      expect(response.body.data.length).toBe(0);
    });
  });

  describe('GET /api/v1/employees/:id', () => {
    it('should retrieve single employee by ID', async () => {
      const response = await request(app)
        .get(`/api/v1/employees/${seededEmployeeId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data.id).toBe(seededEmployeeId);
      expect(response.body.data.department).toBeDefined();
      expect(response.body.data.jobTitle).toBeDefined();
    });

    it('should fail with 404 if employee not found', async () => {
      const fakeId = '00000000-0000-4000-a000-000000000000';
      const response = await request(app)
        .get(`/api/v1/employees/${fakeId}`)
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(404);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('NOT_FOUND');
    });
  });

  describe('PUT /api/v1/employees/:id', () => {
    it('should update employee details with valid reason', async () => {
      const response = await request(app)
        .put(`/api/v1/employees/${seededEmployeeId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          salary_local: 90000.00,
          salary_usd: 90000.00,
          change_reason: 'Market adjustment'
        });

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(Number(response.body.data.salary_local)).toBe(90000);
    });

    it('should fail update without change_reason', async () => {
      const response = await request(app)
        .put(`/api/v1/employees/${seededEmployeeId}`)
        .set('Authorization', `Bearer ${token}`)
        .send({
          salary_local: 95000.00
        });

      expect(response.status).toBe(400);
      expect(response.body.success).toBe(false);
      expect(response.body.error.code).toBe('VALIDATION_ERROR');
      expect(response.body.error.details.change_reason).toBeDefined();
    });
  });
});
