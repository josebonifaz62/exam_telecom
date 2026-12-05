const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const env = require('../../config/env');
const AppError = require('../../utils/AppError');
const { logAudit } = require('../../utils/auditLogger');
const authRepo = require('./auth.repository');

function sanitizeUser(user) {
  return {
    id: user.id,
    full_name: user.full_name,
    email: user.email,
    phone: user.phone,
    role_id: user.role_id,
    role: user.role_name,
    role_name: user.role_name,
    department_id: user.department_id,
    department_name: user.department_name
  };
}

async function login({ email, password, ipAddress }) {
  const user = await authRepo.findUserByEmail(email);
  if (!user) {
    throw new AppError('Credenciales inválidas.', 401, 'INVALID_CREDENTIALS');
  }
  if (!user.is_active) {
    throw new AppError('Esta cuenta está desactivada. Contacta al administrador.', 403, 'ACCOUNT_DISABLED');
  }

  const validPassword = await bcrypt.compare(password, user.password_hash);
  if (!validPassword) {
    throw new AppError('Credenciales inválidas.', 401, 'INVALID_CREDENTIALS');
  }

  await authRepo.updateLastLogin(user.id);

  const token = jwt.sign(
    {
      sub: user.id,
      email: user.email,
      role: user.role_name
    },
    env.jwt.secret,
    { expiresIn: env.jwt.expiresIn }
  );

  await logAudit({
    userId: user.id,
    action: 'LOGIN',
    entityType: 'auth',
    entityId: user.id,
    details: `Inicio de sesión exitoso (${user.email})`,
    ipAddress
  });

  return {
    token,
    user: sanitizeUser(user)
  };
}

async function logout({ user, ipAddress }) {
  await logAudit({
    userId: user.id,
    action: 'LOGOUT',
    entityType: 'auth',
    entityId: user.id,
    details: `Cierre de sesión (${user.email})`,
    ipAddress
  });
}

async function getProfile(userId) {
  const user = await authRepo.findUserByIdWithPassword(userId);
  if (!user) {
    throw new AppError('Usuario no encontrado.', 404, 'NOT_FOUND');
  }
  return sanitizeUser(user);
}

async function updateProfile(userId, payload, ipAddress) {
  const updated = await authRepo.updateProfile(userId, payload);
  if (!updated) {
    throw new AppError('Usuario no encontrado.', 404, 'NOT_FOUND');
  }

  await logAudit({
    userId,
    action: 'UPDATE_PROFILE',
    entityType: 'users',
    entityId: userId,
    details: 'Actualización de datos de perfil propio',
    ipAddress
  });

  return sanitizeUser(updated);
}

async function changePassword(userId, { current_password, new_password }, ipAddress) {
  const user = await authRepo.findUserByIdWithPassword(userId);
  if (!user) {
    throw new AppError('Usuario no encontrado.', 404, 'NOT_FOUND');
  }

  const matches = await bcrypt.compare(current_password, user.password_hash);
  if (!matches) {
    throw new AppError('La contraseña actual es incorrecta.', 400, 'INVALID_CURRENT_PASSWORD');
  }

  const newHash = await bcrypt.hash(new_password, env.bcryptRounds);
  await authRepo.updatePasswordHash(userId, newHash);

  await logAudit({
    userId,
    action: 'CHANGE_PASSWORD',
    entityType: 'auth',
    entityId: userId,
    details: 'Cambio de contraseña realizado por el usuario',
    ipAddress
  });
}

module.exports = {
  login,
  logout,
  getProfile,
  updateProfile,
  changePassword
};
