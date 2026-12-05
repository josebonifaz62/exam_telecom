function sendSuccess(res, data = null, message = 'Operación exitosa', statusCode = 200) {
  return res.status(statusCode).json({
    success: true,
    message,
    data
  });
}

function sendCreated(res, data = null, message = 'Registro creado correctamente') {
  return sendSuccess(res, data, message, 201);
}

module.exports = {
  sendSuccess,
  sendCreated
};
