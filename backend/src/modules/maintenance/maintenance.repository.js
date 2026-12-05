const db = require('../../config/db');

async function listMaintenance({ search, maintenance_type, status, limit, offset }) {
  const conditions = [];
  const params = [];

  if (search) {
    params.push(`%${search}%`);
    conditions.push(
      `(ast.name ILIKE $${params.length} OR ast.asset_code ILIKE $${params.length} OR m.description ILIKE $${params.length})`
    );
  }
  if (maintenance_type) {
    params.push(maintenance_type);
    conditions.push(`m.maintenance_type = $${params.length}`);
  }
  if (status) {
    params.push(status);
    conditions.push(`m.status = $${params.length}`);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countRes = await db.query(
    `SELECT COUNT(*)::int AS total
     FROM maintenance m
     INNER JOIN assets ast ON ast.id = m.asset_id
     ${whereClause}`,
    params
  );

  const dataParams = [...params, limit, offset];
  const rowsRes = await db.query(
    `SELECT m.id, m.asset_id, m.technician_id, m.maintenance_type, m.scheduled_date,
            m.completed_at, m.status, m.description, m.work_performed, m.cost,
            m.created_at, m.updated_at,
            ast.name AS asset_name, ast.asset_code,
            t.full_name AS technician_name
     FROM maintenance m
     INNER JOIN assets ast ON ast.id = m.asset_id
     LEFT JOIN users t ON t.id = m.technician_id
     ${whereClause}
     ORDER BY m.scheduled_date DESC, m.id DESC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return {
    items: rowsRes.rows,
    total: countRes.rows[0]?.total || 0
  };
}

module.exports = {
  listMaintenance
};
