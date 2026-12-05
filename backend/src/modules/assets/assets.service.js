const db = require('../../config/db');
const AppError = require('../../utils/AppError');
const { parsePagination, buildPaginationMeta } = require('../../utils/pagination');
const { logAudit } = require('../../utils/auditLogger');
const { notifyTechAndAdmins } = require('../../utils/notificationHelper');
const assetsRepo = require('./assets.repository');

async function list(query, actor) {
  const { page, limit, offset } = parsePagination(query, 10, 100);
  const assignedUserId = actor.role === 'Usuario' ? actor.id : null;

  const { items, total } = await assetsRepo.listAssets({
    search: query.search?.trim(),
    category_id: query.category_id,
    status: query.status,
    location_id: query.location_id,
    assignedUserId,
    limit,
    offset
  });

  return {
    items,
    pagination: buildPaginationMeta(page, limit, total)
  };
}

async function getDetail(id, actor) {
  const asset = await assetsRepo.findById(id);
  if (!asset) {
    throw new AppError('Equipo no encontrado.', 404, 'NOT_FOUND');
  }

  if (actor.role === 'Usuario' && asset.current_user_id !== actor.id) {
    throw new AppError('No tienes permiso para consultar este equipo.', 403, 'FORBIDDEN');
  }

  const history = await assetsRepo.getAssetHistory(id);
  return {
    asset,
    ...history
  };
}

async function create(payload, actor, ipAddress) {
  const created = await assetsRepo.createAsset(payload);

  await logAudit({
    userId: actor.id,
    action: 'CREATE_ASSET',
    entityType: 'assets',
    entityId: created.id,
    details: `Equipo registrado: ${created.name} (${created.asset_code})`,
    ipAddress
  });

  if (created.status === 'fuera_servicio') {
    await notifyTechAndAdmins({
      type: 'asset_out_of_service',
      title: 'Equipo registrado fuera de servicio',
      message: `El equipo ${created.name} (${created.asset_code}) fue registrado en estado fuera de servicio.`,
      referencePrefix: `asset_oos:${created.id}:create`
    });
  }

  return created;
}

async function update(id, payload, actor, ipAddress) {
  const previous = await assetsRepo.findById(id);
  if (!previous) {
    throw new AppError('Equipo no encontrado.', 404, 'NOT_FOUND');
  }
  if (previous.status === 'baja') {
    throw new AppError('Un equipo dado de baja no puede editarse.', 400, 'ASSET_DECOMMISSIONED');
  }

  const updated = await assetsRepo.updateAsset(id, payload);

  await logAudit({
    userId: actor.id,
    action: 'UPDATE_ASSET',
    entityType: 'assets',
    entityId: updated.id,
    details: `Equipo actualizado: ${updated.name} (${updated.asset_code}) - Estado: ${updated.status}`,
    ipAddress
  });

  if (previous.status !== 'fuera_servicio' && updated.status === 'fuera_servicio') {
    await notifyTechAndAdmins({
      type: 'asset_out_of_service',
      title: 'Equipo fuera de servicio',
      message: `El equipo ${updated.name} (${updated.asset_code}) cambió a estado Fuera de servicio.`,
      referencePrefix: `asset_oos:${updated.id}:${Date.now()}`
    });
  }

  return updated;
}

async function decommission(id, reason, actor, ipAddress) {
  return db.withTransaction(async (client) => {
    const assetRes = await client.query(
      'SELECT id, name, asset_code, status, notes FROM assets WHERE id = $1 FOR UPDATE',
      [id]
    );
    const asset = assetRes.rows[0];
    if (!asset) {
      throw new AppError('Equipo no encontrado.', 404, 'NOT_FOUND');
    }
    if (asset.status === 'baja') {
      throw new AppError('El equipo ya se encuentra dado de baja.', 400, 'ALREADY_DECOMMISSIONED');
    }

    const activeAssignRes = await client.query(
      'SELECT id FROM assignments WHERE asset_id = $1 AND returned_at IS NULL LIMIT 1',
      [id]
    );
    if (activeAssignRes.rows.length > 0) {
      throw new AppError(
        'El equipo tiene una asignación activa. Registra primero su devolución antes de darlo de baja.',
        400,
        'ACTIVE_ASSIGNMENT_EXISTS'
      );
    }

    const updatedNotes = asset.notes
      ? `${asset.notes}\n[BAJA ${new Date().toISOString().slice(0, 10)}]: ${reason}`
      : `[BAJA ${new Date().toISOString().slice(0, 10)}]: ${reason}`;

    await client.query(
      `UPDATE assets
       SET status = 'baja', notes = $1, decommissioned_at = NOW(), updated_at = NOW()
       WHERE id = $2`,
      [updatedNotes, id]
    );

    await logAudit(
      {
        userId: actor.id,
        action: 'DECOMMISSION_ASSET',
        entityType: 'assets',
        entityId: asset.id,
        details: `Baja controlada de ${asset.name} (${asset.asset_code}). Motivo: ${reason}`,
        ipAddress
      },
      client
    );

    return assetsRepo.findById(id);
  });
}

module.exports = {
  list,
  getDetail,
  create,
  update,
  decommission
};
