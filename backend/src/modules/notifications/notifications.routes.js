const express = require('express');
const { param } = require('express-validator');
const { authenticate } = require('../../middlewares/auth.middleware');
const { validateRequest } = require('../../middlewares/validate.middleware');
const controller = require('./notifications.controller');

const router = express.Router();

router.use(authenticate);

router.get('/', controller.list);
router.patch('/read-all', controller.markAllRead);
router.patch(
  '/:id/read',
  [param('id').isInt({ min: 1 }).withMessage('ID de notificación inválido.')],
  validateRequest,
  controller.markRead
);

module.exports = router;
