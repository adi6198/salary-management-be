const { Op } = require('sequelize');
const { Employee, Department, JobTitle, sequelize } = require('../models');
const generateNextEmployeeCode = require('../utils/employeeCodeGenerator');
const NotFoundError = require('../errors/NotFoundError');
const ValidationError = require('../errors/ValidationError');
const diffCalculator = require('../utils/diffCalculator');
const auditService = require('./audit.service');

/**
 * Helper to validate department and job title existence.
 */
const validateAssociationsExist = async (data, transaction, excludeEmployeeId = null) => {
  const promises = {};

  if (data.department_id) {
    promises.department = Department.findOne({
      where: {
        id: data.department_id,
        is_active: true,
      },
      attributes: ['id'],
      transaction,
    });
  }

  if (data.email) {
    const whereClause = { email: data.email };
    if (excludeEmployeeId) {
      whereClause.id = { [Op.ne]: excludeEmployeeId };
    }
    promises.employee = Employee.findOne({ where: whereClause, attributes: ['id'], transaction });
  }

  if (data.job_title_id) {
    promises.jobTitle = JobTitle.findOne({
      where: {
        id: data.job_title_id,
        is_active: true,
      },
      attributes: ['id'],
      transaction,
    });
  }

  const keys = Object.keys(promises);
  if (keys.length > 0) {
    const results = await Promise.all(Object.values(promises));
    const resolved = {};
    keys.forEach((key, idx) => {
      resolved[key] = results[idx];
    });

    if (data.department_id && !resolved.department) {
      throw new NotFoundError('Department not found');
    }
    if (data.job_title_id && !resolved.jobTitle) {
      throw new NotFoundError('Job Title not found');
    }
    if (data.email && resolved.employee) {
      throw new ValidationError('Employee already exists with the provided email address');
    }
  }
};

/**
 * Create a new employee.
 * @param {object} data 
 * @param {string} userId - ID of the user performing the creation
 * @returns {Promise<object>} Created employee
 */
const createEmployee = async (data, userId) => {
  return sequelize.transaction(async (transaction) => {
    await validateAssociationsExist(data, transaction);

    const employeeCode = await generateNextEmployeeCode(Employee, transaction);
    
    const employeeData = {
      ...data,
      employee_code: employeeCode,
      is_active: data.is_active !== undefined ? data.is_active : true
    };

    const employee = await Employee.create(employeeData, { transaction });

    // Generate CREATED diff
    const changes = diffCalculator(null, employee.toJSON(), 'CREATED');

    // Write audit log
    await auditService.createAuditEntry(
      employee.id,
      'CREATED',
      changes,
      data.change_reason || 'Initial employee creation',
      userId,
      transaction
    );

    return employee;
  });
};

/**
 * List employees with filters, sorting, and pagination.
 * @param {object} params 
 * @returns {Promise<object>} Paginated list of employees
 */
const getEmployees = async ({
  page = 1,
  limit = 10,
  search,
  department_id,
  job_title_id,
  country,
  gender,
  employment_type,
  is_active,
  sort = 'created_at',
  order = 'ASC'
}) => {
  const parsedPage = Math.max(1, parseInt(page, 10));
  const parsedLimit = Math.max(1, parseInt(limit, 10));
  const offset = (parsedPage - 1) * parsedLimit;

  const where = {};

  // Default is_active filter is true unless explicitly 'all' or false
  if (is_active === 'all') {
    // do not add is_active filter
  } else if (is_active === 'false' || is_active === false) {
    where.is_active = false;
  } else if (is_active === 'true' || is_active === true) {
    where.is_active = true;
  } else {
    where.is_active = true; // default
  }

  // Add exact filters if present
  if (department_id) where.department_id = department_id;
  if (job_title_id) where.job_title_id = job_title_id;
  if (country) where.country = country;
  if (gender) where.gender = gender;
  if (employment_type) where.employment_type = employment_type;

  // Add search filter (first_name, last_name, email, employee_code)
  if (search && search.trim() !== '') {
    const searchPattern = `%${search.trim()}%`;
    where[Op.or] = [
      { first_name: { [Op.iLike]: searchPattern } },
      { last_name: { [Op.iLike]: searchPattern } },
      { email: { [Op.iLike]: searchPattern } },
      { employee_code: { [Op.iLike]: searchPattern } }
    ];
  }

  // Map sort fields to database attributes
  let orderClause = [];
  const normalizedOrder = String(order).toUpperCase() === 'DESC' ? 'DESC' : 'ASC';

  switch (sort) {
    case 'name':
      orderClause = [
        ['first_name', normalizedOrder],
        ['last_name', normalizedOrder]
      ];
      break;
    case 'hire_date':
      orderClause = [['hire_date', normalizedOrder]];
      break;
    case 'department':
      orderClause = [[{ model: Department, as: 'department' }, 'name', normalizedOrder]];
      break;
    case 'salary':
      orderClause = [['salary_local', normalizedOrder]];
      break;
    default:
      orderClause = [[sort, normalizedOrder]];
      break;
  }

  const { rows, count } = await Employee.findAndCountAll({
    where,
    limit: parsedLimit,
    offset,
    order: orderClause,
    include: [
      { model: Department, as: 'department', attributes: ['id', 'name'] },
      { model: JobTitle, as: 'jobTitle', attributes: ['id', 'name'] }
    ]
  });

  return {
    employees: rows,
    total: count,
    page: parsedPage,
    limit: parsedLimit,
    totalPages: Math.ceil(count / parsedLimit)
  };
};

