-- ============================================================================
-- ITManager - Esquema Relacional PostgreSQL (12 Tablas Principales)
-- ============================================================================

SET client_encoding = 'UTF8';

-- 1. ROLES
CREATE TABLE IF NOT EXISTS roles (
  id SERIAL PRIMARY KEY,
  name VARCHAR(50) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. DEPARTMENTS
CREATE TABLE IF NOT EXISTS departments (
  id SERIAL PRIMARY KEY,
  name VARCHAR(100) NOT NULL UNIQUE,
  code VARCHAR(20) UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. USERS
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL UNIQUE,
  password_hash VARCHAR(255) NOT NULL,
  phone VARCHAR(30),
  role_id INTEGER NOT NULL REFERENCES roles(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  department_id INTEGER REFERENCES departments(id) ON UPDATE CASCADE ON DELETE SET NULL,
  is_active BOOLEAN NOT NULL DEFAULT TRUE,
  last_login_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 4. CATEGORIES
CREATE TABLE IF NOT EXISTS categories (
  id SERIAL PRIMARY KEY,
  name VARCHAR(80) NOT NULL UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 5. LOCATIONS
CREATE TABLE IF NOT EXISTS locations (
  id SERIAL PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  location_type VARCHAR(30) NOT NULL CHECK (
    location_type IN ('edificio', 'piso', 'oficina', 'laboratorio', 'sala_tecnica')
  ),
  building VARCHAR(100),
  floor VARCHAR(50),
  code VARCHAR(40) UNIQUE,
  description TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. ASSETS (Inventario tecnológico)
CREATE TABLE IF NOT EXISTS assets (
  id SERIAL PRIMARY KEY,
  name VARCHAR(150) NOT NULL,
  asset_code VARCHAR(60) NOT NULL UNIQUE,
  serial_number VARCHAR(100) NOT NULL UNIQUE,
  category_id INTEGER NOT NULL REFERENCES categories(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  brand VARCHAR(80) NOT NULL,
  model VARCHAR(100) NOT NULL,
  purchase_date DATE,
  purchase_price NUMERIC(12, 2) CHECK (purchase_price IS NULL OR purchase_price >= 0),
  location_id INTEGER NOT NULL REFERENCES locations(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  status VARCHAR(30) NOT NULL DEFAULT 'disponible' CHECK (
    status IN ('disponible', 'asignado', 'mantenimiento', 'fuera_servicio', 'baja')
  ),
  notes TEXT,
  decommissioned_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. ASSIGNMENTS (Asignaciones y devoluciones)
CREATE TABLE IF NOT EXISTS assignments (
  id SERIAL PRIMARY KEY,
  asset_id INTEGER NOT NULL REFERENCES assets(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  assigned_by INTEGER NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  assigned_at DATE NOT NULL DEFAULT CURRENT_DATE,
  returned_at TIMESTAMPTZ,
  notes TEXT,
  return_notes TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Regla de integridad: un equipo no puede tener más de una asignación activa simultánea
CREATE UNIQUE INDEX IF NOT EXISTS uq_assignments_active_asset
  ON assignments (asset_id)
  WHERE returned_at IS NULL;

-- 8. INCIDENTS (Incidencias técnicas)
CREATE TABLE IF NOT EXISTS incidents (
  id SERIAL PRIMARY KEY,
  asset_id INTEGER NOT NULL REFERENCES assets(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  reported_by INTEGER NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  assigned_to INTEGER REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL,
  title VARCHAR(150) NOT NULL,
  description TEXT NOT NULL,
  priority VARCHAR(20) NOT NULL DEFAULT 'media' CHECK (
    priority IN ('baja', 'media', 'alta', 'critica')
  ),
  status VARCHAR(20) NOT NULL DEFAULT 'pendiente' CHECK (
    status IN ('pendiente', 'asignada', 'en_proceso', 'resuelta')
  ),
  solution TEXT,
  resolved_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. INCIDENT COMMENTS
CREATE TABLE IF NOT EXISTS incident_comments (
  id SERIAL PRIMARY KEY,
  incident_id INTEGER NOT NULL REFERENCES incidents(id) ON UPDATE CASCADE ON DELETE CASCADE,
  user_id INTEGER NOT NULL REFERENCES users(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  comment TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 10. MAINTENANCE
CREATE TABLE IF NOT EXISTS maintenance (
  id SERIAL PRIMARY KEY,
  asset_id INTEGER NOT NULL REFERENCES assets(id) ON UPDATE CASCADE ON DELETE RESTRICT,
  technician_id INTEGER REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL,
  maintenance_type VARCHAR(20) NOT NULL CHECK (
    maintenance_type IN ('preventivo', 'correctivo')
  ),
  scheduled_date DATE NOT NULL,
  completed_at TIMESTAMPTZ,
  status VARCHAR(20) NOT NULL DEFAULT 'programado' CHECK (
    status IN ('programado', 'en_proceso', 'completado', 'cancelado')
  ),
  description TEXT NOT NULL,
  work_performed TEXT,
  cost NUMERIC(12, 2) NOT NULL DEFAULT 0 CHECK (cost >= 0),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. NOTIFICATIONS
CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON UPDATE CASCADE ON DELETE CASCADE,
  type VARCHAR(50) NOT NULL,
  title VARCHAR(150) NOT NULL,
  message TEXT NOT NULL,
  reference_key VARCHAR(150),
  is_read BOOLEAN NOT NULL DEFAULT FALSE,
  read_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS uq_notifications_ref_user
  ON notifications (reference_key, COALESCE(user_id, -1))
  WHERE reference_key IS NOT NULL;

-- 12. AUDIT LOGS (Inmutable desde la interfaz)
CREATE TABLE IF NOT EXISTS audit_logs (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON UPDATE CASCADE ON DELETE SET NULL,
  action VARCHAR(80) NOT NULL,
  entity_type VARCHAR(50) NOT NULL,
  entity_id INTEGER,
  details TEXT,
  ip_address VARCHAR(64),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- ============================================================================
-- ÍNDICES PARA BÚSQUEDAS Y FILTROS FRECUENTES
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_users_role_id ON users (role_id);
CREATE INDEX IF NOT EXISTS idx_users_department_id ON users (department_id);
CREATE INDEX IF NOT EXISTS idx_assets_status ON assets (status);
CREATE INDEX IF NOT EXISTS idx_assets_category_id ON assets (category_id);
CREATE INDEX IF NOT EXISTS idx_assets_location_id ON assets (location_id);
CREATE INDEX IF NOT EXISTS idx_assignments_user_id ON assignments (user_id);
CREATE INDEX IF NOT EXISTS idx_incidents_status_priority ON incidents (status, priority);
CREATE INDEX IF NOT EXISTS idx_incidents_reported_by ON incidents (reported_by);
CREATE INDEX IF NOT EXISTS idx_maintenance_status_date ON maintenance (status, scheduled_date);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications (user_id, is_read, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_entity ON audit_logs (created_at DESC, entity_type);
