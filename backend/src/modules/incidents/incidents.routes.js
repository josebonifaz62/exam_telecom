const express = require('express');
const { authenticate } = require('../../middlewares/auth.middleware');
const { authorizeRoles } = require('../../middlewares/role.middleware');
const { validateRequest } = require('../../middlewares/validate.middleware');
const validator = require('./incidents.validator');
const controller = require('./incidents.controller');

const router = express.Router();

router.use(authenticate);

router.get('/', controller.list);
router.get('/:id', validator.idParamValidator, validateRequest, controller.detail);
router.post('/', validator.createIncidentValidator, validateRequest, controller.create);
router.patch('/:id', authorizeRoles('Administrador', 'Técnico'), validator.updateIncidentValidator, validateRequest, controller.update);
router.post('/:id/comments', validator.commentValidator, validateRequest, controller.addComment);

module.exports = router;
