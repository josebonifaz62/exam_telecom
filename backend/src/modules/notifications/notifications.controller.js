const { sendSuccess } = require('../../utils/response');
const notifService = require('./notifications.service');

async function list(req, res, next) {
  try {
    const data = await notifService.list(req.query, req.user);
    return sendSuccess(res, data, 'Notificaciones obtenidas.');
  } catch (error) {
    return next(error);
  }
}

async function markRead(req, res, next) {
  try {
    const item = await notifService.markRead(req.params.id, req.user);
    return sendSuccess(res, item, 'Notificación marcada como leída.');
  } catch (error) {
    return next(error);
  }
}

async function markAllRead(req, res, next) {
  try {
    await notifService.markAllRead(req.user);
    return sendSuccess(res, null, 'Todas las notificaciones marcadas como leídas.');
  } catch (error) {
    return next(error);
  }
}

module.exports = {
  list,
  markRead,
  markAllRead
};
