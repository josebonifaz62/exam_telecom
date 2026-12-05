const { sendSuccess } = require('../../utils/response');
const auditService = require('./audit.service');

async function list(req, res, next) {
  try {
    const data = await auditService.list(req.query);
    return sendSuccess(res, data, 'Registros de auditoría obtenidos.');
  } catch (error) {
    return next(error);
  }
}

module.exports = { list };
