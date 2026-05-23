const express = require('express');
const router = express.Router();
const authController = require('../controllers/auth.controller');
const authMiddleware = require('../middleware/auth.middleware');
const validateMiddleware = require('../middleware/validate.middleware');
const validateLogin = require('../validators/auth.validator');

router.post('/login', validateMiddleware(validateLogin), authController.login);
router.get('/me', authMiddleware, authController.me);

module.exports = router;
