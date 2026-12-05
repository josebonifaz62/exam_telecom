const db = require('../../config/db');

async function listDepartments() {
  const result = await db.query(
    `SELECT d.id, d.name, d.code, d.description, d.created_at, d.updated_at,
            COUNT(u.id)::int AS user_count
     FROM departments d
     LEFT JOIN users u ON u.department_id = d.id
     GROUP BY d.id
     ORDER BY d.name ASC`
  );
  return result.rows;
}

async function createDepartment({ name, code, description }) {
  const result = await db.query(
    `INSERT INTO departments (name, code, description)
     VALUES ($1, $2, $3)
     RETURNING id, name, code, description, created_at, updated_at`,
    [name, code || null, description || null]
  );
  return { ...result.rows[0], user_count: 0 };
}

async function updateDepartment(id, { name, code, description }) {
  const result = await db.query(
    `UPDATE departments
     SET name = $1, code = $2, description = $3, updated_at = NOW()
     WHERE id = $4
     RETURNING id, name, code, description, created_at, updated_at`,
    [name, code || null, description || null, id]
  );
  return result.rows[0] || null;
}

module.exports = {
  listDepartments,
  createDepartment,
  updateDepartment
};
