const db = require('../config/db');

/**
 * Registra un evento inmutable en audit_logs.
 * Puede recibir un cliente de transacción opcional (`client`) o usar el pool global.
 */
async function logAudit(
  { userId = null, action, entityType, entityId = null, details = '', ipAddress = null },
  client = null
) {
  const executor = client || db;
  try {
    await executor.query(
      `INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
       VALUES ($1, $2, $3, $4, $5, $6)`,
      [userId, action, entityType, entityId, details, ipAddress]
    );
  } catch (err) {
    // No interrumpimos si falla solo en un entorno previo a migración, pero dejamos traza
    console.error('[AuditLogger] Error registrando auditoría:', err.message);
  }
}

module.exports = {
  logAudit
};
