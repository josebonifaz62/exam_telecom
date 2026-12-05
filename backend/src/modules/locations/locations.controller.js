const { sendSuccess, sendCreated } = require('../../utils/response');
const locService = require('./locations.service');

async function list(req, res, next) {
  try {
    const data = await locService.list();
    return sendSuccess(res, data, 'Ubicaciones obtenidas.');
  } catch (error) {
    return next(error);
  }
}

async function create(req, res, next) {
  try {
    const item = await locService.create(req.body, req.user, req.ip);
    return sendCreated(res, item, 'Ubicación creada correctamente.');
  } catch (error) {
    return next(error);
  }
}

async function update(req, res, next) {
  try {
    const item = await locService.update(req.params.id, req.body, req.user, req.ip);
    return sendSuccess(res, item, 'Ubicación actualizada correctamente.');
  } catch (error) {
    return next(error);
  }
}

module.exports = { list, create, update };
