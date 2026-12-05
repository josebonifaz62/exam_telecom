-- ============================================================================
-- ITManager - Datos Iniciales y Demostración Realista
-- ============================================================================
-- Credenciales de acceso iniciales (contraseñas cifradas con bcrypt):
--   Administrador : admin@itmanager.local   / Admin123*
--   Técnico       : tecnico@itmanager.local / Tecnico123*
--   Usuario       : usuario@itmanager.local / Usuario123*
-- ============================================================================

-- 1. ROLES
INSERT INTO roles (name, description) VALUES
  ('Administrador', 'Acceso completo a toda la plataforma, usuarios, auditoría y configuración.'),
  ('Técnico', 'Gestión de inventario, asignaciones, incidencias técnicas y mantenimientos.'),
  ('Usuario', 'Consulta de equipos asignados, historial propio y reporte de incidencias.')
ON CONFLICT (name) DO NOTHING;

-- 2. DEPARTAMENTOS
INSERT INTO departments (name, code, description) VALUES
  ('Tecnología de la Información', 'DEP-TI', 'Infraestructura, redes, servidores y mesa de ayuda.'),
  ('Operaciones y Logística', 'DEP-OPS', 'Coordinación operativa y control de despachos.'),
  ('Finanzas y Contabilidad', 'DEP-FIN', 'Gestión financiera, presupuestos y facturación.'),
  ('Talento Humano', 'DEP-TH', 'Administración de personal y bienestar corporativo.')
ON CONFLICT (name) DO NOTHING;

-- 3. USUARIOS INICIALES (Hashes bcrypt reales)
INSERT INTO users (full_name, email, password_hash, phone, role_id, department_id, is_active)
SELECT
  'Carlos Mendoza',
  'admin@itmanager.local',
  '$2b$10$Ndl8sgsZMVQm7fGegN8OYemt/.Qkr5AuVslbCDbecQoEiK1sRNGaC',
  'Ext. 101',
  r.id,
  d.id,
  TRUE
FROM roles r, departments d
WHERE r.name = 'Administrador' AND d.code = 'DEP-TI'
ON CONFLICT (email) DO NOTHING;

INSERT INTO users (full_name, email, password_hash, phone, role_id, department_id, is_active)
SELECT
  'Laura Fernández',
  'tecnico@itmanager.local',
  '$2b$10$huBbEESMA88IrydIjPaR4O/qV9kCMa2oFPA1cyzcuQ0XrA0bpdKci',
  'Ext. 105',
  r.id,
  d.id,
  TRUE
FROM roles r, departments d
WHERE r.name = 'Técnico' AND d.code = 'DEP-TI'
ON CONFLICT (email) DO NOTHING;

INSERT INTO users (full_name, email, password_hash, phone, role_id, department_id, is_active)
SELECT
  'Andrés Silva',
  'usuario@itmanager.local',
  '$2b$10$2K6.sElfph6zhGTD8m1y4ONbdWX3GZ0iPAAGpJXlDy9m2drJNriQO',
  'Ext. 214',
  r.id,
  d.id,
  TRUE
FROM roles r, departments d
WHERE r.name = 'Usuario' AND d.code = 'DEP-FIN'
ON CONFLICT (email) DO NOTHING;

INSERT INTO users (full_name, email, password_hash, phone, role_id, department_id, is_active)
SELECT
  'Mariana Gómez',
  'mariana.gomez@itmanager.local',
  '$2b$10$2K6.sElfph6zhGTD8m1y4ONbdWX3GZ0iPAAGpJXlDy9m2drJNriQO',
  'Ext. 308',
  r.id,
  d.id,
  TRUE
FROM roles r, departments d
WHERE r.name = 'Usuario' AND d.code = 'DEP-OPS'
ON CONFLICT (email) DO NOTHING;

-- 4. CATEGORÍAS INICIALES
INSERT INTO categories (name, description) VALUES
  ('Computadoras', 'Estaciones de escritorio y workstations corporativas.'),
  ('Laptops', 'Equipos portátiles para trabajo híbrido y gerencia.'),
  ('Impresoras', 'Impresoras multifunción láser y térmicas de red.'),
  ('Servidores', 'Servidores rack y torre de centro de datos.'),
  ('Monitores', 'Pantallas LED/IPS de escritorio para estaciones de trabajo.'),
  ('Periféricos', 'Teclados, mouse, webcams, UPS de escritorio y docking stations.'),
  ('Equipos de red', 'Switches administrables, routers, firewalls y puntos de acceso Wi-Fi.')
