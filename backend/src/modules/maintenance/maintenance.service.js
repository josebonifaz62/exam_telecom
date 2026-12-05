const db = require('../../config/db');
const AppError = require('../../utils/AppError');
const { parsePagination, buildPaginationMeta } = require('../../utils/pagination');
const { logAudit } = require('../../utils/auditLogger');
const { createNotification, notifyTechAndAdmins } = require('../../utils/notificationHelper');
const maintRepo = require('./maintenance.repository');

async function list(query) {
  const { page, limit, offset } = parsePagination(query, 10, 100);
  const { items, total } = await maintRepo.listMaintenance({
    search: query.search?.trim(),
    maintenance_type: query.maintenance_type,
    status: query.status,
    limit,
    offset
  });
  return {
    items,
    pagination: buildPaginationMeta(page, limit, total)
  };
}

async function schedule({ asset_id, technician_id, maintenance_type, scheduled_date, description }, actor, ipAddress) {
  return db.withTransaction(async (client) => {
    const assetRes = await client.query(
      'SELECT id, name, asset_code, status FROM assets WHERE id = $1 FOR UPDATE',
      [asset_id]
    );
    const asset = assetRes.rows[0];
    if (!asset) {
      throw new AppError('Equipo no encontrado.', 404, 'NOT_FOUND');
    }
    if (asset.status === 'baja') {
      throw new AppError('No se puede programar mantenimiento para un equipo dado de baja.', 400, 'ASSET_DECOMMISSIONED');
    }

    const insertRes = await client.query(
      `INSERT INTO maintenance (asset_id, technician_id, maintenance_type, scheduled_date, status, description)
       VALUES ($1, $2, $3, $4, 'programado', $5)
       RETURNING id, asset_id, technician_id, maintenance_type, scheduled_date, status, description, cost`,
      [asset_id, technician_id, maintenance_type, scheduled_date, description]
    );

    const maint = insertRes.rows[0];

    await client.query(
      "UPDATE assets SET status = 'mantenimiento', updated_at = NOW() WHERE id = $1",
      [asset_id]
    );

    // Alerta si la fecha es dentro de los próximos 7 días (sin duplicar)
    const diffDays = (new Date(scheduled_date) - new Date()) / (1000 * 60 * 60 * 24);
    if (diffDays <= 7) {
      await createNotification(
        {
          userId: technician_id,
          type: 'maintenance_upcoming',
          title: 'Mantenimiento próximo programado',
          message: `Mantenimiento ${maintenance_type} programado para ${asset.name} (${asset.asset_code}) el ${String(scheduled_date).slice(0, 10)}.`,
          referenceKey: `maint_upcoming:${maint.id}:u${technician_id}`
        },
        client
      );
    }

    await logAudit(
      {
        userId: actor.id,
        action: 'SCHEDULE_MAINTENANCE',
        entityType: 'maintenance',
        entityId: maint.id,
        details: `Mantenimiento ${maintenance_type} programado para ${asset.name} (${asset.asset_code}) el ${String(scheduled_date).slice(0, 10)}`,
        ipAddress
      },
      client
    );

    return maint;
  });
}

async function complete(id, { work_performed, cost = 0, resulting_asset_status = 'disponible' }, actor, ipAddress) {
  return db.withTransaction(async (client) => {
    const maintRes = await client.query(
      `SELECT m.id, m.asset_id, m.status, m.maintenance_type,
              ast.name AS asset_name, ast.asset_code
       FROM maintenance m
       INNER JOIN assets ast ON ast.id = m.asset_id
       WHERE m.id = $1
       FOR UPDATE OF m`,
      [id]
    );

    const maint = maintRes.rows[0];
    if (!maint) {
      throw new AppError('Registro de mantenimiento no encontrado.', 404, 'NOT_FOUND');
    }
    if (maint.status === 'completado') {
      throw new AppError('Este mantenimiento ya fue completado.', 400, 'ALREADY_COMPLETED');
    }

    const updatedRes = await client.query(
      `UPDATE maintenance
       SET status = 'completado',
           work_performed = $1,
           cost = $2,
           completed_at = NOW(),
           updated_at = NOW()
       WHERE id = $3
       RETURNING id, asset_id, maintenance_type, status, work_performed, cost, completed_at`,
      [work_performed, cost, id]
    );

    await client.query(
      'UPDATE assets SET status = $1, updated_at = NOW() WHERE id = $2',
      [resulting_asset_status, maint.asset_id]
    );

    await notifyTechAndAdmins(
      {
        type: 'maintenance_completed',
        title: 'Mantenimiento completado',
        message: `Finalizó el mantenimiento ${maint.maintenance_type} de ${maint.asset_name} (${maint.asset_code}). Costo: $${Number(cost).toFixed(2)}.`,
        referencePrefix: `maint_done:${maint.id}`
      },
      client
    );

    if (resulting_asset_status === 'fuera_servicio') {
      await notifyTechAndAdmins(
        {
          type: 'asset_out_of_service',
          title: 'Equipo marcado fuera de servicio',
          message: `${maint.asset_name} (${maint.asset_code}) quedó fuera de servicio al finalizar el mantenimiento.`,
          referencePrefix: `maint_oos:${maint.id}`
        },
        client
      );
    }

    await logAudit(
      {
        userId: actor.id,
        action: 'COMPLETE_MAINTENANCE',
        entityType: 'maintenance',
        entityId: maint.id,
        details: `Mantenimiento #${maint.id} completado para ${maint.asset_code}. Costo: $${Number(cost).toFixed(2)}. Estado equipo: ${resulting_asset_status}`,
        ipAddress
      },
      client
    );

    return updatedRes.rows[0];
  });
}

module.exports = {
  list,
  schedule,
  complete
};
