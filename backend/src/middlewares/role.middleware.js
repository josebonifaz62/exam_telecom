const AppError = require('../utils/AppError');

function authorizeRoles(...allowedRoles) {
  return (req, res, next) => {
    if (!req.user) {
      return next(new AppError('Autenticación requerida.', 401, 'UNAUTHORIZED'));
    }
    if (allowedRoles.length > 0 && !allowedRoles.includes(req.user.role)) {
      return next(
        new AppError(
          'No tienes permisos suficientes para realizar esta operación.',
          403,
          'FORBIDDEN'
        )
      );
    }
    return next();
  };
}

module.exports = {
  authorizeRoles
};