/**
 * Get employee by ID.
 * @param {string} id 
 * @returns {Promise<object>} Employee
 */
const getEmployeeById = async (id) => {
  const employee = await Employee.findByPk(id, {
    include: [
      { model: Department, as: 'department', attributes: ['id', 'name'] },
      { model: JobTitle, as: 'jobTitle', attributes: ['id', 'name'] }
    ]
  });

  if (!employee) {
    throw new NotFoundError('Employee not found');
  }

  return employee;
};

/**
 * Update an existing employee.
 * @param {string} id 
 * @param {object} data 
 * @param {string} userId - ID of the user performing the update
 * @returns {Promise<object>} Updated employee
 */
const updateEmployee = async (id, data, userId) => {
  return sequelize.transaction(async (transaction) => {
    const employee = await Employee.findByPk(id, { transaction });
    if (!employee) {
      throw new NotFoundError('Employee not found');
    }

    if (!employee.is_active && data.is_active) {
      data.deactivated_on = null;
      data.deactivation_reason = null;
    }

    await validateAssociationsExist(data, transaction, id);

    // Snapshot old state
    const oldSnapshot = employee.toJSON();

    // Exclude fields that cannot be updated directly
    const { employee_code, email, change_reason, ...updatableData } = data;

    await employee.update(updatableData, { transaction });

    // Snapshot new state and calculate diffs
    const newSnapshot = employee.toJSON();
    const changes = diffCalculator(oldSnapshot, newSnapshot, 'UPDATED');

    if (changes.length > 0) {
      // Write audit log
      await auditService.createAuditEntry(
        employee.id,
        'UPDATED',
        changes,
        change_reason || 'Employee record updated',
        userId,
        transaction
      );
    }

    return employee;
  });
};

/**
 * Soft-delete an employee.
 * @param {string} id 
 * @param {object} deletePayload 
 * @param {string} userId - ID of the user performing the deletion
 * @returns {Promise<void>}
 */
const deleteEmployee = async (id, { change_reason, deactivation_reason, deactivated_on }, userId) => {
  return sequelize.transaction(async (transaction) => {
    const employee = await Employee.findByPk(id, { transaction });
    if (!employee) {
      throw new NotFoundError('Employee not found');
    }

    if (!employee.is_active) {
      throw new ValidationError('Employee is already deactivated');
    }

    const oldSnapshot = employee.toJSON();

    await employee.update({
      is_active: false,
      deactivation_reason: deactivation_reason,
      deactivated_on: deactivated_on
    }, { transaction });

    const newSnapshot = employee.toJSON();
    const changes = diffCalculator(oldSnapshot, newSnapshot, 'DELETED');

    await auditService.createAuditEntry(
      employee.id,
      'DELETED',
      changes,
      change_reason,
      userId,
      transaction
    );
  });
};

module.exports = {
  createEmployee,
  getEmployees,
  getEmployeeById,
  updateEmployee,
  deleteEmployee
};
