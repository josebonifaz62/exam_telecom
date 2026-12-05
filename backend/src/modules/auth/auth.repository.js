const db = require('../../config/db');

async function findUserByEmail(email) {
  const result = await db.query(
    `SELECT u.id, u.full_name, u.email, u.password_hash, u.phone, u.is_active,
            u.role_id, r.name AS role_name,
            u.department_id, d.name AS department_name
     FROM users u
     INNER JOIN roles r ON r.id = u.role_id
     LEFT JOIN departments d ON d.id = u.department_id
     WHERE LOWER(u.email) = LOWER($1)`,
    [email]
  );
  return result.rows[0] || null;
}

async function findUserByIdWithPassword(id) {
  const result = await db.query(
    `SELECT u.id, u.full_name, u.email, u.password_hash, u.phone, u.is_active,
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

async function updateLastLogin(userId) {
  await db.query('UPDATE users SET last_login_at = NOW(), updated_at = NOW() WHERE id = $1', [userId]);
}

async function updateProfile(userId, { full_name, phone }) {
  const result = await db.query(
    `UPDATE users
     SET full_name = $1, phone = $2, updated_at = NOW()
     WHERE id = $3
     RETURNING id`,
    [full_name, phone, userId]
  );
  if (!result.rows[0]) return null;
  const user = await findUserByIdWithPassword(userId);
  if (user) delete user.password_hash;
  return user;
}

async function updatePasswordHash(userId, passwordHash) {
  await db.query(
    'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
    [passwordHash, userId]
  );
}

module.exports = {
  findUserByEmail,
  findUserByIdWithPassword,
  updateLastLogin,
  updateProfile,
  updatePasswordHash
};
