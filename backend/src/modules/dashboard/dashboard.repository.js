const db = require('../../config/db');

async function getSummary(actor) {
  const isStandardUser = actor.role === 'Usuario';

  const assetKpisQuery = isStandardUser
    ? db.query(
        `SELECT
           COUNT(*)::int AS total_assets,
           0::int AS available_assets,
           COUNT(*) FILTER (WHERE a.status = 'asignado')::int AS assigned_assets,
           COUNT(*) FILTER (WHERE a.status = 'mantenimiento')::int AS maintenance_assets,
           COUNT(*) FILTER (WHERE a.status = 'fuera_servicio')::int AS out_of_service_assets
         FROM assignments asg
         INNER JOIN assets a ON a.id = asg.asset_id
         WHERE asg.user_id = $1 AND asg.returned_at IS NULL`,
        [actor.id]
      )
    : db.query(
        `SELECT
           COUNT(*) FILTER (WHERE status <> 'baja')::int AS total_assets,
           COUNT(*) FILTER (WHERE status = 'disponible')::int AS available_assets,
           COUNT(*) FILTER (WHERE status = 'asignado')::int AS assigned_assets,
           COUNT(*) FILTER (WHERE status = 'mantenimiento')::int AS maintenance_assets,
           COUNT(*) FILTER (WHERE status = 'fuera_servicio')::int AS out_of_service_assets
         FROM assets`
      );

  const incidentKpisQuery = isStandardUser
    ? db.query(
        `SELECT
           COUNT(*) FILTER (WHERE status IN ('pendiente', 'asignada'))::int AS pending_incidents,
           COUNT(*) FILTER (WHERE status = 'en_proceso')::int AS in_progress_incidents,
           COUNT(*) FILTER (WHERE status = 'resuelta')::int AS resolved_incidents
         FROM incidents
         WHERE reported_by = $1`,
        [actor.id]
      )
    : db.query(
        `SELECT
           COUNT(*) FILTER (WHERE status IN ('pendiente', 'asignada'))::int AS pending_incidents,
           COUNT(*) FILTER (WHERE status = 'en_proceso')::int AS in_progress_incidents,
           COUNT(*) FILTER (WHERE status = 'resuelta')::int AS resolved_incidents
         FROM incidents`
      );

  const upcomingMaintQuery = db.query(
    `SELECT COUNT(*)::int AS upcoming_maintenance
     FROM maintenance
     WHERE status IN ('programado', 'en_proceso')
       AND scheduled_date BETWEEN CURRENT_DATE AND (CURRENT_DATE + INTERVAL '30 days')`
  );

  const categoryChartQuery = db.query(
    `SELECT c.name AS category, COUNT(a.id)::int AS total
     FROM categories c
     LEFT JOIN assets a ON a.category_id = c.id AND a.status <> 'baja'
     GROUP BY c.id, c.name
     ORDER BY total DESC, c.name ASC`
  );

  const incidentsChartQuery = db.query(
    `SELECT
       s.status,
       s.status_label,
       COUNT(i.id)::int AS total
     FROM (
       VALUES
         ('pendiente', 'Pendiente'),
         ('asignada', 'Asignada'),
         ('en_proceso', 'En proceso'),
         ('resuelta', 'Resuelta')
     ) AS s(status, status_label)
     LEFT JOIN incidents i ON i.status = s.status ${isStandardUser ? 'AND i.reported_by = $1' : ''}
     GROUP BY s.status, s.status_label`,
    isStandardUser ? [actor.id] : []
  );

  const maintenanceChartQuery = db.query(
    `SELECT
       TO_CHAR(DATE_TRUNC('month', scheduled_date), 'YYYY-MM') AS month,
       COUNT(*)::int AS total
     FROM maintenance
     WHERE scheduled_date >= (DATE_TRUNC('month', CURRENT_DATE) - INTERVAL '5 months')
     GROUP BY DATE_TRUNC('month', scheduled_date)
     ORDER BY DATE_TRUNC('month', scheduled_date) ASC`
  );

  const recentActivitiesQuery = isStandardUser
    ? db.query(
        `SELECT a.action, a.entity_type, a.details, a.created_at, u.full_name AS user_name
         FROM audit_logs a
         LEFT JOIN users u ON u.id = a.user_id
         WHERE a.user_id = $1
         ORDER BY a.created_at DESC
         LIMIT 6`,
        [actor.id]
      )
    : db.query(
        `SELECT a.action, a.entity_type, a.details, a.created_at, u.full_name AS user_name
         FROM audit_logs a
         LEFT JOIN users u ON u.id = a.user_id
         ORDER BY a.created_at DESC
         LIMIT 6`
      );

  const alertsQuery = db.query(
    `SELECT
       CASE WHEN type IN ('incident_critical', 'asset_out_of_service') THEN 'danger' ELSE 'warning' END AS severity,
       type AS category,
       title,
       message,
       created_at
     FROM notifications
     WHERE (user_id = $1 OR user_id IS NULL) AND is_read = FALSE
     ORDER BY created_at DESC
     LIMIT 5`,
    [actor.id]
  );

  const [
    assetKpis,
    incidentKpis,
    upcomingMaint,
    catChart,
    incChart,
    maintChart,
    activities,
    alerts
  ] = await Promise.all([
    assetKpisQuery,
    incidentKpisQuery,
    upcomingMaintQuery,
    categoryChartQuery,
    incidentsChartQuery,
    maintenanceChartQuery,
    recentActivitiesQuery,
    alertsQuery
  ]);

  return {
    kpis: {
      ...(assetKpis.rows[0] || {}),
      ...(incidentKpis.rows[0] || {}),
      upcoming_maintenance: isStandardUser ? 0 : (upcomingMaint.rows[0]?.upcoming_maintenance || 0)
    },
    charts: {
      assets_by_category: catChart.rows,
      incidents_by_status: incChart.rows,
      maintenance_by_month: maintChart.rows
    },
    recent_activities: activities.rows,
    important_alerts: alerts.rows
  };
}

module.exports = {
  getSummary
};
