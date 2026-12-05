const { sendSuccess } = require('../../utils/response');
const dashboardRepo = require('./dashboard.repository');

async function summary(req, res, next) {
  try {
    const data = await dashboardRepo.getSummary(req.user);
    return sendSuccess(res, data, 'Resumen del dashboard obtenido.');
  } catch (error) {
    return next(error);
  }
}

module.exports = { summary };
