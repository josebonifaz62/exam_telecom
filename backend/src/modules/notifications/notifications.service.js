const AppError = require('../../utils/AppError');
const { parsePagination, buildPaginationMeta } = require('../../utils/pagination');
const notifRepo = require('./notifications.repository');

async function list(query, actor) {
  if (actor.role === 'Administrador' || actor.role === 'Técnico') {
    await notifRepo.syncUpcomingMaintenanceAlerts();
  }

  const { page, limit, offset } = parsePagination(query, 15, 100);
  const unreadOnly = query.unread === 'true';

  const { items, total, unreadCount } = await notifRepo.listNotifications({
    userId: actor.id,
    unreadOnly,
    limit,
    offset
  });

  return {
    items,
    unreadCount,
    pagination: buildPaginationMeta(page, limit, total)
  };
}

async function markRead(id, actor) {
  const updated = await notifRepo.markAsRead(id, actor.id);
  if (!updated) {
    throw new AppError('Notificación no encontrada.', 404, 'NOT_FOUND');
  }
  return updated;
}

async function markAllRead(actor) {
  await notifRepo.markAllAsRead(actor.id);
}

module.exports = {
  list,
  markRead,
  markAllRead
};
