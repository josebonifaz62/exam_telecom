const bcrypt = require('bcrypt');
const env = require('../../config/env');
const AppError = require('../../utils/AppError');
const { parsePagination, buildPaginationMeta } = require('../../utils/pagination');
const { logAudit } = require('../../utils/auditLogger');
const usersRepo = require('./users.repository');

async function getRoles() {
  const items = await usersRepo.listRoles();
  return { items };
}

async function listUsers(query) {
  const { page, limit, offset } = parsePagination(query, 10, 100);
  const { items, total } = await usersRepo.listUsers({
    search: query.search?.trim(),
    role_id: query.role_id,
    role: query.role,
    department_id: query.department_id,
    is_active: query.is_active,
    limit,
    offset
  });
  return {
    items,
    pagination: buildPaginationMeta(page, limit, total)
  };
}

async function createUser(payload, actor, ipAddress) {
  const passwordHash = await bcrypt.hash(payload.password, env.bcryptRounds);
  const created = await usersRepo.createUser({
    ...payload,
    password_hash: passwordHash
  });

  await logAudit({
    userId: actor.id,
    action: 'CREATE_USER',
    entityType: 'users',
    entityId: created.id,
    details: `Usuario creado: ${created.full_name} (${created.email}) - Rol: ${created.role_name}`,
    ipAddress
  });

  return created;
}

async function updateUser(id, payload, actor, ipAddress) {
  const existing = await usersRepo.findById(id);
  if (!existing) {
    throw new AppError('Usuario no encontrado.', 404, 'NOT_FOUND');
  }

  let passwordHash = null;
  if (payload.password) {
    passwordHash = await bcrypt.hash(payload.password, env.bcryptRounds);
  }

  const updated = await usersRepo.updateUser(id, {
    ...payload,
    password_hash: passwordHash
  });

  await logAudit({
    userId: actor.id,
    action: 'UPDATE_USER',
    entityType: 'users',
    entityId: updated.id,
    details: `Usuario actualizado: ${updated.full_name} (${updated.email})`,
    ipAddress
  });

  return updated;
}

async function toggleUserStatus(id, isActive, actor, ipAddress) {
  if (Number(id) === actor.id && !isActive) {
    throw new AppError('No puedes desactivar tu propia cuenta en sesión.', 400, 'SELF_DEACTIVATION');
  }

  const updated = await usersRepo.updateUserStatus(id, isActive);
  if (!updated) {
    throw new AppError('Usuario no encontrado.', 404, 'NOT_FOUND');
  }

  await logAudit({
    userId: actor.id,
    action: isActive ? 'ACTIVATE_USER' : 'DEACTIVATE_USER',
    entityType: 'users',
    entityId: updated.id,
    details: `Cuenta ${isActive ? 'activada' : 'desactivada'}: ${updated.email}`,
    ipAddress
  });

  return updated;
}

async function getUserHistory(id) {
  const user = await usersRepo.findById(id);
  if (!user) {
    throw new AppError('Usuario no encontrado.', 404, 'NOT_FOUND');
  }
  const allAssignments = await usersRepo.getUserAssignments(id);
  return {
    user,
    active_assignments: allAssignments.filter((a) => !a.returned_at),
    assignment_history: allAssignments
  };
}

module.exports = {
  getRoles,
  listUsers,
  createUser,
  updateUser,
  toggleUserStatus,
  getUserHistory
};
