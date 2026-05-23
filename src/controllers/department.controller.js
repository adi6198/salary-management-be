const departmentService = require('../services/department.service');
const { sendSuccess } = require('../utils/apiResponse');

/**
 * Get all departments with optional filtering.
 */
const getDepartments = async (req, res, next) => {
  try {
    const departments = await departmentService.getDepartments(req.query);
    return sendSuccess(res, departments, null, 200);
  } catch (error) {
    console.error('Error in fetching departments', error);
    next(error);
  }
};

module.exports = {
  getDepartments
};
