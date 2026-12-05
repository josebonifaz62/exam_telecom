/**
 * ITManager - Visor Inmutable de Auditoría
 */
(function () {
  'use strict';

  const { ADMIN } = window.AppConfig.ROLES;
  const initialized = window.Layout.init({
    pageId: 'audit',
    title: 'Auditoría',
    subtitle: 'Trazabilidad completa de eventos del sistema',
    allowedRoles: [ADMIN]
  });
  if (!initialized) return;

  const state = {
    page: 1,
    limit: 15,
    search: '',
    entity_type: '',
    date: ''
  };

  const tableBody = document.getElementById('auditTableBody');
  const countBadge = document.getElementById('auditCountBadge');
  const paginationEl = document.getElementById('auditPagination');

  function renderRows(items) {
    if (!items.length) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="5">${window.UI.renderEmptyState('bi-shield-check', 'Sin eventos de auditoría', 'No se encontraron registros para el filtro aplicado.')}</td>
        </tr>
      `;
      return;
    }

    tableBody.innerHTML = items
      .map(
        (log) => `
        <tr>
          <td class="font-mono small text-secondary text-nowrap">${window.UI.formatDateTime(log.created_at)}</td>
          <td>
            <div class="fw-semibold text-light">${window.UI.escapeHtml(log.user_name || 'Sistema')}</div>
            <div class="text-muted small">${window.UI.escapeHtml(log.user_email || '')}</div>
          </td>
          <td><span class="status-badge badge-info">${window.UI.escapeHtml(log.action)}</span></td>
          <td class="font-mono small text-info">${window.UI.escapeHtml(log.entity_type)}${log.entity_id ? ` #${log.entity_id}` : ''}</td>
          <td class="small text-secondary">${window.UI.escapeHtml(log.details || '—')}</td>
        </tr>
      `
      )
      .join('');
  }

  async function loadAuditLogs() {
    tableBody.innerHTML = `
      <tr>
        <td colspan="5" class="text-center text-secondary py-4">
          <span class="spinner-border spinner-border-sm me-2"></span>Cargando auditoría...
        </td>
      </tr>
    `;

    const query = new URLSearchParams({
      page: String(state.page),
      limit: String(state.limit)
    });
    if (state.search) query.set('search', state.search);
    if (state.entity_type) query.set('entity_type', state.entity_type);
    if (state.date) query.set('date', state.date);

    try {
      const res = await window.ApiClient.get(`/audit?${query.toString()}`);
      const payload = res?.data || res || {};
      const items = payload.items || (Array.isArray(payload) ? payload : []);
      const pagination = payload.pagination || { page: state.page, limit: state.limit, total: items.length, totalPages: 1 };

      countBadge.textContent = `${pagination.total ?? items.length} eventos`;
      renderRows(items);
      window.UI.renderPagination(paginationEl, pagination, (p) => {
        state.page = p;
        loadAuditLogs();
      });
    } catch (error) {
      paginationEl.innerHTML = '';
      tableBody.innerHTML = `
        <tr>
          <td colspan="5">${window.UI.renderConnectionErrorState(error.message, 'window.ReloadAudit')}</td>
        </tr>
      `;
    }
  }

  document.getElementById('auditFilterForm').addEventListener('submit', (e) => {
    e.preventDefault();
    state.search = document.getElementById('auditSearch').value.trim();
    state.entity_type = document.getElementById('auditEntityFilter').value;
    state.date = document.getElementById('auditDateFilter').value;
    state.page = 1;
    loadAuditLogs();
  });

  window.ReloadAudit = loadAuditLogs;
  loadAuditLogs();
})();
