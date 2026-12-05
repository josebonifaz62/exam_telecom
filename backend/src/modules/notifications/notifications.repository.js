const db = require('../../config/db');
const { createNotification, notifyTechAndAdmins } = require('../../utils/notificationHelper');

/**
 * Genera alertas para mantenimientos próximos (<= 7 días) sin duplicar registros.
 */
async function syncUpcomingMaintenanceAlerts() {
  const upcomingRes = await db.query(
    `SELECT m.id, m.technician_id, m.maintenance_type, m.scheduled_date,
            ast.name AS asset_name, ast.asset_code
     FROM maintenance m
     INNER JOIN assets ast ON ast.id = m.asset_id
     WHERE m.status IN ('programado', 'en_proceso')
       AND m.scheduled_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '7 days')`
  );

  for (const row of upcomingRes.rows) {
    const msg = `Mantenimiento ${row.maintenance_type} próximo para ${row.asset_name} (${row.asset_code}) el ${String(row.scheduled_date).slice(0, 10)}.`;
    if (row.technician_id) {
      await createNotification({
        userId: row.technician_id,
        type: 'maintenance_upcoming',
        title: 'Mantenimiento próximo',
        message: msg,
        referenceKey: `maint_upcoming:${row.id}:u${row.technician_id}`
      });
    } else {
      await notifyTechAndAdmins({
        type: 'maintenance_upcoming',
        title: 'Mantenimiento próximo',
        message: msg,
        referencePrefix: `maint_upcoming:${row.id}`
      });
    }
  }
}

async function listNotifications({ userId, unreadOnly, limit, offset }) {
  const conditions = ['(user_id = $1 OR user_id IS NULL)'];
  const params = [userId];

  if (unreadOnly) {
    conditions.push('is_read = FALSE');
  }

  const whereClause = `WHERE ${conditions.join(' AND ')}`;

  const [countRes, unreadRes, rowsRes] = await Promise.all([
    db.query(`SELECT COUNT(*)::int AS total FROM notifications ${whereClause}`, params),
    db.query(
      'SELECT COUNT(*)::int AS unread FROM notifications WHERE (user_id = $1 OR user_id IS NULL) AND is_read = FALSE',
      [userId]
    ),
    db.query(
      `SELECT id, user_id, type, title, message, is_read, read_at, created_at
       FROM notifications
       ${whereClause}
       ORDER BY is_read ASC, created_at DESC, id DESC
       LIMIT $2 OFFSET $3`,
      [...params, limit, offset]
    )
  ]);

  return {
    items: rowsRes.rows,
    total: countRes.rows[0]?.total || 0,
    unreadCount: unreadRes.rows[0]?.unread || 0
  };
}

async function markAsRead(id, userId) {
  const result = await db.query(
    `UPDATE notifications
     SET is_read = TRUE, read_at = NOW()
     WHERE id = $1 AND (user_id = $2 OR user_id IS NULL)
     RETURNING id, is_read, read_at`,
    [id, userId]
  );
  return result.rows[0] || null;
}

async function markAllAsRead(userId) {
  await db.query(
    `UPDATE notifications
     SET is_read = TRUE, read_at = NOW()
     WHERE (user_id = $1 OR user_id IS NULL) AND is_read = FALSE`,
    [userId]
  );
}

module.exports = {
  syncUpcomingMaintenanceAlerts,
  listNotifications,
  markAsRead,
  markAllAsRead
};
