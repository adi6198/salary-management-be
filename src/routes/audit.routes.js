const express = require('express');
const auditController = require('../controllers/audit.controller');
const authMiddleware = require('../middleware/auth.middleware');

const router = express.Router({ mergeParams: true });

router.use(authMiddleware);

// GET /api/v1/employees/:employeeId/audit-logs
router.get('/', auditController.getAuditLogs);

module.exports = router;
