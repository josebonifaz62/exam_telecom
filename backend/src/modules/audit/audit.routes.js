const express = require('express');
const { authenticate } = require('../../middlewares/auth.middleware');
const { authorizeRoles } = require('../../middlewares/role.middleware');
const controller = require('./audit.controller');

const router = express.Router();

router.use(authenticate);
router.use(authorizeRoles('Administrador'));

router.get('/', controller.list);

module.exports = router;
