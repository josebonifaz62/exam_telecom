const express = require('express');
const { authenticate } = require('../../middlewares/auth.middleware');
const { authorizeRoles } = require('../../middlewares/role.middleware');
const controller = require('./reports.controller');

const router = express.Router();

router.use(authenticate);
router.use(authorizeRoles('Administrador', 'Técnico'));

router.get('/', controller.getReport);
router.get('/export', controller.exportReport);

module.exports = router;
