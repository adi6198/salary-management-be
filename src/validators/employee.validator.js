const {
  isRequired,
  isEmail,
  isEnum,
  isISO3166Country,
  isUUID
} = require('./common.validator');
const { GENDERS, EMPLOYMENT_TYPES } = require('../utils/constants');

/**
 * Common field validation logic for employees.
 * @param {object} data
 * @param {boolean} isUpdate
 * @returns {object|null}
 */
const validateEmployeeFields = (data, isUpdate = false) => {
  const errors = {};

  if (isUpdate) {
    if (!isRequired(data.changeReason)) {
      errors.changeReason = 'Change reason is required for updates';
    }
    if (data.email !== undefined) {
      errors.email = 'Email cannot be modified';
    }
    if (data.employee_code !== undefined) {
      errors.employee_code = 'Employee code cannot be modified';
    }
  }

  const fields = [
    { field: 'first_name', name: 'First name', required: true },
    { field: 'last_name', name: 'Last name', required: true },
    { field: 'phone', name: 'Phone', required: true },
    { field: 'date_of_birth', name: 'Date of birth', required: true },
    { field: 'hire_date', name: 'Hire date', required: true },
    { field: 'city', name: 'City', required: true },
    {
      field: 'gender',
      name: 'Gender',
      required: true,
      validate: (val) => isEnum(val, GENDERS),
      message: `Gender must be one of: ${GENDERS.join(', ')}`
    },
    {
      field: 'employment_type',
      name: 'Employment type',
      required: true,
      validate: (val) => isEnum(val, EMPLOYMENT_TYPES),
      message: `Employment type must be one of: ${EMPLOYMENT_TYPES.join(', ')}`
    },
    {
      field: 'salary_local',
      name: 'Local salary',
      required: true,
      validate: (val) => {
        const sal = Number(val);
        return !isNaN(sal) && sal > 0;
      },
      message: 'Local salary must be a positive number'
    },
    {
      field: 'salary_usd',
      name: 'USD salary',
      required: true,
      validate: (val) => {
        const sal = Number(val);
        return !isNaN(sal) && sal > 0;
      },
      message: 'USD salary must be a positive number'
    },
    {
      field: 'currency',
      name: 'Currency',
      required: true,
      validate: (val) => typeof val === 'string' && val.trim().length === 3,
      message: 'Currency must be a 3-letter code'
    },
    {
      field: 'country',
      name: 'Country',
      required: true,
      validate: isISO3166Country,
      message: 'Country must be a valid ISO-3166 country name or code'
    },
    {
      field: 'department_id',
      name: 'Department ID',
      required: true,
      validate: isUUID,
      message: 'Department ID must be a valid UUID'
    },
    {
      field: 'job_title_id',
      name: 'Job Title ID',
      required: true,
      validate: isUUID,
      message: 'Job Title ID must be a valid UUID'
    }
  ];

  if (!isUpdate) {
    fields.push({
      field: 'email',
      name: 'Email',
      required: true,
      validate: isEmail,
      message: 'Invalid email format'
    });
  }

  for (const { field, name, required, validate, message } of fields) {
    const val = data[field];
    if (isUpdate) {
      if (val !== undefined) {
        if (required && !isRequired(val)) {
          errors[field] = `${name} is required`;
        } else if (validate && !validate(val)) {
          errors[field] = message;
        }
      }
    } else {
      if (required && !isRequired(val)) {
        errors[field] = `${name} is required`;
      } else if (validate && isRequired(val) && !validate(val)) {
        errors[field] = message;
      }
    }
  }

  return Object.keys(errors).length > 0 ? errors : null;
};

/**
 * Validate employee creation payload.
 * @param {object} data
 * @returns {object|null}
 */
const validateCreateEmployee = (data) => {
  return validateEmployeeFields(data, false);
};

/**
 * Validate employee update payload.
 * @param {object} data
 * @returns {object|null}
 */
const validateUpdateEmployee = (data) => {
  return validateEmployeeFields(data, true);
};

module.exports = {
  validateCreateEmployee,
  validateUpdateEmployee
};
