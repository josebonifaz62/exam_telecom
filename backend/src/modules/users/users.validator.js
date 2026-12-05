const { body, param } = require('express-validator');

const createUserValidator = [
  body('full_name').trim().isLength({ min: 2, max: 120 }).withMessage('El nombre debe tener entre 2 y 120 caracteres.'),
  body('email').trim().isEmail().withMessage('Correo electrónico inválido.').normalizeEmail(),
  body('password').isString().isLength({ min: 8, max: 100 }).withMessage('La contraseña debe tener al menos 8 caracteres.'),
  body('role_id').isInt({ min: 1 }).withMessage('El rol es obligatorio.'),
  body('department_id').optional({ nullable: true }).isInt({ min: 1 }).withMessage('Departamento inválido.'),
  body('phone').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 30 })
];

const updateUserValidator = [
  param('id').isInt({ min: 1 }).withMessage('ID de usuario inválido.'),
  body('full_name').trim().isLength({ min: 2, max: 120 }).withMessage('El nombre debe tener entre 2 y 120 caracteres.'),
  body('email').trim().isEmail().withMessage('Correo electrónico inválido.').normalizeEmail(),
  body('password').optional({ checkFalsy: true }).isLength({ min: 8, max: 100 }).withMessage('La contraseña debe tener al menos 8 caracteres.'),
  body('role_id').isInt({ min: 1 }).withMessage('El rol es obligatorio.'),
  body('department_id').optional({ nullable: true }).isInt({ min: 1 }).withMessage('Departamento inválido.'),
  body('phone').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 30 })
];

const statusValidator = [
  param('id').isInt({ min: 1 }).withMessage('ID de usuario inválido.'),
  body('is_active').isBoolean().withMessage('El campo is_active debe ser booleano.')
];

const idParamValidator = [
  param('id').isInt({ min: 1 }).withMessage('ID de usuario inválido.')
];

module.exports = {
  createUserValidator,
  updateUserValidator,
  statusValidator,
  idParamValidator
};
