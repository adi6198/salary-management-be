/**
 * Generates the next sequential employee code (e.g. EMP-1, EMP-2, EMP-10000).
 * @param {object} EmployeeModel - The Sequelize Employee model
 * @param {object} [transaction] - Optional database transaction
 * @returns {Promise<string>} Next employee code
 */
async function generateNextEmployeeCode(EmployeeModel, transaction = null) {
  // To correctly find the maximum numeric employee code suffix (e.g. 10000 > 9999),
  // we order by code length first, and then descending by the code itself.
  // This is safe since the prefix 'EMP-' has a fixed length.
  const lastEmployee = await EmployeeModel.findOne({
    attributes: ['employee_code'],
    order: [
      [EmployeeModel.sequelize.fn('LENGTH', EmployeeModel.sequelize.col('employee_code')), 'DESC'],
      ['employee_code', 'DESC']
    ],
    lock: transaction ? transaction.LOCK.UPDATE : false,
    transaction
  });

  if (!lastEmployee || !lastEmployee.employee_code) {
    return 'EMP-1';
  }

  const code = lastEmployee.employee_code;
  const match = code.match(/^EMP-(\d+)$/);
  if (!match) {
    return 'EMP-1';
  }

  const nextNum = parseInt(match[1], 10) + 1;
  return `EMP-${nextNum}`;
}

module.exports = generateNextEmployeeCode;
