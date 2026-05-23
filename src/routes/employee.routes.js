const express = require('express');
const router = express.Router();
const employeeController = require('../controllers/employee.controller');
const authMiddleware = require('../middleware/auth.middleware');
const validateMiddleware = require('../middleware/validate.middleware');
const { validateCreateEmployee, validateUpdateEmployee, validateDeleteEmployee } = require('../validators/employee.validator');
const auditRoutes = require('./audit.routes');

// Require authentication for all employee operations
router.use(authMiddleware);

router.post('/', validateMiddleware(validateCreateEmployee), employeeController.createEmployee);
router.get('/', employeeController.getEmployees);
router.get('/:id', employeeController.getEmployeeById);
router.put('/:id', validateMiddleware(validateUpdateEmployee), employeeController.updateEmployee);
router.delete('/:id', validateMiddleware(validateDeleteEmployee), employeeController.deleteEmployee);

// Mount audit logs
router.use('/:employeeId/audit-logs', auditRoutes);

module.exports = router;
