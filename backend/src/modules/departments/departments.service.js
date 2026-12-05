const AppError = require('../../utils/AppError');
const { logAudit } = require('../../utils/auditLogger');
const deptRepo = require('./departments.repository');

async function list() {
  const items = await deptRepo.listDepartments();
  return { items };
}

async function create(payload, actor, ipAddress) {
  const created = await deptRepo.createDepartment(payload);
  await logAudit({
    userId: actor.id,
    action: 'CREATE_DEPARTMENT',
    entityType: 'departments',
    entityId: created.id,
    details: `Departamento creado: ${created.name}`,
    ipAddress
  });
  return created;
}

async function update(id, payload, actor, ipAddress) {
  const updated = await deptRepo.updateDepartment(id, payload);
  if (!updated) {
    throw new AppError('Departamento no encontrado.', 404, 'NOT_FOUND');
  }
  await logAudit({
    userId: actor.id,
    action: 'UPDATE_DEPARTMENT',
    entityType: 'departments',
    entityId: updated.id,
    details: `Departamento actualizado: ${updated.name}`,
    ipAddress
  });
  return updated;
}

module.exports = {
  list,
  create,
  update
};
