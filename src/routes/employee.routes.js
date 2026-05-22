const express = require('express');
const router = express.Router();
const employeeController = require('../controllers/employee.controller');
const authMiddleware = require('../middleware/auth.middleware');
const validateMiddleware = require('../middleware/validate.middleware');
const { validateCreateEmployee, validateUpdateEmployee } = require('../validators/employee.validator');

// Require authentication for all employee operations
router.use(authMiddleware);

router.post('/', validateMiddleware(validateCreateEmployee), employeeController.createEmployee);
router.get('/', employeeController.getEmployees);
router.get('/:id', employeeController.getEmployeeById);
router.put('/:id', validateMiddleware(validateUpdateEmployee), employeeController.updateEmployee);

module.exports = router;
