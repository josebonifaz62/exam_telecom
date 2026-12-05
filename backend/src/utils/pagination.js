function parsePagination(query = {}, defaultLimit = 10, maxLimit = 100) {
  const page = Math.max(1, parseInt(query.page, 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(query.limit, 10) || defaultLimit));
  const offset = (page - 1) * limit;
  return { page, limit, offset };
}

function buildPaginationMeta(page, limit, total) {
  const totalNum = Number(total) || 0;
  return {
    page,
    limit,
    total: totalNum,
    totalPages: Math.max(1, Math.ceil(totalNum / limit))
  };
}

module.exports = {
  parsePagination,
  buildPaginationMeta
};
