const { validateCreateEmployee, validateUpdateEmployee } = require('../../../src/validators/employee.validator');

describe('Employee Validator', () => {
  const validCreatePayload = {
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

  describe('validateCreateEmployee', () => {
    it('should pass with a valid create payload', () => {
      const errors = validateCreateEmployee(validCreatePayload);
      expect(errors).toBeNull();
    });

    it('should fail if required fields are missing', () => {
      const errors = validateCreateEmployee({});
      expect(errors).toBeDefined();
      expect(errors.first_name).toBeDefined();
      expect(errors.last_name).toBeDefined();
      expect(errors.email).toBeDefined();
      expect(errors.phone).toBeDefined();
      expect(errors.gender).toBeDefined();
      expect(errors.date_of_birth).toBeDefined();
      expect(errors.hire_date).toBeDefined();
      expect(errors.department_id).toBeDefined();
      expect(errors.job_title_id).toBeDefined();
      expect(errors.country).toBeDefined();
      expect(errors.city).toBeDefined();
      expect(errors.salary_local).toBeDefined();
      expect(errors.currency).toBeDefined();
      expect(errors.salary_usd).toBeDefined();
      expect(errors.employment_type).toBeDefined();
    });

    it('should fail with invalid email format', () => {
      const errors = validateCreateEmployee({
        ...validCreatePayload,
        email: 'invalid-email'
      });
      expect(errors).toBeDefined();
      expect(errors.email).toBe('Invalid email format');
    });

    it('should fail with invalid gender enum', () => {
      const errors = validateCreateEmployee({
        ...validCreatePayload,
        gender: 'UNKNOWN'
      });
      expect(errors).toBeDefined();
      expect(errors.gender).toBe('Gender must be one of: MALE, FEMALE, OTHER, PREFER_NOT_TO_SAY');
    });

    it('should fail with invalid employment_type enum', () => {
      const errors = validateCreateEmployee({
        ...validCreatePayload,
        employment_type: 'PART_TIME_REMOTE'
      });
      expect(errors).toBeDefined();
      expect(errors.employment_type).toBe('Employment type must be one of: FULL_TIME, PART_TIME, CONTRACT, INTERN');
    });

    it('should fail if salaries are not positive numbers', () => {
      const errorsNegative = validateCreateEmployee({
        ...validCreatePayload,
        salary_local: -500,
        salary_usd: 0
      });
      expect(errorsNegative).toBeDefined();
      expect(errorsNegative.salary_local).toBe('Local salary must be a positive number');
      expect(errorsNegative.salary_usd).toBe('USD salary must be a positive number');
    });

    it('should fail if currency is not a 3-letter code', () => {
      const errorsCurrency = validateCreateEmployee({
        ...validCreatePayload,
        currency: 'US'
      });
      expect(errorsCurrency).toBeDefined();
      expect(errorsCurrency.currency).toBe('Currency must be a 3-letter code');
    });

    it('should fail if country is not valid ISO-3166', () => {
      const errorsCountry = validateCreateEmployee({
        ...validCreatePayload,
        country: 'FakeCountryName'
      });
      expect(errorsCountry).toBeDefined();
      expect(errorsCountry.country).toBe('Country must be a valid ISO-3166 country name or code');
    });

    it('should fail if foreign keys are not valid UUIDs', () => {
      const errorsUUID = validateCreateEmployee({
        ...validCreatePayload,
        department_id: 'invalid-uuid',
        job_title_id: 'invalid-uuid',
      });
      expect(errorsUUID).toBeDefined();
      expect(errorsUUID.department_id).toBe('Department ID must be a valid UUID');
      expect(errorsUUID.job_title_id).toBe('Job Title ID must be a valid UUID');
    });
  });

  describe('validateUpdateEmployee', () => {
    const validUpdatePayload = {
      first_name: 'Jane',
      salary_local: 90000.00,
      salary_usd: 90000.00,
      change_reason: 'Annual performance review increment'
    };

    it('should pass with a valid update payload and change_reason', () => {
      const errors = validateUpdateEmployee(validUpdatePayload);
      expect(errors).toBeNull();
    });

    it('should fail if change_reason is missing', () => {
      const errors = validateUpdateEmployee({
        first_name: 'Jane'
      });
      expect(errors).toBeDefined();
      expect(errors.change_reason).toBe('Change reason is required for updates');
    });

    it('should fail if change_reason is empty string', () => {
      const errors = validateUpdateEmployee({
        first_name: 'Jane',
        change_reason: '   '
      });
      expect(errors).toBeDefined();
      expect(errors.change_reason).toBe('Change reason is required for updates');
    });

    it('should fail if employee_code is provided in update payload', () => {
      const errors = validateUpdateEmployee({
        employee_code: 'EMP-2',
        change_reason: 'Updated employee code'
      });
      expect(errors).toBeDefined();
      expect(errors.employee_code).toBe('Employee code cannot be modified');
    });

    it('should fail if email is provided in update payload', () => {
      const errors = validateUpdateEmployee({
        email: 'john.doe@example.com',
        change_reason: 'Updated email'
      });
      expect(errors).toBeDefined();
      expect(errors.email).toBe('Email cannot be modified');
    });

    it('should validate updated fields if they are provided', () => {
      const errors = validateUpdateEmployee({
        gender: 'UNKNOWN',
        salary_local: -10,
        change_reason: 'Mistaken update'
      });
      expect(errors).toBeDefined();
      expect(errors.gender).toBe('Gender must be one of: MALE, FEMALE, OTHER, PREFER_NOT_TO_SAY');
      expect(errors.salary_local).toBe('Local salary must be a positive number');
    });
  });
});
