const { body, param } = require('express-validator');

const createAssignmentValidator = [
  body('asset_id').isInt({ min: 1 }).withMessage('El equipo es obligatorio.'),
  body('user_id').isInt({ min: 1 }).withMessage('El usuario receptor es obligatorio.'),
  body('assigned_at').optional({ nullable: true, checkFalsy: true }).isISO8601().withMessage('Fecha de asignación inválida.'),
  body('notes').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 1000 })
];

const returnAssignmentValidator = [
  param('id').isInt({ min: 1 }).withMessage('ID de asignación inválido.'),
  body('resulting_status')
    .optional()
    .isIn(['disponible', 'mantenimiento', 'fuera_servicio'])
    .withMessage('Estado resultante inválido.'),
  body('return_notes').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 1000 })
];

module.exports = {
  createAssignmentValidator,
  returnAssignmentValidator
};
