const express = require('express');
const dashboardController = require('../controllers/dashboard.controller');
const authMiddleware = require('../middleware/auth.middleware');

const router = express.Router({ mergeParams: true });

router.use(authMiddleware);

// GET /api/v1/employees/:employeeId/audit-logs
router.get('/salary/average-by-department', dashboardController.averageSalaryByDepartment);
router.get('/salary/average-by-department-country', dashboardController.averageSalaryByDepartmentCountry);
router.get('/salary/average-by-job-title', dashboardController.averageSalaryByJobTitle);
router.get('/salary/average-by-job-title-country', dashboardController.averageSalaryByJobTitleCountry);
router.get('/salary/summary', dashboardController.salarySummaryByCountry);


module.exports = router;
