const { sendSuccess, sendCreated } = require('../../utils/response');
const deptService = require('./departments.service');

async function list(req, res, next) {
  try {
    const data = await deptService.list();
    return sendSuccess(res, data, 'Departamentos obtenidos.');
  } catch (error) {
    return next(error);
  }
}

async function create(req, res, next) {
  try {
    const item = await deptService.create(req.body, req.user, req.ip);
    return sendCreated(res, item, 'Departamento creado correctamente.');
  } catch (error) {
    return next(error);
  }
}

async function update(req, res, next) {
  try {
    const item = await deptService.update(req.params.id, req.body, req.user, req.ip);
    return sendSuccess(res, item, 'Departamento actualizado correctamente.');
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  list,
  create,
  update
};
