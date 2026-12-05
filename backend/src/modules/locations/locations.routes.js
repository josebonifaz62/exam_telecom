const express = require('express');
const { authenticate } = require('../../middlewares/auth.middleware');
const { authorizeRoles } = require('../../middlewares/role.middleware');
const { validateRequest } = require('../../middlewares/validate.middleware');
const validator = require('./locations.validator');
const controller = require('./locations.controller');

const router = express.Router();

router.use(authenticate);

router.get('/', controller.list);
router.post('/', authorizeRoles('Administrador', 'Técnico'), validator.upsertLocationValidator, validateRequest, controller.create);
router.put('/:id', authorizeRoles('Administrador', 'Técnico'), validator.updateLocationValidator, validateRequest, controller.update);

module.exports = router;
