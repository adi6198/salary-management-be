const express = require('express');
const router = express.Router();
const authRoutes = require('./auth.routes');
const employeeRoutes = require('./employee.routes');
const departmentRoutes = require('./department.routes');
const jobTitleRoutes = require('./jobTitle.routes');
const dashboardRoutes = require('./dashboard.routes');

// Mount auth routes under /auth
router.use('/auth', authRoutes);

// Mount employee routes under /employees
router.use('/employees', employeeRoutes);

// Mount department routes under /departments
router.use('/departments', departmentRoutes);

// Mount job title routes under /job-titles
router.use('/job-titles', jobTitleRoutes);

router.use('/dashboard', dashboardRoutes);

module.exports = router;
