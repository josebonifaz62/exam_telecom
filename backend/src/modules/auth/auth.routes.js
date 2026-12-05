const express = require('express');
const { authenticate } = require('../../middlewares/auth.middleware');
const { authLimiter } = require('../../middlewares/rateLimit.middleware');
const { validateRequest } = require('../../middlewares/validate.middleware');
const validator = require('./auth.validator');
const controller = require('./auth.controller');

const router = express.Router();

router.post('/login', authLimiter, validator.loginValidator, validateRequest, controller.login);
router.post('/logout', authenticate, controller.logout);
router.get('/me', authenticate, controller.me);
router.put('/profile', authenticate, validator.updateProfileValidator, validateRequest, controller.updateProfile);
router.put('/password', authenticate, validator.changePasswordValidator, validateRequest, controller.changePassword);

module.exports = router;
