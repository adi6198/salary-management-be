const employeeService = require('../services/employee.service');
const { sendSuccess } = require('../utils/apiResponse');

/**
 * Create a new employee.
 */
const createEmployee = async (req, res, next) => {
  try {
    const employee = await employeeService.createEmployee(req.body, req.user.id);
    return sendSuccess(res, employee, null, 201);
  } catch (error) {
    console.error('Error in creating employee', error);
    next(error);
  }
};

/**
 * Get all employees with pagination, filtering, and sorting.
 */
const getEmployees = async (req, res, next) => {
  try {
    const { employees, total, page, limit, totalPages } = await employeeService.getEmployees(req.query);
    return sendSuccess(
      res,
      employees,
      { total, page, limit, totalPages },
      200
    );
  } catch (error) {
    console.error('Error in fetching employees', error);
    next(error);
  }
};

/**
 * Get a single employee by ID.
 */
const getEmployeeById = async (req, res, next) => {
  try {
    const employee = await employeeService.getEmployeeById(req.params.id);
    return sendSuccess(res, employee, null, 200);
  } catch (error) {
    console.error('Error in fetching employee by id', error);
    next(error);
  }
};

/**
 * Update employee details.
 */
const updateEmployee = async (req, res, next) => {
  try {
    const employee = await employeeService.updateEmployee(req.params.id, req.body, req.user.id);
    return sendSuccess(res, employee, null, 200);
  } catch (error) {
    console.error('Error in updating employee by id', error);
    next(error);
  }
};

/**
 * Soft-delete an employee.
 */
const deleteEmployee = async (req, res, next) => {
  try {
    await employeeService.deleteEmployee(req.params.id, req.body, req.user.id);
    return sendSuccess(res, { message: 'Employee successfully deleted' }, null, 200);
  } catch (error) {
    console.error('Error in deleting employee', error);
    next(error);
  }
};

module.exports = {
  createEmployee,
  getEmployees,
  getEmployeeById,
  updateEmployee,
  deleteEmployee
};
