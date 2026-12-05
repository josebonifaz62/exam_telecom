const express = require('express');
const { authenticate } = require('../../middlewares/auth.middleware');
const { authorizeRoles } = require('../../middlewares/role.middleware');
const { validateRequest } = require('../../middlewares/validate.middleware');
const validator = require('./maintenance.validator');
const controller = require('./maintenance.controller');

const router = express.Router();

router.use(authenticate);
router.use(authorizeRoles('Administrador', 'Técnico'));

router.get('/', controller.list);
router.post('/', validator.scheduleValidator, validateRequest, controller.schedule);
router.patch('/:id/complete', validator.completeValidator, validateRequest, controller.complete);

module.exports = router;
