const { body, param } = require('express-validator');

const scheduleValidator = [
  body('asset_id').isInt({ min: 1 }).withMessage('El equipo es obligatorio.'),
  body('technician_id').isInt({ min: 1 }).withMessage('El técnico responsable es obligatorio.'),
  body('maintenance_type').isIn(['preventivo', 'correctivo']).withMessage('Tipo de mantenimiento inválido.'),
  body('scheduled_date').isISO8601().withMessage('Fecha programada inválida.'),
  body('description').trim().isLength({ min: 5, max: 1500 }).withMessage('La descripción debe tener al menos 5 caracteres.')
];

const completeValidator = [
  param('id').isInt({ min: 1 }).withMessage('ID de mantenimiento inválido.'),
  body('work_performed').trim().isLength({ min: 5, max: 2000 }).withMessage('Detalla los trabajos realizados.'),
  body('cost').isFloat({ min: 0 }).withMessage('El costo debe ser mayor o igual a 0.'),
  body('resulting_asset_status')
    .optional()
    .isIn(['disponible', 'asignado', 'fuera_servicio'])
    .withMessage('Estado resultante del equipo inválido.')
];

module.exports = {
  scheduleValidator,
  completeValidator
};
