const { sendSuccess, sendCreated } = require('../../utils/response');
const assignService = require('./assignments.service');

async function list(req, res, next) {
  try {
    const data = await assignService.list(req.query, req.user);
    return sendSuccess(res, data, 'Asignaciones obtenidas.');
  } catch (error) {
    return next(error);
  }
}

async function create(req, res, next) {
  try {
    const item = await assignService.createAssignment(req.body, req.user, req.ip);
    return sendCreated(res, item, 'Equipo asignado correctamente.');
  } catch (error) {
    return next(error);
  }
}

async function registerReturn(req, res, next) {
  try {
    const item = await assignService.returnAssignment(req.params.id, req.body, req.user, req.ip);
    return sendSuccess(res, item, 'Devolución registrada correctamente.');
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  list,
  create,
  registerReturn
};
