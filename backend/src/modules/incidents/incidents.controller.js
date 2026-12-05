const { sendSuccess, sendCreated } = require('../../utils/response');
const incidentsService = require('./incidents.service');

async function list(req, res, next) {
  try {
    const data = await incidentsService.list(req.query, req.user);
    return sendSuccess(res, data, 'Incidencias obtenidas.');
  } catch (error) {
    return next(error);
  }
}

async function detail(req, res, next) {
  try {
    const data = await incidentsService.getDetail(req.params.id, req.user);
    return sendSuccess(res, data, 'Detalle de incidencia obtenido.');
  } catch (error) {
    return next(error);
  }
}

async function create(req, res, next) {
  try {
    const item = await incidentsService.create(req.body, req.user, req.ip);
    return sendCreated(res, item, 'Incidencia registrada correctamente.');
  } catch (error) {
    return next(error);
  }
}

async function update(req, res, next) {
  try {
    const item = await incidentsService.update(req.params.id, req.body, req.user, req.ip);
    return sendSuccess(res, item, 'Incidencia actualizada correctamente.');
  } catch (error) {
    return next(error);
  }
}

async function addComment(req, res, next) {
  try {
    const item = await incidentsService.addComment(req.params.id, req.body.comment, req.user, req.ip);
    return sendCreated(res, item, 'Comentario agregado.');
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  list,
  detail,
  create,
  update,
  addComment
};