ON CONFLICT (name) DO NOTHING;

-- 5. UBICACIONES
INSERT INTO locations (name, location_type, building, floor, code, description) VALUES
  ('Sede Central Corporativa', 'edificio', 'Torre Norte', 'N/A', 'LOC-ED-01', 'Edificio principal administrativo.'),
  ('Piso 2 — Finanzas y TH', 'piso', 'Torre Norte', 'Piso 2', 'LOC-P2-01', 'Área administrativa financiera.'),
  ('Oficina Soporte TI 104', 'oficina', 'Torre Norte', 'Piso 1', 'LOC-OF-104', 'Almacén temporal y mesa de ayuda técnica.'),
  ('Laboratorio de Pruebas TI', 'laboratorio', 'Torre Norte', 'Piso 1', 'LOC-LAB-01', 'Banco de diagnóstico y reparación de hardware.'),
  ('Data Center Principal', 'sala_tecnica', 'Torre Norte', 'Subsuelo 1', 'LOC-ST-DC1', 'Sala climatizada con racks de servidores y core switch.'),
  ('Oficina Operaciones 302', 'oficina', 'Torre Norte', 'Piso 3', 'LOC-OF-302', 'Centro de despacho logístico.')
ON CONFLICT (code) DO NOTHING;

-- 6. EQUIPOS TECNOLÓGICOS DE DEMOSTRACIÓN
INSERT INTO assets (name, asset_code, serial_number, category_id, brand, model, purchase_date, purchase_price, location_id, status, notes)
VALUES
  (
    'Laptop Dell Latitude 5440',
    'IT-LAP-001',
    'SN-DL5440-9001',
    (SELECT id FROM categories WHERE name = 'Laptops'),
    'Dell',
    'Latitude 5440',
    '2025-02-15',
    1250.00,
    (SELECT id FROM locations WHERE code = 'LOC-P2-01'),
    'asignado',
    'Intel Core i7, 16GB RAM, 512GB NVMe.'
  ),
  (
    'Laptop Lenovo ThinkPad T14 Gen 4',
    'IT-LAP-002',
    'SN-LNVT14-9002',
    (SELECT id FROM categories WHERE name = 'Laptops'),
    'Lenovo',
    'ThinkPad T14 Gen 4',
    '2025-04-10',
    1380.00,
    (SELECT id FROM locations WHERE code = 'LOC-OF-302'),
    'asignado',
    'Equipo asignado a coordinación operativa.'
  ),
  (
    'Laptop HP EliteBook 840 G10',
    'IT-LAP-003',
    'SN-HPEB840-9003',
    (SELECT id FROM categories WHERE name = 'Laptops'),
    'HP',
    'EliteBook 840 G10',
    '2025-06-20',
    1320.00,
    (SELECT id FROM locations WHERE code = 'LOC-OF-104'),
    'disponible',
    'Lista en inventario para nueva incorporación.'
  ),
  (
    'Workstation HP ProDesk 400 G9',
    'IT-PC-004',
    'SN-HPPD400-9004',
    (SELECT id FROM categories WHERE name = 'Computadoras'),
    'HP',
    'ProDesk 400 G9',
    '2024-11-05',
    920.00,
    (SELECT id FROM locations WHERE code = 'LOC-LAB-01'),
    'mantenimiento',
    'En revisión por ruido en ventilador de fuente.'
  ),
  (
    'Servidor Dell PowerEdge R750',
    'IT-SRV-005',
    'SN-PER750-9005',
    (SELECT id FROM categories WHERE name = 'Servidores'),
    'Dell',
    'PowerEdge R750',
    '2024-08-12',
    6450.00,
    (SELECT id FROM locations WHERE code = 'LOC-ST-DC1'),
    'disponible',
    'Nodo de virtualización principal Rack A2.'
  ),
  (
    'Switch Cisco Catalyst 9200L 48P',
    'IT-NET-006',
    'SN-CSC9200-9006',
    (SELECT id FROM categories WHERE name = 'Equipos de red'),
    'Cisco',
    'Catalyst 9200L-48P',
    '2024-09-01',
    2890.00,
    (SELECT id FROM locations WHERE code = 'LOC-ST-DC1'),
    'disponible',
    'Switch de distribución Piso 2 y Piso 3.'
  ),
  (
    'Impresora Multifunción HP LaserJet Pro M428fdw',
    'IT-IMP-007',
    'SN-HPLJ428-9007',
    (SELECT id FROM categories WHERE name = 'Impresoras'),
    'HP',
    'LaserJet Pro M428fdw',
    '2023-05-18',
    540.00,
    (SELECT id FROM locations WHERE code = 'LOC-P2-01'),
    'fuera_servicio',
    'Falla en unidad fusora, pendiente de repuesto.'
  ),
  (
    'Monitor Dell UltraSharp 27" U2723QE',
    'IT-MON-008',
    'SN-DLU2723-9008',
    (SELECT id FROM categories WHERE name = 'Monitores'),
    'Dell',
    'U2723QE 4K',
    '2025-01-22',
    610.00,
    (SELECT id FROM locations WHERE code = 'LOC-OF-104'),
    'disponible',
    'Monitor 4K USB-C Hub disponible en bodega TI.'
  )
