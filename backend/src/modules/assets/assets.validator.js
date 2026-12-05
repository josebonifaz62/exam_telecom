const { body, param } = require('express-validator');

const VALID_STATUSES = ['disponible', 'asignado', 'mantenimiento', 'fuera_servicio'];

const upsertAssetValidator = [
  body('name').trim().isLength({ min: 2, max: 150 }).withMessage('El nombre debe tener entre 2 y 150 caracteres.'),
  body('asset_code').trim().isLength({ min: 2, max: 60 }).withMessage('El código patrimonial es obligatorio.'),
  body('serial_number').trim().isLength({ min: 2, max: 100 }).withMessage('El número de serie es obligatorio.'),
  body('category_id').isInt({ min: 1 }).withMessage('La categoría es obligatoria.'),
  body('brand').trim().isLength({ min: 1, max: 80 }).withMessage('La marca es obligatoria.'),
  body('model').trim().isLength({ min: 1, max: 100 }).withMessage('El modelo es obligatorio.'),
  body('location_id').isInt({ min: 1 }).withMessage('La ubicación es obligatoria.'),
  body('status').optional().isIn(VALID_STATUSES).withMessage('Estado de equipo inválido.'),
  body('purchase_date').optional({ nullable: true, checkFalsy: true }).isISO8601().withMessage('Fecha de compra inválida.'),
  body('purchase_price').optional({ nullable: true }).isFloat({ min: 0 }).withMessage('El precio debe ser mayor o igual a 0.'),
  body('notes').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 2000 })
];

const updateAssetValidator = [
  param('id').isInt({ min: 1 }).withMessage('ID de equipo inválido.'),
  ...upsertAssetValidator
];

const idParamValidator = [
  param('id').isInt({ min: 1 }).withMessage('ID de equipo inválido.')
];

const decommissionValidator = [
  param('id').isInt({ min: 1 }).withMessage('ID de equipo inválido.'),
  body('reason').trim().isLength({ min: 5, max: 500 }).withMessage('El motivo de baja debe tener al menos 5 caracteres.')
];

module.exports = {
  upsertAssetValidator,
  updateAssetValidator,
  idParamValidator,
  decommissionValidator
};
