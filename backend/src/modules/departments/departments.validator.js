const { body, param } = require('express-validator');

const upsertDepartmentValidator = [
  body('name').trim().isLength({ min: 2, max: 100 }).withMessage('El nombre debe tener entre 2 y 100 caracteres.'),
  body('code').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 20 }),
  body('description').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 500 })
];

const updateDepartmentValidator = [
  param('id').isInt({ min: 1 }).withMessage('ID de departamento inválido.'),
  ...upsertDepartmentValidator
];

module.exports = {
  upsertDepartmentValidator,
  updateDepartmentValidator
};
