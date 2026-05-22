const express = require('express');
const router = express.Router();
const authRoutes = require('./auth.routes');
const employeeRoutes = require('./employee.routes');

// Mount auth routes under /auth
router.use('/auth', authRoutes);

// Mount employee routes under /employees
router.use('/employees', employeeRoutes);

module.exports = router;
