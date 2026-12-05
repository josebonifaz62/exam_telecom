const express = require('express');
const { authenticate } = require('../../middlewares/auth.middleware');
const { authorizeRoles } = require('../../middlewares/role.middleware');
const { validateRequest } = require('../../middlewares/validate.middleware');
const validator = require('./categories.validator');
const controller = require('./categories.controller');

const router = express.Router();

router.use(authenticate);

router.get('/', controller.list);
router.post('/', authorizeRoles('Administrador', 'Técnico'), validator.upsertCategoryValidator, validateRequest, controller.create);
router.put('/:id', authorizeRoles('Administrador', 'Técnico'), validator.updateCategoryValidator, validateRequest, controller.update);

module.exports = router;
