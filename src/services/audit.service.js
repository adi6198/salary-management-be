const { AuditLog, User, Employee } = require('../models');

/**
 * Creates an audit log entry for an employee.
 * @param {string} employeeId 
 * @param {string} action - 'CREATED', 'UPDATED', 'DELETED'
 * @param {Array|object} changes - Array of field diffs
 * @param {string} changeReason 
 * @param {string} changedBy - User ID who made the change
 * @param {object} [transaction] - Database transaction
 */
const createAuditEntry = async (employeeId, action, changes, changeReason, changedBy, transaction = null) => {
  if (!employeeId || !action || !changedBy) {
    throw new Error('Missing required fields for audit log');
  }

  await AuditLog.create({
    employee_id: employeeId,
    action,
    change_reason: changeReason || null,
    changes,
    changed_by: changedBy
  }, { transaction });
};

/**
 * Retrieves paginated audit logs for a specific employee.
 * @param {string} employeeId 
 * @param {number} page 
 * @param {number} limit 
 */
const getAuditLogsForEmployee = async (employeeId, page = 1, limit = 10) => {
  const parsedPage = Math.max(1, parseInt(page, 10));
  const parsedLimit = Math.max(1, parseInt(limit, 10));
  const offset = (parsedPage - 1) * parsedLimit;

  const { rows, count } = await AuditLog.findAndCountAll({
    where: { employee_id: employeeId },
    limit: parsedLimit,
    offset,
    order: [['created_at', 'DESC']],
    include: [
      { model: User, as: 'changedBy', attributes: ['id', 'first_name', 'last_name', 'email'] }
    ]
  });

  return {
    auditLogs: rows,
    total: count,
    page: parsedPage,
    limit: parsedLimit,
    totalPages: Math.ceil(count / parsedLimit)
  };
};

module.exports = {
  createAuditEntry,
  getAuditLogsForEmployee
};
