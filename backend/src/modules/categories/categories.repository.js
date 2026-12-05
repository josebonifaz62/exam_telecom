const db = require('../../config/db');

async function listCategories() {
  const result = await db.query(
    `SELECT c.id, c.name, c.description, c.created_at, c.updated_at,
            COUNT(a.id)::int AS asset_count
     FROM categories c
     LEFT JOIN assets a ON a.category_id = c.id AND a.status <> 'baja'
     GROUP BY c.id
     ORDER BY c.name ASC`
  );
  return result.rows;
}

async function createCategory({ name, description }) {
  const result = await db.query(
    `INSERT INTO categories (name, description)
     VALUES ($1, $2)
     RETURNING id, name, description, created_at, updated_at`,
    [name, description || null]
  );
  return { ...result.rows[0], asset_count: 0 };
}

async function updateCategory(id, { name, description }) {
  const result = await db.query(
    `UPDATE categories
     SET name = $1, description = $2, updated_at = NOW()
     WHERE id = $3
     RETURNING id, name, description, created_at, updated_at`,
    [name, description || null, id]
  );
  return result.rows[0] || null;
}

module.exports = {
  listCategories,
  createCategory,
  updateCategory
};
