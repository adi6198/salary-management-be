const auditService = require('../services/audit.service');
const { sendSuccess } = require('../utils/apiResponse');

/**
 * Get paginated audit logs for a specific employee.
 */
const getAuditLogs = async (req, res, next) => {
  try {
    const { employeeId } = req.params;
    const { page, limit } = req.query;

    const result = await auditService.getAuditLogsForEmployee(employeeId, page, limit);

    return sendSuccess(
      res,
      result.auditLogs,
      { 
        total: result.total, 
        page: result.page, 
        limit: result.limit, 
        totalPages: result.totalPages 
      },
      200
    );
  } catch (error) {
    console.error('Error fetching audit logs', error);
    next(error);
  }
};

module.exports = {
  getAuditLogs
};
