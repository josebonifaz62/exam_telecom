const db = require('../../config/db');

function buildDateAndFilterClause({ start_date, end_date, category_id, department_id }, dateColumn, options = {}) {
  const conditions = [];
  const params = [];

  if (start_date) {
    params.push(start_date);
    conditions.push(`${dateColumn} >= $${params.length}::date`);
  }
  if (end_date) {
    params.push(end_date);
    conditions.push(`${dateColumn} <= ($${params.length}::date + INTERVAL '1 day' - INTERVAL '1 second')`);
  }
  if (category_id && options.categoryColumn) {
    params.push(Number(category_id));
    conditions.push(`${options.categoryColumn} = $${params.length}`);
  }
  if (department_id && options.departmentColumn) {
    params.push(Number(department_id));
    conditions.push(`${options.departmentColumn} = $${params.length}`);
  }

  return { conditions, params };
}

async function getReportData(type, filters = {}) {
  switch (type) {
    case 'general_inventory': {
      const { conditions, params } = buildDateAndFilterClause(filters, 'a.created_at', {
        categoryColumn: 'a.category_id',
        departmentColumn: 'u.department_id'
      });
      const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
      const res = await db.query(
        `SELECT a.asset_code, a.name, a.brand, a.model, a.serial_number,
                c.name AS category, l.name AS location, a.status,
                COALESCE(u.full_name, 'Sin asignar') AS assigned_to,
                COALESCE(a.purchase_price::text, '0.00') AS purchase_price
         FROM assets a
         INNER JOIN categories c ON c.id = a.category_id
         INNER JOIN locations l ON l.id = a.location_id
         LEFT JOIN assignments asg ON asg.asset_id = a.id AND asg.returned_at IS NULL
         LEFT JOIN users u ON u.id = asg.user_id
         ${where}
         ORDER BY a.asset_code ASC`,
        params
      );
      return {
        title: 'Inventario General de Equipos',
        columns: [
          { key: 'asset_code', label: 'Código' },
          { key: 'name', label: 'Equipo' },
          { key: 'brand', label: 'Marca' },
          { key: 'model', label: 'Modelo' },
          { key: 'category', label: 'Categoría' },
          { key: 'location', label: 'Ubicación' },
          { key: 'status', label: 'Estado' },
          { key: 'assigned_to', label: 'Asignado a' },
          { key: 'purchase_price', label: 'Precio (USD)' }
        ],
        rows: res.rows
      };
    }

    case 'assets_by_category': {
      const { conditions, params } = buildDateAndFilterClause(filters, 'a.created_at', {
        categoryColumn: 'c.id'
      });
      const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
      const res = await db.query(
        `SELECT c.name AS category,
                COUNT(a.id)::int AS total,
                COUNT(a.id) FILTER (WHERE a.status = 'disponible')::int AS disponibles,
                COUNT(a.id) FILTER (WHERE a.status = 'asignado')::int AS asignados,
                COUNT(a.id) FILTER (WHERE a.status = 'mantenimiento')::int AS mantenimiento,
                COUNT(a.id) FILTER (WHERE a.status = 'fuera_servicio')::int AS fuera_servicio
         FROM categories c
         LEFT JOIN assets a ON a.category_id = c.id AND a.status <> 'baja'
         ${where}
         GROUP BY c.id, c.name
         ORDER BY total DESC, c.name ASC`,
        params
      );
      return {
        title: 'Equipos por Categoría',
        columns: [
          { key: 'category', label: 'Categoría' },
          { key: 'total', label: 'Total Activos' },
          { key: 'disponibles', label: 'Disponibles' },
          { key: 'asignados', label: 'Asignados' },
          { key: 'mantenimiento', label: 'Mantenimiento' },
          { key: 'fuera_servicio', label: 'Fuera de servicio' }
        ],
        rows: res.rows
      };
    }

    case 'assets_by_department': {
      const { conditions, params } = buildDateAndFilterClause(filters, 'asg.assigned_at', {
        categoryColumn: 'a.category_id',
        departmentColumn: 'd.id'
      });
      conditions.push('asg.returned_at IS NULL');
      const where = `WHERE ${conditions.join(' AND ')}`;
      const res = await db.query(
        `SELECT COALESCE(d.name, 'Sin departamento') AS department,
                COUNT(asg.id)::int AS assigned_count,
                STRING_AGG(a.asset_code || ' (' || a.name || ')', ', ') AS assets_list
         FROM assignments asg
         INNER JOIN assets a ON a.id = asg.asset_id
         INNER JOIN users u ON u.id = asg.user_id
         LEFT JOIN departments d ON d.id = u.department_id
         ${where}
         GROUP BY d.id, d.name
         ORDER BY assigned_count DESC`,
        params
      );
      return {
        title: 'Equipos Asignados por Departamento',
        columns: [
          { key: 'department', label: 'Departamento' },
          { key: 'assigned_count', label: 'Cantidad Asignada' },
          { key: 'assets_list', label: 'Detalle de Equipos' }
        ],
        rows: res.rows
      };
    }

    case 'assigned_assets': {
      const { conditions, params } = buildDateAndFilterClause(filters, 'asg.assigned_at', {
        categoryColumn: 'a.category_id',
        departmentColumn: 'u.department_id'
      });
      conditions.push('asg.returned_at IS NULL');
      const where = `WHERE ${conditions.join(' AND ')}`;
      const res = await db.query(
        `SELECT a.asset_code, a.name AS asset_name, c.name AS category,
                u.full_name AS assigned_to, COALESCE(d.name, '—') AS department,
                TO_CHAR(asg.assigned_at, 'YYYY-MM-DD') AS assigned_date
         FROM assignments asg
         INNER JOIN assets a ON a.id = asg.asset_id
         INNER JOIN categories c ON c.id = a.category_id
         INNER JOIN users u ON u.id = asg.user_id
         LEFT JOIN departments d ON d.id = u.department_id
         ${where}
         ORDER BY asg.assigned_at DESC`,
        params
      );
      return {
        title: 'Equipos Actualmente Asignados',
        columns: [
          { key: 'asset_code', label: 'Código' },
          { key: 'asset_name', label: 'Equipo' },
          { key: 'category', label: 'Categoría' },
          { key: 'assigned_to', label: 'Usuario' },
          { key: 'department', label: 'Departamento' },
          { key: 'assigned_date', label: 'Fecha Asignación' }
        ],
        rows: res.rows
      };
    }

    case 'assets_in_maintenance': {
      const { conditions, params } = buildDateAndFilterClause(filters, 'm.scheduled_date', {
        categoryColumn: 'a.category_id'
      });
      conditions.push("(a.status = 'mantenimiento' OR m.status IN ('programado', 'en_proceso'))");
      const where = `WHERE ${conditions.join(' AND ')}`;
      const res = await db.query(
        `SELECT a.asset_code, a.name AS asset_name, m.maintenance_type,
                m.status, TO_CHAR(m.scheduled_date, 'YYYY-MM-DD') AS scheduled_date,
                COALESCE(t.full_name, 'Sin asignar') AS technician
         FROM maintenance m
         INNER JOIN assets a ON a.id = m.asset_id
         LEFT JOIN users t ON t.id = m.technician_id
         ${where}
         ORDER BY m.scheduled_date ASC`,
        params
      );
      return {
        title: 'Equipos en Mantenimiento',
        columns: [
          { key: 'asset_code', label: 'Código' },
          { key: 'asset_name', label: 'Equipo' },
          { key: 'maintenance_type', label: 'Tipo' },
          { key: 'status', label: 'Estado' },
          { key: 'scheduled_date', label: 'Fecha Programada' },
          { key: 'technician', label: 'Técnico' }
        ],
        rows: res.rows
      };
    }

    case 'incidents_history': {
      const { conditions, params } = buildDateAndFilterClause(filters, 'i.created_at', {
        categoryColumn: 'a.category_id',
        departmentColumn: 'rb.department_id'
      });
      const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
      const res = await db.query(
        `SELECT i.id, a.asset_code, i.title, i.priority, i.status,
                rb.full_name AS reported_by,
                COALESCE(at_u.full_name, 'Sin asignar') AS technician,
                TO_CHAR(i.created_at, 'YYYY-MM-DD HH24:MI') AS created_at
         FROM incidents i
         INNER JOIN assets a ON a.id = i.asset_id
         INNER JOIN users rb ON rb.id = i.reported_by
         LEFT JOIN users at_u ON at_u.id = i.assigned_to
         ${where}
         ORDER BY i.created_at DESC`,
        params
      );
      return {
        title: 'Historial de Incidencias Técnicas',
        columns: [
          { key: 'id', label: 'Ticket #' },
          { key: 'asset_code', label: 'Equipo' },
          { key: 'title', label: 'Asunto' },
          { key: 'priority', label: 'Prioridad' },
          { key: 'status', label: 'Estado' },
          { key: 'reported_by', label: 'Reportado por' },
          { key: 'technician', label: 'Técnico' },
          { key: 'created_at', label: 'Fecha' }
        ],
        rows: res.rows
      };
    }

    case 'incidents_by_priority': {
      const { conditions, params } = buildDateAndFilterClause(filters, 'i.created_at', {
        categoryColumn: 'a.category_id'
      });
      const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
      const res = await db.query(
        `SELECT p.priority,
                COUNT(i.id)::int AS total,
                COUNT(i.id) FILTER (WHERE i.status = 'pendiente')::int AS pendientes,
                COUNT(i.id) FILTER (WHERE i.status IN ('asignada', 'en_proceso'))::int AS en_atencion,
                COUNT(i.id) FILTER (WHERE i.status = 'resuelta')::int AS resueltas
         FROM (VALUES ('critica'), ('alta'), ('media'), ('baja')) AS p(priority)
         LEFT JOIN incidents i ON i.priority = p.priority
         LEFT JOIN assets a ON a.id = i.asset_id
         ${where}
         GROUP BY p.priority`,
        params
      );
      return {
        title: 'Incidencias por Prioridad',
        columns: [
          { key: 'priority', label: 'Prioridad' },
          { key: 'total', label: 'Total' },
          { key: 'pendientes', label: 'Pendientes' },
          { key: 'en_atencion', label: 'En atención' },
          { key: 'resueltas', label: 'Resueltas' }
        ],
        rows: res.rows
      };
    }

    case 'maintenance_costs': {
      const { conditions, params } = buildDateAndFilterClause(filters, 'm.scheduled_date', {
        categoryColumn: 'a.category_id'
      });
      const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
      const res = await db.query(
        `SELECT a.asset_code, a.name AS asset_name, m.maintenance_type, m.status,
                TO_CHAR(m.scheduled_date, 'YYYY-MM-DD') AS scheduled_date,
                COALESCE(m.cost, 0)::numeric(12,2)::text AS cost,
                COALESCE(m.work_performed, m.description) AS detail
         FROM maintenance m
         INNER JOIN assets a ON a.id = m.asset_id
         ${where}
         ORDER BY m.scheduled_date DESC`,
        params
      );
      return {
        title: 'Costos de Mantenimiento',
        columns: [
          { key: 'asset_code', label: 'Código' },
          { key: 'asset_name', label: 'Equipo' },
          { key: 'maintenance_type', label: 'Tipo' },
          { key: 'status', label: 'Estado' },
          { key: 'scheduled_date', label: 'Fecha' },
          { key: 'cost', label: 'Costo (USD)' },
          { key: 'detail', label: 'Detalle' }
        ],
        rows: res.rows
      };
    }

    default:
      return null;
  }
}

module.exports = {
  getReportData
};
