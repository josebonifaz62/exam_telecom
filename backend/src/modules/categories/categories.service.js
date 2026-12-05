const AppError = require('../../utils/AppError');
const { logAudit } = require('../../utils/auditLogger');
const catRepo = require('./categories.repository');

async function list() {
  const items = await catRepo.listCategories();
  return { items };
}

async function create(payload, actor, ipAddress) {
  const item = await catRepo.createCategory(payload);
  await logAudit({
    userId: actor.id,
    action: 'CREATE_CATEGORY',
    entityType: 'categories',
    entityId: item.id,
    details: `Categoría creada: ${item.name}`,
    ipAddress
  });
  return item;
}

async function update(id, payload, actor, ipAddress) {
  const item = await catRepo.updateCategory(id, payload);
  if (!item) {
    throw new AppError('Categoría no encontrada.', 404, 'NOT_FOUND');
  }
  await logAudit({
    userId: actor.id,
    action: 'UPDATE_CATEGORY',
    entityType: 'categories',
    entityId: item.id,
    details: `Categoría actualizada: ${item.name}`,
    ipAddress
  });
  return item;
}

module.exports = { list, create, update };
