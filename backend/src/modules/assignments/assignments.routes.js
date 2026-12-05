const express = require('express');
const { authenticate } = require('../../middlewares/auth.middleware');
const { authorizeRoles } = require('../../middlewares/role.middleware');
const { validateRequest } = require('../../middlewares/validate.middleware');
const validator = require('./assignments.validator');
const controller = require('./assignments.controller');

const router = express.Router();

router.use(authenticate);

router.get('/', controller.list);
router.post('/', authorizeRoles('Administrador', 'Técnico'), validator.createAssignmentValidator, validateRequest, controller.create);
router.patch('/:id/return', authorizeRoles('Administrador', 'Técnico'), validator.returnAssignmentValidator, validateRequest, controller.registerReturn);

module.exports = router;