ON CONFLICT (asset_code) DO NOTHING;

-- 7. ASIGNACIONES (Activas e historial previo)
INSERT INTO assignments (asset_id, user_id, assigned_by, assigned_at, returned_at, notes, return_notes)
SELECT
  (SELECT id FROM assets WHERE asset_code = 'IT-LAP-001'),
  (SELECT id FROM users WHERE email = 'usuario@itmanager.local'),
  (SELECT id FROM users WHERE email = 'admin@itmanager.local'),
  CURRENT_DATE - INTERVAL '45 days',
  NULL,
  'Entrega inicial con cargador USB-C original y mochila.',
  NULL
WHERE NOT EXISTS (
  SELECT 1 FROM assignments WHERE asset_id = (SELECT id FROM assets WHERE asset_code = 'IT-LAP-001') AND returned_at IS NULL
);

INSERT INTO assignments (asset_id, user_id, assigned_by, assigned_at, returned_at, notes, return_notes)
SELECT
  (SELECT id FROM assets WHERE asset_code = 'IT-LAP-002'),
  (SELECT id FROM users WHERE email = 'mariana.gomez@itmanager.local'),
  (SELECT id FROM users WHERE email = 'tecnico@itmanager.local'),
  CURRENT_DATE - INTERVAL '20 days',
  NULL,
  'Equipo configurado con VPN corporativa.',
  NULL
WHERE NOT EXISTS (
  SELECT 1 FROM assignments WHERE asset_id = (SELECT id FROM assets WHERE asset_code = 'IT-LAP-002') AND returned_at IS NULL
);

INSERT INTO assignments (asset_id, user_id, assigned_by, assigned_at, returned_at, notes, return_notes)
SELECT
  (SELECT id FROM assets WHERE asset_code = 'IT-LAP-003'),
  (SELECT id FROM users WHERE email = 'usuario@itmanager.local'),
  (SELECT id FROM users WHERE email = 'admin@itmanager.local'),
  CURRENT_DATE - INTERVAL '120 days',
  NOW() - INTERVAL '50 days',
  'Asignación temporal durante proyecto contable.',
  'Devuelta en perfecto estado para reasignación.'
WHERE NOT EXISTS (
  SELECT 1 FROM assignments WHERE asset_id = (SELECT id FROM assets WHERE asset_code = 'IT-LAP-003') AND returned_at IS NOT NULL
);

-- 8. INCIDENCIAS TÉCNICAS
INSERT INTO incidents (asset_id, reported_by, assigned_to, title, description, priority, status, solution, resolved_at)
SELECT
  (SELECT id FROM assets WHERE asset_code = 'IT-IMP-007'),
  (SELECT id FROM users WHERE email = 'usuario@itmanager.local'),
  (SELECT id FROM users WHERE email = 'tecnico@itmanager.local'),
  'Atasco continuo y error de fusor 50.2',
  'La impresora del área financiera detiene los trabajos de impresión y muestra código de error 50.2 en pantalla.',
  'critica',
  'en_proceso',
  NULL,
  NULL
WHERE NOT EXISTS (SELECT 1 FROM incidents WHERE title = 'Atasco continuo y error de fusor 50.2');

INSERT INTO incidents (asset_id, reported_by, assigned_to, title, description, priority, status, solution, resolved_at)
SELECT
  (SELECT id FROM assets WHERE asset_code = 'IT-LAP-001'),
  (SELECT id FROM users WHERE email = 'usuario@itmanager.local'),
  (SELECT id FROM users WHERE email = 'tecnico@itmanager.local'),
  'Actualización de certificado VPN corporativo',
  'El cliente VPN solicita renovación de certificado raíz para acceder al ERP interno.',
  'media',
  'resuelta',
  'Se instaló el certificado actualizado y se validó la conexión remota.',
  NOW() - INTERVAL '5 days'
