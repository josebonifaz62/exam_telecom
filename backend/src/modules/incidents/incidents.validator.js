const { body, param } = require('express-validator');

const createIncidentValidator = [
  body('asset_id').isInt({ min: 1 }).withMessage('El equipo afectado es obligatorio.'),
  body('title').trim().isLength({ min: 4, max: 150 }).withMessage('El título debe tener entre 4 y 150 caracteres.'),
  body('priority').isIn(['baja', 'media', 'alta', 'critica']).withMessage('Prioridad inválida.'),
  body('description').trim().isLength({ min: 10, max: 2000 }).withMessage('La descripción debe tener al menos 10 caracteres.')
];

const updateIncidentValidator = [
  param('id').isInt({ min: 1 }).withMessage('ID de incidencia inválido.'),
  body('assigned_to').optional({ nullable: true }).isInt({ min: 1 }).withMessage('Técnico inválido.'),
  body('status').optional().isIn(['pendiente', 'asignada', 'en_proceso', 'resuelta']).withMessage('Estado inválido.'),
  body('solution').optional({ nullable: true, checkFalsy: true }).trim().isLength({ max: 2000 })
];

const commentValidator = [
  param('id').isInt({ min: 1 }).withMessage('ID de incidencia inválido.'),
  body('comment').trim().isLength({ min: 2, max: 1500 }).withMessage('El comentario debe tener entre 2 y 1500 caracteres.')
];

const idParamValidator = [
  param('id').isInt({ min: 1 }).withMessage('ID de incidencia inválido.')
];

module.exports = {
  createIncidentValidator,
  updateIncidentValidator,
  commentValidator,
  idParamValidator
};
