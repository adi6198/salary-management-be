const express = require('express');
const router = express.Router();
const departmentController = require('../controllers/department.controller');
const authMiddleware = require('../middleware/auth.middleware');

// Require authentication for all department operations
router.use(authMiddleware);

router.get('/', departmentController.getDepartments);

module.exports = router;
