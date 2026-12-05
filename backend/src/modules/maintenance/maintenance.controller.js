const { sendSuccess, sendCreated } = require('../../utils/response');
const maintService = require('./maintenance.service');

async function list(req, res, next) {
  try {
    const data = await maintService.list(req.query);
    return sendSuccess(res, data, 'Mantenimientos obtenidos.');
  } catch (error) {
    return next(error);
  }
}

async function schedule(req, res, next) {
  try {
    const item = await maintService.schedule(req.body, req.user, req.ip);
    return sendCreated(res, item, 'Mantenimiento programado correctamente.');
  } catch (error) {
    return next(error);
  }
}

async function complete(req, res, next) {
  try {
    const item = await maintService.complete(req.params.id, req.body, req.user, req.ip);
    return sendSuccess(res, item, 'Mantenimiento marcado como completado.');
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  list,
  schedule,
  complete
};
