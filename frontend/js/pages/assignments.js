/**
 * ITManager - Asignaciones y Devoluciones de Equipos
 */
(function () {
  'use strict';

  const initialized = window.Layout.init({
    pageId: 'assignments',
    title: 'Asignaciones',
    subtitle: 'Control de entregas activas, responsables y devoluciones'
  });
  if (!initialized) return;

  const { ADMIN, TECH } = window.AppConfig.ROLES;
  const canManage = window.Auth.hasRole([ADMIN, TECH]);

  const newBtn = document.getElementById('newAssignmentBtn');
  if (canManage && newBtn) newBtn.classList.remove('d-none');

  const state = {
    page: 1,
    limit: 10,
    search: '',
    status: 'active',
    items: []
  };

  const tableBody = document.getElementById('assignmentsTableBody');
  const countBadge = document.getElementById('assignmentsCountBadge');
  const paginationEl = document.getElementById('assignmentsPagination');
  const assignmentModal = new bootstrap.Modal(document.getElementById('assignmentModal'));
  const returnModal = new bootstrap.Modal(document.getElementById('returnModal'));
  const assignmentForm = document.getElementById('assignmentForm');
  const returnForm = document.getElementById('returnForm');

  async function loadAssignmentFormOptions(preselectedAssetId = '') {
    try {
      const [assetsRes, usersRes] = await Promise.all([
        window.ApiClient.get('/assets?status=disponible&limit=100'),
        window.ApiClient.get('/users?is_active=true&limit=100')
      ]);

      const assets = assetsRes?.data?.items || assetsRes?.data || [];
      const users = usersRes?.data?.items || usersRes?.data || [];

      const assetSelect = document.getElementById('assignAssetId');
      assetSelect.innerHTML = '<option value="">Selecciona un equipo disponible...</option>' +
        assets
          .map((a) => `<option value="${a.id}">${window.UI.escapeHtml(a.asset_code)} — ${window.UI.escapeHtml(a.name)}</option>`)
          .join('');
      if (preselectedAssetId) assetSelect.value = preselectedAssetId;

      const userSelect = document.getElementById('assignUserId');
      userSelect.innerHTML = '<option value="">Selecciona un usuario...</option>' +
        users
          .map((u) => `<option value="${u.id}">${window.UI.escapeHtml(u.full_name)} (${window.UI.escapeHtml(u.email)})</option>`)
          .join('');
    } catch (err) {
      window.UI.showToast(`Error cargando opciones: ${err.message}`, 'warning');
    }
  }

  function renderRows(items) {
    if (!items.length) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="7">
            ${window.UI.renderEmptyState('bi-arrow-left-right', 'Sin asignaciones', 'No hay registros que coincidan con el filtro seleccionado.')}
          </td>
        </tr>
      `;
      return;
    }

    tableBody.innerHTML = items
      .map((a) => {
        const isActive = !a.returned_at;
        const returnBtn = canManage && isActive
          ? `<button type="button" class="btn btn-sm btn-outline-info" data-action="return" data-id="${a.id}">
               <i class="bi bi-box-arrow-in-left me-1"></i>Devolver
             </button>`
          : '';

        return `
          <tr>
            <td>
              <a href="asset-detail.html?id=${encodeURIComponent(a.asset_id)}" class="fw-semibold text-light text-decoration-none">
                ${window.UI.escapeHtml(a.asset_name || 'Equipo')}
              </a>
              <div class="font-mono text-info" style="font-size:0.74rem;">${window.UI.escapeHtml(a.asset_code || '')}</div>
            </td>
            <td>
              <div class="fw-semibold">${window.UI.escapeHtml(a.user_name || '—')}</div>
              <div class="text-secondary small">${window.UI.escapeHtml(a.department_name || '')}</div>
            </td>
            <td class="text-secondary small">${window.UI.escapeHtml(a.assigned_by_name || '—')}</td>
            <td class="font-mono small">${window.UI.formatDate(a.assigned_at)}</td>
            <td class="font-mono small">${a.returned_at ? window.UI.formatDate(a.returned_at) : '—'}</td>
            <td>
              <span class="status-badge ${isActive ? 'badge-info' : 'badge-neutral'}">
                ${isActive ? 'Activa' : 'Devuelta'}
              </span>
            </td>
            <td class="text-end">${returnBtn}</td>
          </tr>
        `;
      })
      .join('');
  }

  async function loadAssignments() {
    tableBody.innerHTML = `
      <tr>
        <td colspan="7" class="text-center text-secondary py-4">
          <span class="spinner-border spinner-border-sm me-2"></span>Cargando asignaciones...
        </td>
      </tr>
    `;

    const query = new URLSearchParams({
      page: String(state.page),
      limit: String(state.limit),
      status: state.status
    });
    if (state.search) query.set('search', state.search);

    try {
      const res = await window.ApiClient.get(`/assignments?${query.toString()}`);
      const payload = res?.data || res || {};
      const items = payload.items || (Array.isArray(payload) ? payload : []);
      const pagination = payload.pagination || { page: state.page, limit: state.limit, total: items.length, totalPages: 1 };

      state.items = items;
      countBadge.textContent = `${pagination.total ?? items.length}`;
      renderRows(items);
      window.UI.renderPagination(paginationEl, pagination, (p) => {
        state.page = p;
        loadAssignments();
      });
    } catch (error) {
      paginationEl.innerHTML = '';
      tableBody.innerHTML = `
        <tr>
          <td colspan="7">${window.UI.renderConnectionErrorState(error.message, 'window.ReloadAssignments')}</td>
        </tr>
      `;
    }
  }

  async function openNewModal(preselectedAssetId = '') {
    assignmentForm.reset();
    assignmentForm.classList.remove('was-validated');
    document.getElementById('assignDate').value = new Date().toISOString().slice(0, 10);
    await loadAssignmentFormOptions(preselectedAssetId);
    assignmentModal.show();
  }

  if (newBtn) {
    newBtn.addEventListener('click', () => openNewModal());
  }

  document.getElementById('assignmentsFilterForm').addEventListener('submit', (e) => {
    e.preventDefault();
    state.search = document.getElementById('assignmentSearch').value.trim();
    state.status = document.getElementById('assignmentStateFilter').value;
    state.page = 1;
    loadAssignments();
  });

  tableBody.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action="return"]');
    if (!btn) return;
    const item = state.items.find((a) => String(a.id) === String(btn.dataset.id));
    if (!item) return;

    returnForm.reset();
    document.getElementById('returnAssignmentId').value = item.id;
    document.getElementById('returnAssetLabel').textContent = `${item.asset_name} (${item.asset_code})`;
    returnModal.show();
  });

  assignmentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    assignmentForm.classList.add('was-validated');
    if (!assignmentForm.checkValidity()) return;

    const payload = {
      asset_id: Number(document.getElementById('assignAssetId').value),
      user_id: Number(document.getElementById('assignUserId').value),
      assigned_at: document.getElementById('assignDate').value,
      notes: document.getElementById('assignNotes').value.trim() || null
    };

    const btn = document.getElementById('saveAssignmentBtn');
    window.UI.setButtonLoading(btn, true, 'Asignando...');
    try {
      await window.ApiClient.post('/assignments', payload);
      window.UI.showToast('Equipo asignado correctamente.', 'success');
      assignmentModal.hide();
      loadAssignments();
    } catch (error) {
      window.UI.showToast(error.message, 'error');
    } finally {
      window.UI.setButtonLoading(btn, false);
    }
  });

  returnForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    const id = document.getElementById('returnAssignmentId').value;
    const payload = {
      resulting_status: document.getElementById('returnAssetStatus').value,
      return_notes: document.getElementById('returnNotes').value.trim() || null
    };

    const btn = document.getElementById('confirmReturnBtn');
    window.UI.setButtonLoading(btn, true, 'Procesando...');
    try {
      await window.ApiClient.patch(`/assignments/${id}/return`, payload);
      window.UI.showToast('Devolución registrada correctamente.', 'success');
      returnModal.hide();
      loadAssignments();
    } catch (error) {
      window.UI.showToast(error.message, 'error');
    } finally {
      window.UI.setButtonLoading(btn, false);
    }
  });

  window.ReloadAssignments = loadAssignments;
  loadAssignments();

  const params = new URLSearchParams(window.location.search);
  if (params.get('action') === 'new' && canManage) {
    openNewModal(params.get('asset_id') || '');
  }
})();
