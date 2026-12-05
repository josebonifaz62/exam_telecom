const { sendSuccess, sendCreated } = require('../../utils/response');
const assetsService = require('./assets.service');

async function list(req, res, next) {
  try {
    const data = await assetsService.list(req.query, req.user);
    return sendSuccess(res, data, 'Inventario obtenido.');
  } catch (error) {
    return next(error);
  }
}

async function detail(req, res, next) {
  try {
    const data = await assetsService.getDetail(req.params.id, req.user);
    return sendSuccess(res, data, 'Detalle de equipo obtenido.');
  } catch (error) {
    return next(error);
  }
}

async function create(req, res, next) {
  try {
    const item = await assetsService.create(req.body, req.user, req.ip);
    return sendCreated(res, item, 'Equipo registrado correctamente.');
  } catch (error) {
    return next(error);
  }
}

async function update(req, res, next) {
  try {
    const item = await assetsService.update(req.params.id, req.body, req.user, req.ip);
    return sendSuccess(res, item, 'Equipo actualizado correctamente.');
  } catch (error) {
    return next(error);
  }
}

async function decommission(req, res, next) {
  try {
    const item = await assetsService.decommission(req.params.id, req.body.reason, req.user, req.ip);
    return sendSuccess(res, item, 'Equipo dado de baja correctamente.');
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  list,
  detail,
  create,
  update,
  decommission
};
