const employeeService = require('../../../src/services/employee.service');
const { Employee, Department, JobTitle } = require('../../mocks/sequelizeMock');
const NotFoundError = require('../../../src/errors/NotFoundError');

jest.mock('../../../src/models', () => ({
  Employee: require('../../mocks/sequelizeMock').Employee,
  Department: require('../../mocks/sequelizeMock').Department,
  JobTitle: require('../../mocks/sequelizeMock').JobTitle,
  AuditLog: require('../../mocks/sequelizeMock').AuditLog,
  sequelize: require('../../mocks/sequelizeMock').sequelize
}));

describe('Employee Service', () => {
  beforeEach(() => {
    jest.restoreAllMocks();
  });

  describe('createEmployee', () => {
    it('should generate a code and create a new employee', async () => {
      const payload = {
        first_name: 'John',
        last_name: 'Doe',
        email: 'john.doe@example.com',
        phone: '+1234567890',
        gender: 'MALE',
        date_of_birth: '1990-01-15',
        hire_date: '2023-05-01',
        department_id: '8a9f0e2b-7c3d-4e5f-8a9b-0c1d2e3f4a5b',
        job_title_id: '9b0f1e3c-8d4e-5f6a-9b0c-1d2e3f4a5b6c',
        country: 'United States',
        city: 'New York',
        salary_local: 85000.00,
        currency: 'USD',
        salary_usd: 85000.00,
        employment_type: 'FULL_TIME',
      };

      // Mock the code generator's lookup and email lookup
      jest.spyOn(Employee, 'findOne').mockImplementation((options) => {
        if (options && options.where && options.where.email) {
          return Promise.resolve(null);
        }
        return Promise.resolve({
          employee_code: 'EMP-41'
        });
      });
      jest.spyOn(Department, 'findOne').mockImplementation((options) => {
        if (options && options.where && options.where.id) {
          return Promise.resolve({ id: '8a9f0e2b-7c3d-4e5f-8a9b-0c1d2e3f4a5b' });
        }
        return Promise.resolve(null);
      });
      jest.spyOn(JobTitle, 'findOne').mockImplementation((options) => {
        if (options && options.where && options.where.id) {
          return Promise.resolve({ id: '9b0f1e3c-8d4e-5f6a-9b0c-1d2e3f4a5b6c' });
        }
        return Promise.resolve(null);
      });

      const mockCreatedEmployee = {
        id: 'uuid-1234',
        employee_code: 'EMP-42',
        toJSON: function() { return { id: this.id, first_name: this.first_name }; },
        ...payload
      };

      jest.spyOn(Employee, 'create').mockResolvedValue(mockCreatedEmployee);
      
      const { AuditLog } = require('../../mocks/sequelizeMock');
      jest.spyOn(AuditLog, 'create').mockResolvedValue({ id: 'audit-1' });

      const result = await employeeService.createEmployee(payload, 'user-123');

      expect(result).toEqual(mockCreatedEmployee);
      expect(Employee.create).toHaveBeenCalledWith(
        expect.objectContaining({
          employee_code: 'EMP-42',
          first_name: 'John'
        }),
        expect.any(Object) // transaction / options
      );
    });

    it('should throw NotFoundError if department_id does not exist', async () => {
      const payload = {
        first_name: 'John',
        last_name: 'Doe',
        email: 'john.doe@example.com',
        phone: '+1234567890',
        gender: 'MALE',
        date_of_birth: '1990-01-15',
        hire_date: '2023-05-01',
        department_id: 'invalid-dept',
        job_title_id: '9b0f1e3c-8d4e-5f6a-9b0c-1d2e3f4a5b6c',
        country: 'United States',
        city: 'New York',
        salary_local: 85000.00,
        currency: 'USD',
        salary_usd: 85000.00,
        employment_type: 'FULL_TIME'
      };
      jest.spyOn(Department, 'findOne').mockImplementation((options) => {
        return Promise.resolve(null);
      });
      jest.spyOn(JobTitle, 'findOne').mockImplementation((options) => {
        if (options && options.where && options.where.id) {
          return Promise.resolve({ id: '9b0f1e3c-8d4e-5f6a-9b0c-1d2e3f4a5b6c' });
        }
        return Promise.resolve(null);
      });

      await expect(employeeService.createEmployee(payload))
        .rejects
        .toThrow(NotFoundError);
    });

    it('should throw NotFoundError if job_title_id does not exist', async () => {
      const payload = {
        first_name: 'John',
        last_name: 'Doe',
        email: 'john.doe@example.com',
        phone: '+1234567890',
        gender: 'MALE',
        date_of_birth: '1990-01-15',
        hire_date: '2023-05-01',
        department_id: '8a9f0e2b-7c3d-4e5f-8a9b-0c1d2e3f4a5b',
        job_title_id: 'invalid-job',
        country: 'United States',
        city: 'New York',
        salary_local: 85000.00,
        currency: 'USD',
        salary_usd: 85000.00,
        employment_type: 'FULL_TIME'
      };

      jest.spyOn(Department, 'findOne').mockImplementation((options) => {
        if (options && options.where && options.where.id) {
          return Promise.resolve({ id: '8a9f0e2b-7c3d-4e5f-8a9b-0c1d2e3f4a5b' });
        }
        return Promise.resolve(null);
      });
      jest.spyOn(JobTitle, 'findOne').mockImplementation((options) => {
        return Promise.resolve(null);
      });


      await expect(employeeService.createEmployee(payload))
        .rejects
        .toThrow(NotFoundError);
    });

    it('should throw ValidationError if email already exists', async () => {
      const payload = {
        first_name: 'John',
        last_name: 'Doe',
        email: 'john.doe@example.com',
        phone: '+1234567890',
        gender: 'MALE',
        date_of_birth: '1990-01-15',
        hire_date: '2023-05-01',
        department_id: '8a9f0e2b-7c3d-4e5f-8a9b-0c1d2e3f4a5b',
        job_title_id: '9b0f1e3c-8d4e-5f6a-9b0c-1d2e3f4a5b6c',
        country: 'United States',
        city: 'New York',
        salary_local: 85000.00,
        currency: 'USD',
        salary_usd: 85000.00,
        employment_type: 'FULL_TIME'
      };
      jest.spyOn(Department, 'findOne').mockImplementation((options) => {
        if (options && options.where && options.where.id) {
          return Promise.resolve({ id: '8a9f0e2b-7c3d-4e5f-8a9b-0c1d2e3f4a5b' });
        }
        return Promise.resolve(null);
      });
      jest.spyOn(JobTitle, 'findOne').mockImplementation((options) => {
        if (options && options.where && options.where.id) {
          return Promise.resolve({ id: '9b0f1e3c-8d4e-5f6a-9b0c-1d2e3f4a5b6c' });
        }
        return Promise.resolve(null);
      });

      // Mock finding an existing employee by email
      jest.spyOn(Employee, 'findOne').mockImplementation((options) => {
        if (options && options.where && options.where.email) {
          return Promise.resolve({ id: 'uuid-existing', email: 'john.doe@example.com' });
        }
        return Promise.resolve(null);
      });

      const ValidationError = require('../../../src/errors/ValidationError');
      await expect(employeeService.createEmployee(payload))
        .rejects
        .toThrow(ValidationError);
    });
  });

  describe('getEmployees', () => {
    it('should list employees with default pagination, active status and sorting', async () => {
      const mockResult = {
        rows: [
          { id: '1', first_name: 'John', last_name: 'Doe' }
        ],
        count: 1
      };

      jest.spyOn(Employee, 'findAndCountAll').mockResolvedValue(mockResult);

      const result = await employeeService.getEmployees({});

      expect(result).toEqual({
        employees: mockResult.rows,
        total: mockResult.count,
        page: 1,
        limit: 10,
        totalPages: 1
      });

      expect(Employee.findAndCountAll).toHaveBeenCalledWith(
        expect.objectContaining({
          limit: 10,
          offset: 0,
          where: expect.objectContaining({
            is_active: true
          }),
          order: expect.any(Array),
          include: expect.any(Array)
        })
      );
    });

    it('should apply filters, pagination parameters, and custom sorting', async () => {
      jest.spyOn(Employee, 'findAndCountAll').mockResolvedValue({
        rows: [],
        count: 0
      });

      await employeeService.getEmployees({
        page: 2,
        limit: 5,
        search: 'Jane',
        department_id: 'dept-id',
        country: 'Canada',
        is_active: 'false',
        sort: 'salary',
        order: 'DESC'
      });

      expect(Employee.findAndCountAll).toHaveBeenCalledWith(
        expect.objectContaining({
          limit: 5,
          offset: 5,
          where: expect.objectContaining({
            is_active: false,
            country: 'Canada',
            department_id: 'dept-id'
          }),
          order: [[ 'salary_local', 'DESC' ]]
        })
      );
    });
  });

  describe('getEmployeeById', () => {
    it('should return employee if found by PK', async () => {
      const mockEmployee = { id: 'uuid-1234', first_name: 'John' };
      jest.spyOn(Employee, 'findByPk').mockResolvedValue(mockEmployee);

      const result = await employeeService.getEmployeeById('uuid-1234');
      expect(result).toEqual(mockEmployee);
      expect(Employee.findByPk).toHaveBeenCalledWith('uuid-1234', expect.any(Object));
    });

    it('should throw NotFoundError if employee not found', async () => {
      jest.spyOn(Employee, 'findByPk').mockResolvedValue(null);

      await expect(employeeService.getEmployeeById('uuid-1234'))
        .rejects
        .toThrow(NotFoundError);
    });
  });

  describe('updateEmployee', () => {
    it('should update an existing employee', async () => {
      const mockEmployeeInstance = {
        id: 'uuid-1234',
        first_name: 'John',
        toJSON: function() { return { id: this.id, first_name: this.first_name }; },
        update: jest.fn().mockImplementation(function(data) {
          Object.assign(this, data);
          return Promise.resolve(this);
        })
      };

      jest.spyOn(Employee, 'findByPk').mockResolvedValue(mockEmployeeInstance);
      
      const { AuditLog } = require('../../mocks/sequelizeMock');
      jest.spyOn(AuditLog, 'create').mockResolvedValue({ id: 'audit-1' });

      const updateData = { first_name: 'Johnny', change_reason: 'Nickname update' };
      const result = await employeeService.updateEmployee('uuid-1234', updateData, 'user-123');

      expect(result.first_name).toBe('Johnny');
      expect(mockEmployeeInstance.update).toHaveBeenCalledWith(
        expect.objectContaining({ first_name: 'Johnny' }),
        expect.any(Object)
      );
    });

    it('should throw NotFoundError if employee to update is not found', async () => {
      jest.spyOn(Employee, 'findByPk').mockResolvedValue(null);

      await expect(employeeService.updateEmployee('uuid-1234', { first_name: 'Johnny', change_reason: 'Reason' }, 'user-123'))
        .rejects
        .toThrow(NotFoundError);
    });

    it('should throw NotFoundError if department_id to update does not exist', async () => {
      const mockEmployeeInstance = {
        id: 'uuid-1234',
        first_name: 'John',
        update: jest.fn()
      };
      jest.spyOn(Employee, 'findByPk').mockResolvedValue(mockEmployeeInstance);
      
      jest.spyOn(Department, 'findOne').mockResolvedValue(null);

      await expect(employeeService.updateEmployee('uuid-1234', { department_id: 'invalid-dept', change_reason: 'Change dept' }, 'user-123'))
        .rejects
        .toThrow(NotFoundError);
    });

    it('should throw NotFoundError if job_title_id to update does not exist', async () => {
      const mockEmployeeInstance = {
        id: 'uuid-1234',
        first_name: 'John',
        update: jest.fn()
      };
      jest.spyOn(Employee, 'findByPk').mockResolvedValue(mockEmployeeInstance);

      jest.spyOn(JobTitle, 'findOne').mockResolvedValue(null);

      await expect(employeeService.updateEmployee('uuid-1234', { job_title_id: 'invalid-job', change_reason: 'Change job' }, 'user-123'))
        .rejects
        .toThrow(NotFoundError);
    });
  });
});
