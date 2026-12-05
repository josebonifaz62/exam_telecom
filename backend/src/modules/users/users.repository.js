const db = require('../../config/db');

async function listRoles() {
  const result = await db.query('SELECT id, name, description FROM roles ORDER BY id ASC');
  return result.rows;
}

async function listUsers({ search, role_id, role, department_id, is_active, limit, offset }) {
  const conditions = [];
  const params = [];

  if (search) {
    params.push(`%${search}%`);
    conditions.push(`(u.full_name ILIKE $${params.length} OR u.email ILIKE $${params.length})`);
  }
  if (role_id) {
    params.push(Number(role_id));
    conditions.push(`u.role_id = $${params.length}`);
  }
  if (role) {
    const roleNames = String(role).split(',').map((r) => r.trim()).filter(Boolean);
    if (roleNames.length > 0) {
      params.push(roleNames);
      conditions.push(`r.name = ANY($${params.length}::text[])`);
    }
  }
  if (department_id) {
    params.push(Number(department_id));
    conditions.push(`u.department_id = $${params.length}`);
  }
  if (is_active !== undefined && is_active !== '') {
    params.push(is_active === true || is_active === 'true');
    conditions.push(`u.is_active = $${params.length}`);
  }

  const whereClause = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';

  const countRes = await db.query(
    `SELECT COUNT(*)::int AS total
     FROM users u
     INNER JOIN roles r ON r.id = u.role_id
     ${whereClause}`,
    params
  );

  const dataParams = [...params, limit, offset];
  const rowsRes = await db.query(
    `SELECT u.id, u.full_name, u.email, u.phone, u.is_active, u.last_login_at, u.created_at, u.updated_at,
            u.role_id, r.name AS role_name,
            u.department_id, d.name AS department_name
     FROM users u
     INNER JOIN roles r ON r.id = u.role_id
     LEFT JOIN departments d ON d.id = u.department_id
     ${whereClause}
     ORDER BY u.id DESC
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
    `SELECT u.id, u.full_name, u.email, u.phone, u.is_active, u.last_login_at, u.created_at, u.updated_at,
            u.role_id, r.name AS role_name,
            u.department_id, d.name AS department_name
     FROM users u
     INNER JOIN roles r ON r.id = u.role_id
     LEFT JOIN departments d ON d.id = u.department_id
     WHERE u.id = $1`,
    [id]
  );
  return result.rows[0] || null;
}

async function createUser({ full_name, email, password_hash, role_id, department_id, phone }) {
  const result = await db.query(
    `INSERT INTO users (full_name, email, password_hash, role_id, department_id, phone)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id`,
    [full_name, email, password_hash, role_id, department_id || null, phone || null]
  );
  return findById(result.rows[0].id);
}

async function updateUser(id, { full_name, email, role_id, department_id, phone, password_hash }) {
  const fields = ['full_name = $1', 'email = $2', 'role_id = $3', 'department_id = $4', 'phone = $5', 'updated_at = NOW()'];
  const params = [full_name, email, role_id, department_id || null, phone || null];

  if (password_hash) {
    params.push(password_hash);
    fields.push(`password_hash = $${params.length}`);
  }

  params.push(id);
  const result = await db.query(
    `UPDATE users SET ${fields.join(', ')} WHERE id = $${params.length} RETURNING id`,
    params
  );
  if (!result.rows[0]) return null;
  return findById(id);
}

async function updateUserStatus(id, isActive) {
  const result = await db.query(
    'UPDATE users SET is_active = $1, updated_at = NOW() WHERE id = $2 RETURNING id',
    [isActive, id]
  );
  if (!result.rows[0]) return null;
  return findById(id);
}

async function getUserAssignments(userId) {
  const result = await db.query(
    `SELECT a.id, a.asset_id, a.assigned_at, a.returned_at, a.notes,
            ast.name AS asset_name, ast.asset_code, ast.serial_number
     FROM assignments a
     INNER JOIN assets ast ON ast.id = a.asset_id
     WHERE a.user_id = $1
     ORDER BY a.assigned_at DESC, a.id DESC`,
    [userId]
  );
  return result.rows;
}

module.exports = {
  listRoles,
  listUsers,
  findById,
  createUser,
  updateUser,
  updateUserStatus,
  getUserAssignments
};
