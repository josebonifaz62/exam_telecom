const AppError = require('../../utils/AppError');
const { parsePagination, buildPaginationMeta } = require('../../utils/pagination');
const { logAudit } = require('../../utils/auditLogger');
const { createNotification, notifyTechAndAdmins } = require('../../utils/notificationHelper');
const incidentsRepo = require('./incidents.repository');

async function list(query, actor) {
  const { page, limit, offset } = parsePagination(query, 10, 100);
  const reportedBy = actor.role === 'Usuario' ? actor.id : null;

  const { items, total } = await incidentsRepo.listIncidents({
    search: query.search?.trim(),
    status: query.status,
    priority: query.priority,
    reportedBy,
    limit,
    offset
  });

  return {
    items,
    pagination: buildPaginationMeta(page, limit, total)
  };
}

async function getDetail(id, actor) {
  const incident = await incidentsRepo.findById(id);
  if (!incident) {
    throw new AppError('Incidencia no encontrada.', 404, 'NOT_FOUND');
  }
  if (actor.role === 'Usuario' && incident.reported_by !== actor.id) {
    throw new AppError('No tienes permiso para ver esta incidencia.', 403, 'FORBIDDEN');
  }

  const comments = await incidentsRepo.getComments(id);
  return { incident, comments };
}

async function create(payload, actor, ipAddress) {
  const created = await incidentsRepo.createIncident({
    ...payload,
    reported_by: actor.id
  });

  await logAudit({
    userId: actor.id,
    action: 'CREATE_INCIDENT',
    entityType: 'incidents',
    entityId: created.id,
    details: `Incidencia #${created.id} (${created.priority}): ${created.title} - Equipo ${created.asset_code}`,
    ipAddress
  });

  if (created.priority === 'critica') {
    await notifyTechAndAdmins({
      type: 'incident_critical',
      title: `Incidencia crítica #${created.id}`,
      message: `${created.title} en equipo ${created.asset_name} (${created.asset_code}). Reportado por ${actor.full_name}.`,
      referencePrefix: `incident_crit:${created.id}`
    });
  }

  return created;
}

async function update(id, payload, actor, ipAddress) {
  const existing = await incidentsRepo.findById(id);
  if (!existing) {
    throw new AppError('Incidencia no encontrada.', 404, 'NOT_FOUND');
  }

  const nextAssignedTo = payload.assigned_to !== undefined ? payload.assigned_to : existing.assigned_to;
  let nextStatus = payload.status || existing.status;

  if (nextAssignedTo && nextStatus === 'pendiente') {
    nextStatus = 'asignada';
  }

  const resolvedAt =
    nextStatus === 'resuelta' ? existing.resolved_at || new Date() : null;

  const updated = await incidentsRepo.updateIncident(id, {
    assigned_to: nextAssignedTo,
    status: nextStatus,
    solution: payload.solution !== undefined ? payload.solution : existing.solution,
    resolved_at: resolvedAt
  });

  if (nextAssignedTo && Number(nextAssignedTo) !== Number(existing.assigned_to)) {
    await createNotification({
      userId: Number(nextAssignedTo),
      type: 'incident_assigned',
      title: `Incidencia #${updated.id} asignada`,
      message: `Se te asignó la incidencia "${updated.title}" (${updated.asset_code}, prioridad ${updated.priority}).`,
      referenceKey: `incident_assign:${updated.id}:u${nextAssignedTo}`
    });
  }

  await logAudit({
    userId: actor.id,
    action: 'UPDATE_INCIDENT',
    entityType: 'incidents',
    entityId: updated.id,
    details: `Incidencia #${updated.id} actualizada a estado "${updated.status}"`,
    ipAddress
  });

  return updated;
}

async function addComment(incidentId, commentText, actor, ipAddress) {
  const existing = await incidentsRepo.findById(incidentId);
  if (!existing) {
    throw new AppError('Incidencia no encontrada.', 404, 'NOT_FOUND');
  }
  if (actor.role === 'Usuario' && existing.reported_by !== actor.id) {
    throw new AppError('No tienes permiso para comentar en esta incidencia.', 403, 'FORBIDDEN');
  }

  const comment = await incidentsRepo.addComment({
    incident_id: incidentId,
    user_id: actor.id,
    comment: commentText
  });

  await logAudit({
    userId: actor.id,
    action: 'COMMENT_INCIDENT',
    entityType: 'incidents',
    entityId: existing.id,
    details: `Nuevo comentario en incidencia #${existing.id}`,
    ipAddress
  });

  return comment;
}

module.exports = {
  list,
  getDetail,
  create,
  update,
  addComment
};
