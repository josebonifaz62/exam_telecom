const db = require('../../config/db');

async function listIncidents({ search, status, priority, reportedBy, limit, offset }) {
  const conditions = [];
  const params = [];

  if (search) {
    params.push(`%${search}%`);
    conditions.push(
      `(i.title ILIKE $${params.length} OR ast.name ILIKE $${params.length} OR ast.asset_code ILIKE $${params.length})`
    );
  }
  if (status) {
    params.push(status);
    conditions.push(`i.status = $${params.length}`);
  }
  if (priority) {
    params.push(priority);
    conditions.push(`i.priority = $${params.length}`);
  }
  if (reportedBy) {
    params.push(Number(reportedBy));
    conditions.push(`i.reported_by = $${params.length}`);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countRes = await db.query(
    `SELECT COUNT(*)::int AS total
     FROM incidents i
     INNER JOIN assets ast ON ast.id = i.asset_id
     ${whereClause}`,
    params
  );

  const dataParams = [...params, limit, offset];
  const rowsRes = await db.query(
    `SELECT i.id, i.asset_id, i.title, i.description, i.priority, i.status,
            i.reported_by, i.assigned_to, i.solution, i.resolved_at,
            i.created_at, i.updated_at,
            ast.name AS asset_name, ast.asset_code,
            rb.full_name AS reported_by_name,
            at_u.full_name AS assigned_to_name
     FROM incidents i
     INNER JOIN assets ast ON ast.id = i.asset_id
     INNER JOIN users rb ON rb.id = i.reported_by
     LEFT JOIN users at_u ON at_u.id = i.assigned_to
     ${whereClause}
     ORDER BY i.created_at DESC, i.id DESC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return {
    items: rowsRes.rows,
    total: countRes.rows[0]?.total || 0
  };
}

async function findById(id) {
  const result = await db.query(
    `SELECT i.id, i.asset_id, i.title, i.description, i.priority, i.status,
            i.reported_by, i.assigned_to, i.solution, i.resolved_at,
            i.created_at, i.updated_at,
            ast.name AS asset_name, ast.asset_code,
            rb.full_name AS reported_by_name,
            at_u.full_name AS assigned_to_name
     FROM incidents i
     INNER JOIN assets ast ON ast.id = i.asset_id
     INNER JOIN users rb ON rb.id = i.reported_by
     LEFT JOIN users at_u ON at_u.id = i.assigned_to
     WHERE i.id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

async function getComments(incidentId) {
  const result = await db.query(
    `SELECT ic.id, ic.incident_id, ic.user_id, ic.comment, ic.created_at,
            u.full_name AS user_name
     FROM incident_comments ic
     INNER JOIN users u ON u.id = ic.user_id
     WHERE ic.incident_id = $1
     ORDER BY ic.created_at ASC`,
    [incidentId]
  );
  return result.rows;
}

async function createIncident({ asset_id, reported_by, title, description, priority }) {
  const result = await db.query(
    `INSERT INTO incidents (asset_id, reported_by, title, description, priority, status)
     VALUES ($1, $2, $3, $4, $5, 'pendiente')
     RETURNING id`,
    [asset_id, reported_by, title, description, priority]
  );
  return findById(result.rows[0].id);
}

async function updateIncident(id, { assigned_to, status, solution, resolved_at }) {
  const result = await db.query(
    `UPDATE incidents
     SET assigned_to = $1,
         status = $2,
         solution = $3,
         resolved_at = $4,
         updated_at = NOW()
     WHERE id = $5
     RETURNING id`,
    [assigned_to ?? null, status, solution || null, resolved_at || null, id]
  );
  if (!result.rows[0]) return null;
  return findById(id);
}

async function addComment({ incident_id, user_id, comment }) {
  const result = await db.query(
    `INSERT INTO incident_comments (incident_id, user_id, comment)
     VALUES ($1, $2, $3)
     RETURNING id, incident_id, user_id, comment, created_at`,
    [incident_id, user_id, comment]
  );
  return result.rows[0];
}

module.exports = {
  listIncidents,
  findById,
  getComments,
  createIncident,
  updateIncident,
  addComment
};
