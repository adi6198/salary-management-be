const {
  isRequired,
  isEmail,
  isEnum,
  isISO3166Country,
  isUUID
} = require('./common.validator');
const { GENDERS, EMPLOYMENT_TYPES } = require('../utils/constants');

/**
 * Validate employee creation payload.
 * @param {object} data 
 * @returns {object|null}
 */
const validateCreateEmployee = (data) => {
  const errors = {};

  const requiredFields = [
    { field: 'first_name', name: 'First name' },
    { field: 'last_name', name: 'Last name' },
    { field: 'email', name: 'Email' },
    { field: 'phone', name: 'Phone' },
    { field: 'gender', name: 'Gender' },
    { field: 'date_of_birth', name: 'Date of birth' },
    { field: 'hire_date', name: 'Hire date' },
    { field: 'department_id', name: 'Department ID' },
    { field: 'job_title_id', name: 'Job Title ID' },
    { field: 'country', name: 'Country' },
    { field: 'city', name: 'City' },
    { field: 'salary_local', name: 'Local salary' },
    { field: 'currency', name: 'Currency' },
    { field: 'salary_usd', name: 'USD salary' },
    { field: 'employment_type', name: 'Employment type' }
  ];

  requiredFields.forEach(({ field, name }) => {
    if (!isRequired(data[field])) {
      errors[field] = `${name} is required`;
    }
  });

  if (!isEmail(data.email)) {
    errors.email = 'Invalid email format';
  }

  if (isRequired(data.gender) && !isEnum(data.gender, GENDERS)) {
    errors.gender = `Gender must be one of: ${GENDERS.join(', ')}`;
  }

  if (isRequired(data.employment_type) && !isEnum(data.employment_type, EMPLOYMENT_TYPES)) {
    errors.employment_type = `Employment type must be one of: ${EMPLOYMENT_TYPES.join(', ')}`;
  }

  if (isRequired(data.salary_local)) {
    const sal = Number(data.salary_local);
    if (isNaN(sal) || sal <= 0) {
      errors.salary_local = 'Local salary must be a positive number';
    }
  }

  if (isRequired(data.salary_usd)) {
    const sal = Number(data.salary_usd);
    if (isNaN(sal) || sal <= 0) {
      errors.salary_usd = 'USD salary must be a positive number';
    }
  }

  if (isRequired(data.currency)) {
    if (typeof data.currency !== 'string' || data.currency.trim().length !== 3) {
      errors.currency = 'Currency must be a 3-letter code';
    }
  }

  if (isRequired(data.country) && !isISO3166Country(data.country)) {
    errors.country = 'Country must be a valid ISO-3166 country name or code';
  }

  if (isRequired(data.department_id) && !isUUID(data.department_id)) {
    errors.department_id = 'Department ID must be a valid UUID';
  }

  if (isRequired(data.job_title_id) && !isUUID(data.job_title_id)) {
    errors.job_title_id = 'Job Title ID must be a valid UUID';
  }

  return Object.keys(errors).length > 0 ? errors : null;
};

/**
 * Validate employee update payload.
 * @param {object} data 
 * @returns {object|null}
 */
const validateUpdateEmployee = (data) => {
  const errors = {};

  if (!isRequired(data.changeReason)) {
    errors.changeReason = 'Change reason is required for updates';
  }

  if (data.employee_code !== undefined) {
    errors.employee_code = 'Employee code cannot be modified';
  }

  if (data.email !== undefined) {
    if (!isRequired(data.email)) {
      errors.email = 'Email is required';
    } else if (!isEmail(data.email)) {
      errors.email = 'Invalid email format';
    }
  }

  if (data.gender !== undefined) {
    if (!isRequired(data.gender)) {
      errors.gender = 'Gender is required';
    } else if (!isEnum(data.gender, GENDERS)) {
      errors.gender = `Gender must be one of: ${GENDERS.join(', ')}`;
    }
  }

  if (data.employment_type !== undefined) {
    if (!isRequired(data.employment_type)) {
      errors.employment_type = 'Employment type is required';
    } else if (!isEnum(data.employment_type, EMPLOYMENT_TYPES)) {
      errors.employment_type = `Employment type must be one of: ${EMPLOYMENT_TYPES.join(', ')}`;
    }
  }

  if (data.salary_local !== undefined) {
    if (!isRequired(data.salary_local)) {
      errors.salary_local = 'Local salary is required';
    } else {
      const sal = Number(data.salary_local);
      if (isNaN(sal) || sal <= 0) {
        errors.salary_local = 'Local salary must be a positive number';
      }
    }
  }

  if (data.salary_usd !== undefined) {
    if (!isRequired(data.salary_usd)) {
      errors.salary_usd = 'USD salary is required';
    } else {
      const sal = Number(data.salary_usd);
      if (isNaN(sal) || sal <= 0) {
        errors.salary_usd = 'USD salary must be a positive number';
      }
    }
  }

  if (data.currency !== undefined) {
    if (!isRequired(data.currency)) {
      errors.currency = 'Currency is required';
    } else if (typeof data.currency !== 'string' || data.currency.trim().length !== 3) {
      errors.currency = 'Currency must be a 3-letter code';
    }
  }

  if (data.country !== undefined) {
    if (!isRequired(data.country)) {
      errors.country = 'Country is required';
    } else if (!isISO3166Country(data.country)) {
      errors.country = 'Country must be a valid ISO-3166 country name or code';
    }
  }

  if (data.department_id !== undefined) {
    if (!isRequired(data.department_id)) {
      errors.department_id = 'Department ID is required';
    } else if (!isUUID(data.department_id)) {
      errors.department_id = 'Department ID must be a valid UUID';
    }
  }

  if (data.job_title_id !== undefined) {
    if (!isRequired(data.job_title_id)) {
      errors.job_title_id = 'Job Title ID is required';
    } else if (!isUUID(data.job_title_id)) {
      errors.job_title_id = 'Job Title ID must be a valid UUID';
    }
  }

  return Object.keys(errors).length > 0 ? errors : null;
};

module.exports = {
  validateCreateEmployee,
  validateUpdateEmployee
};
