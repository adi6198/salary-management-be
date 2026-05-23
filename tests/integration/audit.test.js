const request = require('supertest');
const app = require('../../src/app');
const { sequelize, User, Department, JobTitle } = require('../../src/models');
const { hashPassword } = require('../../src/utils/password');

describe('Audit Trail API', () => {
  let token;
  let adminUserId;
  let departmentId;
  let jobTitleId;
  let employeeId;
  const rawPassword = 'adminPassword123';

  beforeAll(async () => {
    // Sync DB and clear tables
    await sequelize.sync({ force: true });

    // Seed admin user
    const passwordHash = await hashPassword(rawPassword);
    const admin = await User.create({
      email: 'admin_audit@company.com',
      password_hash: passwordHash,
      first_name: 'Admin',
      last_name: 'User',
      role: 'HR_MANAGER',
      is_active: true
    });
    adminUserId = admin.id;

    // Login
    const loginResponse = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: 'admin_audit@company.com', password: rawPassword });
    token = loginResponse.body.data.token;

    // Seed department
    const dept = await Department.create({ name: 'Audit Engineering', is_active: true });
    departmentId = dept.id;

    // Seed Job Title
    const title = await JobTitle.create({ name: 'Audit Engineer', is_active: true });
    jobTitleId = title.id;
  });

  afterAll(async () => {
    // Clean up
    await sequelize.query('DELETE FROM audit_logs');
    await sequelize.query('DELETE FROM employees');
    await sequelize.query('DELETE FROM departments');
    await sequelize.query('DELETE FROM job_titles');
    await sequelize.query('DELETE FROM users');
  });

  it('should create an audit log on employee creation', async () => {
    const res = await request(app)
      .post('/api/v1/employees')
      .set('Authorization', `Bearer ${token}`)
      .send({
        first_name: 'Audit',
        last_name: 'Test',
        email: 'audit.test@example.com',
        phone: '+1234567890',
        gender: 'MALE',
        date_of_birth: '1990-01-01',
        hire_date: '2020-01-01',
        department_id: departmentId,
        job_title_id: jobTitleId,
        country: 'USA',
        city: 'New York',
        salary_local: 60000,
        currency: 'USD',
        salary_usd: 60000,
        employment_type: 'FULL_TIME',
        change_reason: 'Hired new employee'
      });

    expect(res.status).toBe(201);
    employeeId = res.body.data.id;

    // Fetch audit logs
    const auditRes = await request(app)
      .get(`/api/v1/employees/${employeeId}/audit-logs`)
      .set('Authorization', `Bearer ${token}`);

    expect(auditRes.status).toBe(200);
    const logs = auditRes.body.data;
    expect(logs.length).toBe(1);
    expect(logs[0].action).toBe('CREATED');
    expect(logs[0].change_reason).toBe('Hired new employee');
    expect(logs[0].changed_by).toBe(adminUserId);
    expect(logs[0].changes).toBeInstanceOf(Array);
  });

  it('should create an audit log on employee update', async () => {
    const res = await request(app)
      .put(`/api/v1/employees/${employeeId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        first_name: 'Audit Update',
        salary_usd: 70000,
        change_reason: 'Annual raise'
      });

    expect(res.status).toBe(200);

    // Fetch audit logs
    const auditRes = await request(app)
      .get(`/api/v1/employees/${employeeId}/audit-logs`)
      .set('Authorization', `Bearer ${token}`);

    expect(auditRes.status).toBe(200);
    const logs = auditRes.body.data;
    expect(logs.length).toBe(2);
    expect(logs[0].action).toBe('UPDATED');
    expect(logs[0].change_reason).toBe('Annual raise');
    
    const changes = logs[0].changes;
    expect(changes).toEqual(expect.arrayContaining([
      { field: 'first_name', oldValue: 'Audit', newValue: 'Audit Update' },
      { field: 'salary_usd', oldValue: '60000.00', newValue: 70000 } // Sequelize decimal handling might return strings for old value
    ]));
  });

  it('should create an audit log on employee soft-delete', async () => {
    const res = await request(app)
      .delete(`/api/v1/employees/${employeeId}`)
      .set('Authorization', `Bearer ${token}`)
      .send({
        change_reason: 'Employee resigned',
        deactivation_reason: 'RESIGNED',
        deactivated_on: '2026-05-22'
      });

    expect(res.status).toBe(200);

    // Fetch audit logs
    const auditRes = await request(app)
      .get(`/api/v1/employees/${employeeId}/audit-logs`)
      .set('Authorization', `Bearer ${token}`);

    expect(auditRes.status).toBe(200);
    const logs = auditRes.body.data;
    expect(logs.length).toBe(3);
    expect(logs[0].action).toBe('DELETED');
    expect(logs[0].change_reason).toBe('Employee resigned');
    
    const changes = logs[0].changes;
    expect(changes).toEqual(expect.arrayContaining([
      { field: 'is_active', oldValue: true, newValue: false },
      { field: 'deactivation_reason', oldValue: null, newValue: 'RESIGNED' },
      { field: 'deactivated_on', oldValue: null, newValue: '2026-05-22' }
    ]));
  });
});