WHERE NOT EXISTS (SELECT 1 FROM incidents WHERE title = 'Actualización de certificado VPN corporativo');

INSERT INTO incidents (asset_id, reported_by, assigned_to, title, description, priority, status, solution, resolved_at)
SELECT
  (SELECT id FROM assets WHERE asset_code = 'IT-PC-004'),
  (SELECT id FROM users WHERE email = 'mariana.gomez@itmanager.local'),
  NULL,
  'Ruido anormal en ventilador al iniciar',
  'La estación de trabajo emite vibración constante durante los primeros minutos de encendido.',
  'alta',
  'pendiente',
  NULL,
  NULL
WHERE NOT EXISTS (SELECT 1 FROM incidents WHERE title = 'Ruido anormal en ventilador al iniciar');

-- 9. COMENTARIOS DE INCIDENCIAS
INSERT INTO incident_comments (incident_id, user_id, comment)
SELECT
  i.id,
  (SELECT id FROM users WHERE email = 'tecnico@itmanager.local'),
  'Se realizó inspección física: unidad fusora dañada. Se solicita repuesto a proveedor.'
FROM incidents i
WHERE i.title = 'Atasco continuo y error de fusor 50.2'
  AND NOT EXISTS (SELECT 1 FROM incident_comments WHERE incident_id = i.id);

-- 10. MANTENIMIENTOS
INSERT INTO maintenance (asset_id, technician_id, maintenance_type, scheduled_date, status, description, work_performed, cost)
SELECT
  (SELECT id FROM assets WHERE asset_code = 'IT-PC-004'),
  (SELECT id FROM users WHERE email = 'tecnico@itmanager.local'),
  'correctivo',
  CURRENT_DATE + INTERVAL '2 days',
  'programado',
  'Limpieza interna, reemplazo de ventilador y verificación de fuente de poder.',
  NULL,
  0.00
WHERE NOT EXISTS (
  SELECT 1 FROM maintenance WHERE asset_id = (SELECT id FROM assets WHERE asset_code = 'IT-PC-004') AND status = 'programado'
);

INSERT INTO maintenance (asset_id, technician_id, maintenance_type, scheduled_date, completed_at, status, description, work_performed, cost)
SELECT
  (SELECT id FROM assets WHERE asset_code = 'IT-SRV-005'),
  (SELECT id FROM users WHERE email = 'tecnico@itmanager.local'),
  'preventivo',
  CURRENT_DATE - INTERVAL '18 days',
  NOW() - INTERVAL '18 days',
  'completado',
  'Mantenimiento preventivo trimestral de servidor rack: firmware, limpieza de filtros y revisión RAID.',
  'Actualización de BIOS/iDRAC ejecutada sin incidentes. Discos RAID 10 en estado óptimo.',
  145.00
WHERE NOT EXISTS (
  SELECT 1 FROM maintenance WHERE asset_id = (SELECT id FROM assets WHERE asset_code = 'IT-SRV-005') AND status = 'completado'
);

-- 11. NOTIFICACIONES INICIALES
INSERT INTO notifications (user_id, type, title, message, reference_key, is_read)
SELECT
  u.id,
  'asset_out_of_service',
  'Equipo fuera de servicio',
  'La impresora HP LaserJet Pro M428fdw (IT-IMP-007) se encuentra fuera de servicio por falla en fusor.',
  'seed_oos_imp007:u' || u.id,
  FALSE
FROM users u
INNER JOIN roles r ON r.id = u.role_id
WHERE r.name IN ('Administrador', 'Técnico')
ON CONFLICT DO NOTHING;

-- 12. AUDITORÍA INICIAL
INSERT INTO audit_logs (user_id, action, entity_type, entity_id, details, ip_address)
SELECT
  (SELECT id FROM users WHERE email = 'admin@itmanager.local'),
  'SYSTEM_SEED',
  'auth',
  NULL,
  'Inicialización de base de datos ITManager con catálogo y cuentas base.',
  '127.0.0.1'
WHERE NOT EXISTS (SELECT 1 FROM audit_logs WHERE action = 'SYSTEM_SEED');
