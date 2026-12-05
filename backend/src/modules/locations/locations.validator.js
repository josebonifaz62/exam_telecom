const { body, param } = require('express-validator');

const VALID_TYPES = ['edificio', 'piso', 'oficina', 'laboratorio', 'sala_tecnica'];

const upsertLocationValidator = [
  body('name').trim().isLength({ min: 2, max: 120 }).withMessage('El nombre debe tener entre 2 y 120 caracteres.'),
  body('location_type').isIn(VALID_TYPES).withMessage('Tipo de ubicación inválido.'),
  body('building').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 100 }),
  body('floor').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 50 }),
  body('code').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 40 }),
  body('description').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 500 })
];

const updateLocationValidator = [
  param('id').isInt({ min: 1 }).withMessage('ID de ubicación inválido.'),
  ...upsertLocationValidator
];

module.exports = {
  upsertLocationValidator,
  updateLocationValidator
};
