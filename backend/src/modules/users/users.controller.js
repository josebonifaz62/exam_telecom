const { sendSuccess, sendCreated } = require('../../utils/response');
const usersService = require('./users.service');

async function roles(req, res, next) {
  try {
    const data = await usersService.getRoles();
    return sendSuccess(res, data, 'Roles obtenidos.');
  } catch (error) {
    return next(error);
  }
}

async function list(req, res, next) {
  try {
    const data = await usersService.listUsers(req.query);
    return sendSuccess(res, data, 'Usuarios obtenidos.');
  } catch (error) {
    return next(error);
  }
}

async function create(req, res, next) {
  try {
    const user = await usersService.createUser(req.body, req.user, req.ip);
    return sendCreated(res, { user }, 'Usuario creado correctamente.');
  } catch (error) {
    return next(error);
  }
}

async function update(req, res, next) {
  try {
    const user = await usersService.updateUser(req.params.id, req.body, req.user, req.ip);
    return sendSuccess(res, { user }, 'Usuario actualizado correctamente.');
  } catch (error) {
    return next(error);
  }
}

async function toggleStatus(req, res, next) {
  try {
    const user = await usersService.toggleUserStatus(req.params.id, req.body.is_active, req.user, req.ip);
    return sendSuccess(res, { user }, 'Estado de cuenta actualizado.');
  } catch (error) {
    return next(error);
  }
}

async function history(req, res, next) {
  try {
    const data = await usersService.getUserHistory(req.params.id);
    return sendSuccess(res, data, 'Historial del usuario obtenido.');
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  roles,
  list,
  create,
  update,
  toggleStatus,
  history
};
