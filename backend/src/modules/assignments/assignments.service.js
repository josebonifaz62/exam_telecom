const db = require('../../config/db');
const AppError = require('../../utils/AppError');
const { parsePagination, buildPaginationMeta } = require('../../utils/pagination');
const { logAudit } = require('../../utils/auditLogger');
const { notifyTechAndAdmins } = require('../../utils/notificationHelper');
const assignRepo = require('./assignments.repository');

async function list(query, actor) {
  const { page, limit, offset } = parsePagination(query, 10, 100);
  const userId = actor.role === 'Usuario' ? actor.id : null;

  const { items, total } = await assignRepo.listAssignments({
    search: query.search?.trim(),
    status: query.status || 'active',
    userId,
    limit,
    offset
  });

  return {
    items,
    pagination: buildPaginationMeta(page, limit, total)
  };
}

async function createAssignment({ asset_id, user_id, assigned_at, notes }, actor, ipAddress) {
  return db.withTransaction(async (client) => {
    const assetRes = await client.query(
      'SELECT id, name, asset_code, status FROM assets WHERE id = $1 FOR UPDATE',
      [asset_id]
    );
    const asset = assetRes.rows[0];
    if (!asset) {
      throw new AppError('Equipo no encontrado.', 404, 'NOT_FOUND');
    }

    if (asset.status === 'mantenimiento') {
      throw new AppError('Un equipo en mantenimiento no puede ser asignado.', 400, 'ASSET_IN_MAINTENANCE');
    }
    if (asset.status !== 'disponible') {
      throw new AppError(
        `El equipo no está disponible para asignar (estado actual: ${asset.status}).`,
        400,
        'ASSET_NOT_AVAILABLE'
      );
    }

    const activeRes = await client.query(
      'SELECT id FROM assignments WHERE asset_id = $1 AND returned_at IS NULL LIMIT 1',
      [asset_id]
    );
    if (activeRes.rows.length > 0) {
      throw new AppError(
        'Este equipo ya tiene una asignación activa vigente.',
        409,
        'ALREADY_ASSIGNED'
      );
    }

    const userRes = await client.query(
      'SELECT id, full_name, is_active FROM users WHERE id = $1',
      [user_id]
    );
    const targetUser = userRes.rows[0];
    if (!targetUser) {
      throw new AppError('Usuario receptor no encontrado.', 404, 'USER_NOT_FOUND');
    }
    if (!targetUser.is_active) {
      throw new AppError('No se puede asignar un equipo a un usuario inactivo.', 400, 'USER_INACTIVE');
    }

    const insertRes = await client.query(
      `INSERT INTO assignments (asset_id, user_id, assigned_by, assigned_at, notes)
       VALUES ($1, $2, $3, $4, $5)
       RETURNING id, asset_id, user_id, assigned_by, assigned_at, notes`,
      [asset_id, user_id, actor.id, assigned_at || new Date(), notes || null]
    );

    await client.query(
      "UPDATE assets SET status = 'asignado', updated_at = NOW() WHERE id = $1",
      [asset_id]
    );

    await logAudit(
      {
        userId: actor.id,
        action: 'ASSIGN_ASSET',
        entityType: 'assignments',
        entityId: insertRes.rows[0].id,
        details: `Equipo ${asset.name} (${asset.asset_code}) asignado a ${targetUser.full_name}`,
        ipAddress
      },
      client
    );

    return insertRes.rows[0];
  });
}

async function returnAssignment(assignmentId, { resulting_status = 'disponible', return_notes }, actor, ipAddress) {
  return db.withTransaction(async (client) => {
    const assignRes = await client.query(
      `SELECT asg.id, asg.asset_id, asg.user_id, asg.returned_at,
              ast.name AS asset_name, ast.asset_code,
              u.full_name AS user_name
       FROM assignments asg
       INNER JOIN assets ast ON ast.id = asg.asset_id
       INNER JOIN users u ON u.id = asg.user_id
       WHERE asg.id = $1
       FOR UPDATE OF asg`,
      [assignmentId]
    );

    const assignment = assignRes.rows[0];
    if (!assignment) {
      throw new AppError('Asignación no encontrada.', 404, 'NOT_FOUND');
    }
    if (assignment.returned_at) {
      throw new AppError('Esta asignación ya fue devuelta anteriormente.', 400, 'ALREADY_RETURNED');
    }

    const updatedAssign = await client.query(
      `UPDATE assignments
       SET returned_at = NOW(), return_notes = $1, updated_at = NOW()
       WHERE id = $2
       RETURNING id, asset_id, user_id, assigned_at, returned_at, return_notes`,
      [return_notes || null, assignmentId]
    );

    await client.query(
      'UPDATE assets SET status = $1, updated_at = NOW() WHERE id = $2',
      [resulting_status, assignment.asset_id]
    );

    await notifyTechAndAdmins(
      {
        type: 'asset_returned',
        title: 'Devolución de equipo registrada',
        message: `${assignment.user_name} devolvió ${assignment.asset_name} (${assignment.asset_code}). Estado: ${resulting_status}.`,
        referencePrefix: `return:${assignment.id}`
      },
      client
    );

    if (resulting_status === 'fuera_servicio') {
      await notifyTechAndAdmins(
        {
          type: 'asset_out_of_service',
          title: 'Equipo devuelto fuera de servicio',
          message: `El equipo ${assignment.asset_name} (${assignment.asset_code}) quedó marcado como Fuera de servicio tras su devolución.`,
          referencePrefix: `return_oos:${assignment.id}`
        },
        client
      );
    }

    await logAudit(
      {
        userId: actor.id,
        action: 'RETURN_ASSET',
        entityType: 'assignments',
        entityId: assignment.id,
        details: `Devolución de ${assignment.asset_name} (${assignment.asset_code}) desde ${assignment.user_name}. Estado resultante: ${resulting_status}`,
        ipAddress
      },
      client
    );

    return updatedAssign.rows[0];
  });
}

module.exports = {
  list,
  createAssignment,
  returnAssignment
};
