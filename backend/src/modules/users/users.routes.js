const express = require('express');
const { authenticate } = require('../../middlewares/auth.middleware');
const { authorizeRoles } = require('../../middlewares/role.middleware');
const { validateRequest } = require('../../middlewares/validate.middleware');
const validator = require('./users.validator');
const controller = require('./users.controller');

const router = express.Router();

router.use(authenticate);

router.get('/roles', authorizeRoles('Administrador'), controller.roles);
router.get('/', authorizeRoles('Administrador', 'Técnico'), controller.list);
router.post('/', authorizeRoles('Administrador'), validator.createUserValidator, validateRequest, controller.create);
router.put('/:id', authorizeRoles('Administrador'), validator.updateUserValidator, validateRequest, controller.update);
router.patch('/:id/status', authorizeRoles('Administrador'), validator.statusValidator, validateRequest, controller.toggleStatus);
router.get('/:id/history', authorizeRoles('Administrador'), validator.idParamValidator, validateRequest, controller.history);

module.exports = router;
