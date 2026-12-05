const db = require('../config/db');

/**
 * Crea una notificación evitando duplicados recientes por reference_key o para el mismo usuario/tipo.
 */
async function createNotification(
  { userId = null, type, title, message, referenceKey = null },
  client = null
) {
  const executor = client || db;
  try {
    if (referenceKey) {
      const existing = await executor.query(
        `SELECT id FROM notifications
         WHERE reference_key = $1 AND user_id IS NOT DISTINCT FROM $2
         LIMIT 1`,
        [referenceKey, userId]
      );
      if (existing.rows.length > 0) {
        return null;
      }
    }

    const res = await executor.query(
      `INSERT INTO notifications (user_id, type, title, message, reference_key)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id`,
      [userId, type, title, message, referenceKey]
    );
    return res.rows[0] || null;
  } catch (err) {
    console.error('[NotificationHelper] Error creando notificación:', err.message);
    return null;
  }
}

/**
 * Notifica a todos los usuarios activos con rol Administrador o Técnico.
 */
async function notifyTechAndAdmins({ type, title, message, referencePrefix = null }, client = null) {
  const executor = client || db;
  try {
    const usersRes = await executor.query(
      `SELECT u.id
       FROM users u
       INNER JOIN roles r ON r.id = u.role_id
       WHERE u.is_active = TRUE AND r.name IN ('Administrador', 'Técnico')`
    );

    for (const row of usersRes.rows) {
      const refKey = referencePrefix ? `${referencePrefix}:u${row.id}` : null;
      await createNotification(
        { userId: row.id, type, title, message, referenceKey: refKey },
        executor
      );
    }
  } catch (err) {
    console.error('[NotificationHelper] Error notificando equipo TI:', err.message);
  }
}

module.exports = {
  createNotification,
  notifyTechAndAdmins
};
