const jwt = require('jsonwebtoken');
const env = require('../config/env');
const db = require('../config/db');
const AppError = require('../utils/AppError');

async function authenticate(req, res, next) {
  try {
    const authHeader = req.headers.authorization || '';
    if (!authHeader.startsWith('Bearer ')) {
      throw new AppError('Token de autenticación no proporcionado.', 401, 'UNAUTHORIZED');
    }

    const token = authHeader.slice(7).trim();
    if (!token) {
      throw new AppError('Token de autenticación vacío.', 401, 'UNAUTHORIZED');
    }

    let decoded;
    try {
      decoded = jwt.verify(token, env.jwt.secret);
    } catch (err) {
      const msg = err.name === 'TokenExpiredError'
        ? 'La sesión ha expirado. Inicia sesión nuevamente.'
        : 'Token de autenticación inválido.';
      throw new AppError(msg, 401, 'INVALID_TOKEN');
    }

    // Verificamos estado vigente del usuario en PostgreSQL
    const result = await db.query(
      `SELECT u.id, u.full_name, u.email, u.phone, u.is_active,
              u.role_id, r.name AS role_name,
              u.department_id, d.name AS department_name
       FROM users u
       INNER JOIN roles r ON r.id = u.role_id
       LEFT JOIN departments d ON d.id = u.department_id
       WHERE u.id = $1`,
      [decoded.sub]
    );

    const user = result.rows[0];
    if (!user) {
      throw new AppError('Usuario no encontrado.', 401, 'UNAUTHORIZED');
    }
    if (!user.is_active) {
      throw new AppError('Tu cuenta ha sido desactivada. Contacta al administrador.', 403, 'ACCOUNT_DISABLED');
    }

    req.user = {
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

    next();
  } catch (error) {
    next(error);
  }
}

module.exports = {
  authenticate
};
