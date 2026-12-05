const db = require('../../config/db');

async function listAssignments({ search, status, userId, limit, offset }) {
  const conditions = [];
  const params = [];

  if (status === 'active') {
    conditions.push('asg.returned_at IS NULL');
  } else if (status === 'returned') {
    conditions.push('asg.returned_at IS NOT NULL');
  }

  if (search) {
    params.push(`%${search}%`);
    conditions.push(
      `(ast.name ILIKE $${params.length} OR ast.asset_code ILIKE $${params.length} OR u.full_name ILIKE $${params.length})`
    );
  }

  if (userId) {
    params.push(Number(userId));
    conditions.push(`asg.user_id = $${params.length}`);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countRes = await db.query(
    `SELECT COUNT(*)::int AS total
     FROM assignments asg
     INNER JOIN assets ast ON ast.id = asg.asset_id
     INNER JOIN users u ON u.id = asg.user_id
     ${whereClause}`,
    params
  );

  const dataParams = [...params, limit, offset];
  const rowsRes = await db.query(
    `SELECT asg.id, asg.asset_id, asg.user_id, asg.assigned_by,
            asg.assigned_at, asg.returned_at, asg.notes, asg.return_notes,
            ast.name AS asset_name, ast.asset_code, ast.serial_number,
            u.full_name AS user_name, d.name AS department_name,
            ab.full_name AS assigned_by_name
     FROM assignments asg
     INNER JOIN assets ast ON ast.id = asg.asset_id
     INNER JOIN users u ON u.id = asg.user_id
     LEFT JOIN departments d ON d.id = u.department_id
     INNER JOIN users ab ON ab.id = asg.assigned_by
     ${whereClause}
     ORDER BY asg.returned_at IS NULL DESC, asg.assigned_at DESC, asg.id DESC
     LIMIT $${dataParams.length - 1} OFFSET $${dataParams.length}`,
    dataParams
  );

  return {
    items: rowsRes.rows,
    total: countRes.rows[0]?.total || 0
  };
}

module.exports = {
  listAssignments
};
