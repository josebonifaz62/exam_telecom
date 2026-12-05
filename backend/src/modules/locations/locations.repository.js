const db = require('../../config/db');

async function listLocations() {
  const result = await db.query(
    `SELECT l.id, l.name, l.location_type, l.building, l.floor, l.code, l.description,
            l.created_at, l.updated_at,
            COUNT(a.id)::int AS asset_count
     FROM locations l
     LEFT JOIN assets a ON a.location_id = l.id AND a.status <> 'baja'
     GROUP BY l.id
     ORDER BY l.name ASC`
  );
  return result.rows;
}

async function createLocation({ name, location_type, building, floor, code, description }) {
  const result = await db.query(
    `INSERT INTO locations (name, location_type, building, floor, code, description)
     VALUES ($1, $2, $3, $4, $5, $6)
     RETURNING id, name, location_type, building, floor, code, description, created_at, updated_at`,
    [name, location_type, building || null, floor || null, code || null, description || null]
  );
  return { ...result.rows[0], asset_count: 0 };
}

async function updateLocation(id, { name, location_type, building, floor, code, description }) {
  const result = await db.query(
    `UPDATE locations
     SET name = $1, location_type = $2, building = $3, floor = $4, code = $5, description = $6, updated_at = NOW()
     WHERE id = $7
     RETURNING id, name, location_type, building, floor, code, description, created_at, updated_at`,
    [name, location_type, building || null, floor || null, code || null, description || null, id]
  );
  return result.rows[0] || null;
}

module.exports = {
  listLocations,
  createLocation,
  updateLocation
};
