const express = require('express');
const { authenticate } = require('../../middlewares/auth.middleware');
const { authorizeRoles } = require('../../middlewares/role.middleware');
const { validateRequest } = require('../../middlewares/validate.middleware');
const validator = require('./departments.validator');
const controller = require('./departments.controller');

const router = express.Router();

router.use(authenticate);

router.get('/', authorizeRoles('Administrador', 'Técnico'), controller.list);
router.post('/', authorizeRoles('Administrador'), validator.upsertDepartmentValidator, validateRequest, controller.create);
router.put('/:id', authorizeRoles('Administrador'), validator.updateDepartmentValidator, validateRequest, controller.update);

module.exports = router;
