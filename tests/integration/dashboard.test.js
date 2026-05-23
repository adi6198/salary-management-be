const request = require('supertest');
const app = require('../../src/app');
const { sequelize, User, Department, JobTitle, Employee } = require('../../src/models');
const { hashPassword } = require('../../src/utils/password');

describe('Dashboard Integration Tests', () => {
  let token;
  let seededUser;
  let engineeringDept;
  let marketingDept;
  let devJobTitle;
  let marketingJobTitle;
  const rawPassword = 'adminPassword123';

  beforeAll(async () => {
    // Sync database and recreate tables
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

    // Seed Departments
    engineeringDept = await Department.create({
      name: 'Engineering',
      is_active: true
    });
    marketingDept = await Department.create({
      name: 'Marketing',
      is_active: true
    });

    // Seed Job Titles
    devJobTitle = await JobTitle.create({
      name: 'Software Engineer',
      is_active: true
    });
    marketingJobTitle = await JobTitle.create({
      name: 'Marketing Manager',
      is_active: true
    });

    // Seed Employees
    // Active US Engineering Software Engineer (salary: 120000)
    await Employee.create({
      employee_code: 'EMP-1',
      first_name: 'John',
      last_name: 'Doe',
      email: 'john.doe@example.com',
      phone: '+1234567890',
      gender: 'MALE',
      date_of_birth: '1990-01-15',
      hire_date: '2023-05-01',
      department_id: engineeringDept.id,
      job_title_id: devJobTitle.id,
      country: 'United States',
      city: 'New York',
      salary_local: 120000.00,
      currency: 'USD',
      salary_usd: 120000.00,
      employment_type: 'FULL_TIME',
      is_active: true
    });

    // Active Canada Engineering Software Engineer (salary: 100000)
    await Employee.create({
      employee_code: 'EMP-2',
      first_name: 'Jane',
      last_name: 'Smith',
      email: 'jane.smith@example.com',
      phone: '+1987654321',
      gender: 'FEMALE',
      date_of_birth: '1992-08-20',
      hire_date: '2023-06-15',
      department_id: engineeringDept.id,
      job_title_id: devJobTitle.id,
      country: 'Canada',
      city: 'Toronto',
      salary_local: 100000.00,
      currency: 'USD',
      salary_usd: 100000.00,
      employment_type: 'FULL_TIME',
      is_active: true
    });

    // Active US Marketing Marketing Manager (salary: 80000)
    await Employee.create({
      employee_code: 'EMP-3',
      first_name: 'Bob',
      last_name: 'Johnson',
      email: 'bob.johnson@example.com',
      phone: '+1555123456',
      gender: 'MALE',
      date_of_birth: '1988-04-10',
      hire_date: '2022-11-01',
      department_id: marketingDept.id,
      job_title_id: marketingJobTitle.id,
      country: 'United States',
      city: 'Chicago',
      salary_local: 80000.00,
      currency: 'USD',
      salary_usd: 80000.00,
      employment_type: 'FULL_TIME',
      is_active: true
    });

    // Inactive US Engineering Software Engineer (salary: 90000) - Should be excluded
    await Employee.create({
      employee_code: 'EMP-4',
      first_name: 'Inactive',
      last_name: 'Employee',
      email: 'inactive.emp@example.com',
      phone: '+1555654321',
      gender: 'OTHER',
      date_of_birth: '1995-12-05',
      hire_date: '2024-01-10',
      department_id: engineeringDept.id,
      job_title_id: devJobTitle.id,
      country: 'United States',
      city: 'Seattle',
      salary_local: 90000.00,
      currency: 'USD',
      salary_usd: 90000.00,
      employment_type: 'FULL_TIME',
      is_active: false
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

  describe('Authentication protection', () => {
    it('should fail with 401 on all dashboard endpoints without a token', async () => {
      const endpoints = [
        '/api/v1/dashboard/salary/summary',
        '/api/v1/dashboard/salary/average-by-department',
        '/api/v1/dashboard/salary/average-by-department-country',
        '/api/v1/dashboard/salary/average-by-job-title',
        '/api/v1/dashboard/salary/average-by-job-title-country'
      ];

      for (const endpoint of endpoints) {
        const response = await request(app).get(endpoint);
        expect(response.status).toBe(401);
        expect(response.body.success).toBe(false);
      }
    });
  });

  describe('GET /api/v1/dashboard/salary/summary', () => {
    it('should return correct salary summary statistics by country', async () => {
      const response = await request(app)
        .get('/api/v1/dashboard/salary/summary')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeInstanceOf(Array);
      
      const usaData = response.body.data.find(d => d.country === 'United States');
      const canadaData = response.body.data.find(d => d.country === 'Canada');

      expect(usaData).toBeDefined();
      expect(Number(usaData.headcount)).toBe(2);
      expect(Number(usaData.min_salary)).toBe(80000);
      expect(Number(usaData.max_salary)).toBe(120000);
      expect(Number(usaData.average_salary)).toBe(100000);

      expect(canadaData).toBeDefined();
      expect(Number(canadaData.headcount)).toBe(1);
      expect(Number(canadaData.min_salary)).toBe(100000);
      expect(Number(canadaData.max_salary)).toBe(100000);
      expect(Number(canadaData.average_salary)).toBe(100000);
    });
  });

  describe('GET /api/v1/dashboard/salary/average-by-department', () => {
    it('should return average salary by department', async () => {
      const response = await request(app)
        .get('/api/v1/dashboard/salary/average-by-department')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeInstanceOf(Array);

      const engDept = response.body.data.find(d => d.name === 'Engineering');
      const mktDept = response.body.data.find(d => d.name === 'Marketing');

      expect(engDept).toBeDefined();
      expect(Number(engDept.headcount)).toBe(2);
      expect(Number(engDept.average_salary)).toBe(110000);

      expect(mktDept).toBeDefined();
      expect(Number(mktDept.headcount)).toBe(1);
      expect(Number(mktDept.average_salary)).toBe(80000);
    });
  });

  describe('GET /api/v1/dashboard/salary/average-by-department-country', () => {
    it('should return pivoted average salaries by department and country', async () => {
      const response = await request(app)
        .get('/api/v1/dashboard/salary/average-by-department-country')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeInstanceOf(Array);

      const usaRow = response.body.data.find(r => r.country === 'United States');
      const canadaRow = response.body.data.find(r => r.country === 'Canada');

      expect(usaRow).toBeDefined();
      expect(Number(usaRow.Engineering.headcount)).toBe(1);
      expect(Number(usaRow.Engineering.average_salary)).toBe(120000);
      expect(Number(usaRow.Marketing.headcount)).toBe(1);
      expect(Number(usaRow.Marketing.average_salary)).toBe(80000);

      expect(canadaRow).toBeDefined();
      expect(Number(canadaRow.Engineering.headcount)).toBe(1);
      expect(Number(canadaRow.Engineering.average_salary)).toBe(100000);
      expect(Number(canadaRow.Marketing.headcount)).toBe(0);
      expect(Number(canadaRow.Marketing.average_salary)).toBe(0);
    });
  });

  describe('GET /api/v1/dashboard/salary/average-by-job-title', () => {
    it('should return average salary by job title', async () => {
      const response = await request(app)
        .get('/api/v1/dashboard/salary/average-by-job-title')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeInstanceOf(Array);

      const devJob = response.body.data.find(j => j.name === 'Software Engineer');
      const mktJob = response.body.data.find(j => j.name === 'Marketing Manager');

      expect(devJob).toBeDefined();
      expect(Number(devJob.headcount)).toBe(2);
      expect(Number(devJob.average_salary)).toBe(110000);

      expect(mktJob).toBeDefined();
      expect(Number(mktJob.headcount)).toBe(1);
      expect(Number(mktJob.average_salary)).toBe(80000);
    });
  });

  describe('GET /api/v1/dashboard/salary/average-by-job-title-country', () => {
    it('should return pivoted average salaries by job title and country', async () => {
      const response = await request(app)
        .get('/api/v1/dashboard/salary/average-by-job-title-country')
        .set('Authorization', `Bearer ${token}`);

      expect(response.status).toBe(200);
      expect(response.body.success).toBe(true);
      expect(response.body.data).toBeInstanceOf(Array);

      const usaRow = response.body.data.find(r => r.country === 'United States');
      const canadaRow = response.body.data.find(r => r.country === 'Canada');

      expect(usaRow).toBeDefined();
      expect(Number(usaRow['Software Engineer'].headcount)).toBe(1);
      expect(Number(usaRow['Software Engineer'].average_salary)).toBe(120000);
      expect(Number(usaRow['Marketing Manager'].headcount)).toBe(1);
      expect(Number(usaRow['Marketing Manager'].average_salary)).toBe(80000);

      expect(canadaRow).toBeDefined();
      expect(Number(canadaRow['Software Engineer'].headcount)).toBe(1);
      expect(Number(canadaRow['Software Engineer'].average_salary)).toBe(100000);
      expect(Number(canadaRow['Marketing Manager'].headcount)).toBe(0);
      expect(Number(canadaRow['Marketing Manager'].average_salary)).toBe(0);
    });
  });
});
