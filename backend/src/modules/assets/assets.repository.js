const db = require('../../config/db');

async function listAssets({ search, category_id, status, location_id, assignedUserId, limit, offset }) {
  const conditions = [];
  const params = [];

  if (search) {
    params.push(`%${search}%`);
    conditions.push(
      `(a.name ILIKE $${params.length} OR a.asset_code ILIKE $${params.length} OR a.serial_number ILIKE $${params.length} OR a.brand ILIKE $${params.length} OR a.model ILIKE $${params.length})`
    );
  }
  if (category_id) {
    params.push(Number(category_id));
    conditions.push(`a.category_id = $${params.length}`);
  }
  if (status) {
    params.push(status);
    conditions.push(`a.status = $${params.length}`);
  }
  if (location_id) {
    params.push(Number(location_id));
    conditions.push(`a.location_id = $${params.length}`);
  }
  if (assignedUserId) {
    params.push(Number(assignedUserId));
    conditions.push(`asg.user_id = $${params.length}`);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
  const joinActiveAssignment = 'LEFT JOIN assignments asg ON asg.asset_id = a.id AND asg.returned_at IS NULL';

  const countRes = await db.query(
    `SELECT COUNT(*)::int AS total
     FROM assets a
     ${joinActiveAssignment}
     ${whereClause}`,
    params
  );

  const dataParams = [...params, limit, offset];
  const rowsRes = await db.query(
    `SELECT a.id, a.name, a.asset_code, a.serial_number, a.category_id, a.brand, a.model,
            a.purchase_date, a.purchase_price, a.location_id, a.status, a.notes,
            a.decommissioned_at, a.created_at, a.updated_at,
            c.name AS category_name,
            l.name AS location_name,
            u.full_name AS current_user_name
     FROM assets a
     INNER JOIN categories c ON c.id = a.category_id
     INNER JOIN locations l ON l.id = a.location_id
     ${joinActiveAssignment}
     LEFT JOIN users u ON u.id = asg.user_id
     ${whereClause}
     ORDER BY a.id DESC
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
    `SELECT a.id, a.name, a.asset_code, a.serial_number, a.category_id, a.brand, a.model,
            a.purchase_date, a.purchase_price, a.location_id, a.status, a.notes,
            a.decommissioned_at, a.created_at, a.updated_at,
            c.name AS category_name,
            l.name AS location_name,
            asg.user_id AS current_user_id,
            asg.assigned_at AS current_assigned_at,
            u.full_name AS current_user_name,
            d.name AS current_department_name
     FROM assets a
     INNER JOIN categories c ON c.id = a.category_id
     INNER JOIN locations l ON l.id = a.location_id
     LEFT JOIN assignments asg ON asg.asset_id = a.id AND asg.returned_at IS NULL
     LEFT JOIN users u ON u.id = asg.user_id
     LEFT JOIN departments d ON d.id = u.department_id
     WHERE a.id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

async function getAssetHistory(assetId) {
  const [assignmentsRes, incidentsRes, maintRes] = await Promise.all([
    db.query(
      `SELECT asg.id, asg.assigned_at, asg.returned_at, asg.notes,
              u.full_name AS user_name,
              ab.full_name AS assigned_by_name
       FROM assignments asg
       INNER JOIN users u ON u.id = asg.user_id
       INNER JOIN users ab ON ab.id = asg.assigned_by
       WHERE asg.asset_id = $1
       ORDER BY asg.assigned_at DESC, asg.id DESC`,
      [assetId]
    ),
    db.query(
      `SELECT i.id, i.title, i.priority, i.status, i.created_at,
              rb.full_name AS reported_by_name,
              at_u.full_name AS assigned_to_name
       FROM incidents i
       INNER JOIN users rb ON rb.id = i.reported_by
       LEFT JOIN users at_u ON at_u.id = i.assigned_to
       WHERE i.asset_id = $1
       ORDER BY i.created_at DESC`,
      [assetId]
    ),
    db.query(
      `SELECT m.id, m.maintenance_type, m.scheduled_date, m.status, m.cost, m.description, m.work_performed,
              t.full_name AS technician_name
       FROM maintenance m
       LEFT JOIN users t ON t.id = m.technician_id
       WHERE m.asset_id = $1
       ORDER BY m.scheduled_date DESC, m.id DESC`,
      [assetId]
    )
  ]);

  return {
    assignments: assignmentsRes.rows,
    incidents: incidentsRes.rows,
    maintenances: maintRes.rows
  };
}

async function createAsset(data) {
  const result = await db.query(
    `INSERT INTO assets (
       name, asset_code, serial_number, category_id, brand, model,
       purchase_date, purchase_price, location_id, status, notes
     )
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)
     RETURNING id`,
    [
      data.name,
      data.asset_code,
      data.serial_number,
      data.category_id,
      data.brand,
      data.model,
      data.purchase_date || null,
      data.purchase_price ?? null,
      data.location_id,
      data.status || 'disponible',
      data.notes || null
    ]
  );
  return findById(result.rows[0].id);
}

async function updateAsset(id, data) {
  const result = await db.query(
    `UPDATE assets
     SET name = $1, asset_code = $2, serial_number = $3, category_id = $4,
         brand = $5, model = $6, purchase_date = $7, purchase_price = $8,
         location_id = $9, status = $10, notes = $11, updated_at = NOW()
     WHERE id = $12
     RETURNING id`,
    [
      data.name,
      data.asset_code,
      data.serial_number,
      data.category_id,
      data.brand,
      data.model,
      data.purchase_date || null,
      data.purchase_price ?? null,
      data.location_id,
      data.status,
      data.notes || null,
      id
    ]
  );
  if (!result.rows[0]) return null;
  return findById(id);
}

module.exports = {
  listAssets,
  findById,
  getAssetHistory,
  createAsset,
  updateAsset
};
