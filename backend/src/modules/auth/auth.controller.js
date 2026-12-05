const { sendSuccess } = require('../../utils/response');
const authService = require('./auth.service');

async function login(req, res, next) {
  try {
    const result = await authService.login({
      email: req.body.email,
      password: req.body.password,
      ipAddress: req.ip
    });
    return sendSuccess(res, result, 'Inicio de sesión exitoso.');
  } catch (error) {
    return next(error);
  }
}

async function logout(req, res, next) {
  try {
    await authService.logout({ user: req.user, ipAddress: req.ip });
    return sendSuccess(res, null, 'Sesión cerrada correctamente.');
  } catch (error) {
    return next(error);
  }
}

async function me(req, res, next) {
  try {
    const user = await authService.getProfile(req.user.id);
    return sendSuccess(res, { user }, 'Perfil autenticado.');
  } catch (error) {
    return next(error);
  }
}

async function updateProfile(req, res, next) {
  try {
    const user = await authService.updateProfile(req.user.id, req.body, req.ip);
    return sendSuccess(res, { user }, 'Perfil actualizado.');
  } catch (error) {
    return next(error);
  }
}

async function changePassword(req, res, next) {
  try {
    await authService.changePassword(req.user.id, req.body, req.ip);
    return sendSuccess(res, null, 'Contraseña actualizada correctamente.');
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  login,
  logout,
  me,
  updateProfile,
  changePassword
};
