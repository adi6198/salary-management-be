const express = require('express');
const router = express.Router();
const jobTitleController = require('../controllers/jobTitle.controller');
const authMiddleware = require('../middleware/auth.middleware');

// Require authentication for all job title operations
router.use(authMiddleware);

router.get('/', jobTitleController.getJobTitles);

module.exports = router;
