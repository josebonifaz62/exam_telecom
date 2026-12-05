const env = require('../config/env');

function notFoundHandler(req, res) {
  res.status(404).json({
    success: false,
    code: 'NOT_FOUND',
    message: `Ruta no encontrada: ${req.method} ${req.originalUrl}`
  });
}

function errorHandler(err, req, res, _next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || 'INTERNAL_ERROR';
  let message = err.message || 'Error interno del servidor.';
  let details = err.details || null;

  // JSON malformado en body
  if (err.type === 'entity.parse.failed') {
    statusCode = 400;
    code = 'INVALID_JSON';
    message = 'El cuerpo JSON de la petición es inválido.';
  }

  // Errores de restricciones PostgreSQL
  if (err.code === '23505') {
    statusCode = 409;
    code = 'DUPLICATE_ENTRY';
    message = 'Ya existe un registro con ese valor único (correo, código o serie).';
  } else if (err.code === '23503') {
    statusCode = 400;
    code = 'FOREIGN_KEY_VIOLATION';
    message = 'Referencia inválida a un registro relacionado inexistente.';
  } else if (err.code === '23514') {
    statusCode = 400;
    code = 'CHECK_VIOLATION';
    message = 'Los datos incumplen una restricción de integridad del sistema.';
  } else if (err.code === '22P02') {
    statusCode = 400;
    code = 'INVALID_SYNTAX';
    message = 'Formato de identificador o parámetro inválido.';
  }

  if (statusCode >= 500) {
    console.error('[ErrorHandler]', err);
    if (env.isProduction) {
      message = 'Error interno del servidor. Intenta nuevamente más tarde.';
    }
  }

  res.status(statusCode).json({
    success: false,
    code,
    message,
    ...(details ? { errors: details } : {})
  });
}

module.exports = {
  notFoundHandler,
  errorHandler
};
