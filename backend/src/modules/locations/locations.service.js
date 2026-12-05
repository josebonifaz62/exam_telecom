const AppError = require('../../utils/AppError');
const { logAudit } = require('../../utils/auditLogger');
const locRepo = require('./locations.repository');

async function list() {
  const items = await locRepo.listLocations();
  return { items };
}

async function create(payload, actor, ipAddress) {
  const item = await locRepo.createLocation(payload);
  await logAudit({
    userId: actor.id,
    action: 'CREATE_LOCATION',
    entityType: 'locations',
    entityId: item.id,
    details: `Ubicación creada: ${item.name} (${item.location_type})`,
    ipAddress
  });
  return item;
}

async function update(id, payload, actor, ipAddress) {
  const item = await locRepo.updateLocation(id, payload);
  if (!item) {
    throw new AppError('Ubicación no encontrada.', 404, 'NOT_FOUND');
  }
  await logAudit({
    userId: actor.id,
    action: 'UPDATE_LOCATION',
    entityType: 'locations',
    entityId: item.id,
    details: `Ubicación actualizada: ${item.name}`,
    ipAddress
  });
  return item;
}

module.exports = { list, create, update };
