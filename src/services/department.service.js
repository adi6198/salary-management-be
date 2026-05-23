const { Department } = require('../models');

/**
 * Get all departments with optional active filtering.
 * @param {object} query
 * @param {string|boolean} [query.is_active] - filter active status
 * @returns {Promise<Array<object>>} Departments list
 */
const getDepartments = async ({ is_active } = {}) => {
  const where = {};

  if (is_active === 'all') {
    // do not add is_active filter
  } else if (is_active === 'false' || is_active === false) {
    where.is_active = false;
  } else if (is_active === 'true' || is_active === true) {
    where.is_active = true;
  } else {
    // default to active only
    where.is_active = true;
  }

  const departments = await Department.findAll({
    where,
    order: [['name', 'ASC']]
  });

  return departments;
};

module.exports = {
  getDepartments
};
