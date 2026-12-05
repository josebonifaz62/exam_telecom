const { body, param } = require('express-validator');

const upsertCategoryValidator = [
  body('name').trim().isLength({ min: 2, max: 80 }).withMessage('El nombre debe tener entre 2 y 80 caracteres.'),
  body('description').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 500 })
];

const updateCategoryValidator = [
  param('id').isInt({ min: 1 }).withMessage('ID de categoría inválido.'),
  ...upsertCategoryValidator
];

module.exports = {
  upsertCategoryValidator,
  updateCategoryValidator
};
