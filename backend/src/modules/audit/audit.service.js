const { parsePagination, buildPaginationMeta } = require('../../utils/pagination');
const auditRepo = require('./audit.repository');

async function list(query) {
  const { page, limit, offset } = parsePagination(query, 15, 100);
  const { items, total } = await auditRepo.listAuditLogs({
    search: query.search?.trim(),
    entity_type: query.entity_type,
    date: query.date,
    limit,
    offset
  });
  return {
    items,
    pagination: buildPaginationMeta(page, limit, total)
  };
}

module.exports = { list };
