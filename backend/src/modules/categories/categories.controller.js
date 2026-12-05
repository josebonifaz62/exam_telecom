const { sendSuccess, sendCreated } = require('../../utils/response');
const catService = require('./categories.service');

async function list(req, res, next) {
  try {
    const data = await catService.list();
    return sendSuccess(res, data, 'Categorías obtenidas.');
  } catch (error) {
    return next(error);
  }
}

async function create(req, res, next) {
  try {
    const item = await catService.create(req.body, req.user, req.ip);
    return sendCreated(res, item, 'Categoría creada correctamente.');
  } catch (error) {
    return next(error);
  }
}

async function update(req, res, next) {
  try {
    const item = await catService.update(req.params.id, req.body, req.user, req.ip);
    return sendSuccess(res, item, 'Categoría actualizada correctamente.');
  } catch (error) {
    return next(error);
  }
}

module.exports = { list, create, update };
