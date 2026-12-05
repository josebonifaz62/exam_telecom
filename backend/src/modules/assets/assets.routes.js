const express = require('express');
const { authenticate } = require('../../middlewares/auth.middleware');
const { authorizeRoles } = require('../../middlewares/role.middleware');
const { validateRequest } = require('../../middlewares/validate.middleware');
const validator = require('./assets.validator');
const controller = require('./assets.controller');

const router = express.Router();

router.use(authenticate);

router.get('/', controller.list);
router.get('/:id', validator.idParamValidator, validateRequest, controller.detail);
router.post('/', authorizeRoles('Administrador', 'Técnico'), validator.upsertAssetValidator, validateRequest, controller.create);
router.put('/:id', authorizeRoles('Administrador', 'Técnico'), validator.updateAssetValidator, validateRequest, controller.update);
router.patch('/:id/decommission', authorizeRoles('Administrador', 'Técnico'), validator.decommissionValidator, validateRequest, controller.decommission);

module.exports = router;
