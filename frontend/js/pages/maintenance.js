/**
 * ITManager - Gestión de Mantenimientos Preventivos y Correctivos
 */
(function () {
  'use strict';

  const { ADMIN, TECH } = window.AppConfig.ROLES;
  const initialized = window.Layout.init({
    pageId: 'maintenance',
    title: 'Mantenimientos',
    subtitle: 'Planificación técnica, costos y cierre de servicios',
    allowedRoles: [ADMIN, TECH]
  });
  if (!initialized) return;

  const state = {
    page: 1,
    limit: 10,
    search: '',
    maintenance_type: '',
    status: '',
    items: []
  };

  const tableBody = document.getElementById('maintTableBody');
  const countBadge = document.getElementById('maintCountBadge');
  const paginationEl = document.getElementById('maintPagination');
  const maintModal = new bootstrap.Modal(document.getElementById('maintModal'));
  const completeModal = new bootstrap.Modal(document.getElementById('completeMaintModal'));
  const maintForm = document.getElementById('maintForm');
  const completeForm = document.getElementById('completeMaintForm');

  async function loadFormOptions(preselectedAssetId = '') {
    try {
      const [assetsRes, techRes] = await Promise.all([
        window.ApiClient.get('/assets?limit=100'),
        window.ApiClient.get('/users?role=Técnico,Administrador&limit=100')
      ]);

      const assets = assetsRes?.data?.items || assetsRes?.data || [];
      const techs = techRes?.data?.items || techRes?.data || [];

      const assetSel = document.getElementById('maintAssetId');
      assetSel.innerHTML = '<option value="">Selecciona un equipo...</option>' +
        assets.map((a) => `<option value="${a.id}">${window.UI.escapeHtml(a.asset_code)} — ${window.UI.escapeHtml(a.name)}</option>`).join('');
      if (preselectedAssetId) assetSel.value = preselectedAssetId;

      const techSel = document.getElementById('maintTechId');
      techSel.innerHTML = '<option value="">Selecciona un técnico...</option>' +
        techs.map((t) => `<option value="${t.id}">${window.UI.escapeHtml(t.full_name)}</option>`).join('');
    } catch (err) {
      window.UI.showToast(`Error cargando catálogos: ${err.message}`, 'warning');
    }
  }

  function renderRows(items) {
    if (!items.length) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="7">${window.UI.renderEmptyState('bi-tools', 'Sin mantenimientos', 'No hay mantenimientos que coincidan con el filtro.')}</td>
        </tr>
      `;
      return;
    }

    tableBody.innerHTML = items
      .map((m) => {
        const typeKey = m.maintenance_type || m.type || 'preventivo';
        const isPending = m.status === 'programado' || m.status === 'en_proceso';
        return `
          <tr>
            <td>
              <a href="asset-detail.html?id=${encodeURIComponent(m.asset_id)}" class="fw-semibold text-light text-decoration-none">
                ${window.UI.escapeHtml(m.asset_name || 'Equipo')}
              </a>
              <div class="font-mono text-info" style="font-size:0.74rem;">${window.UI.escapeHtml(m.asset_code || '')}</div>
            </td>
            <td>
              <span class="status-badge ${typeKey === 'correctivo' ? 'badge-warning' : 'badge-info'} text-capitalize">
                ${window.UI.escapeHtml(typeKey)}
              </span>
            </td>
            <td class="font-mono small">${window.UI.formatDate(m.scheduled_date)}</td>
            <td class="text-secondary small">${window.UI.escapeHtml(m.technician_name || '—')}</td>
            <td>${window.UI.renderBadge(m.status, window.AppConfig.MAINTENANCE_STATUS_MAP)}</td>
            <td class="font-mono">${window.UI.formatCurrency(m.cost)}</td>
            <td class="text-end">
              ${
                isPending
                  ? `<button type="button" class="btn btn-sm btn-outline-success" data-action="complete" data-id="${m.id}">
                       <i class="bi bi-check2-circle me-1"></i>Completar
                     </button>`
                  : `<span class="text-secondary small">${window.UI.escapeHtml(m.work_performed ? 'Cerrado' : '—')}</span>`
              }
            </td>
          </tr>
        `;
      })
      .join('');
  }

  async function loadMaintenances() {
    tableBody.innerHTML = `
      <tr>
        <td colspan="7" class="text-center text-secondary py-4">
          <span class="spinner-border spinner-border-sm me-2"></span>Cargando mantenimientos...
        </td>
      </tr>
    `;

    const query = new URLSearchParams({
      page: String(state.page),
      limit: String(state.limit)
    });
    if (state.search) query.set('search', state.search);
    if (state.maintenance_type) query.set('maintenance_type', state.maintenance_type);
    if (state.status) query.set('status', state.status);

    try {
      const res = await window.ApiClient.get(`/maintenance?${query.toString()}`);
      const payload = res?.data || res || {};
      const items = payload.items || (Array.isArray(payload) ? payload : []);
      const pagination = payload.pagination || { page: state.page, limit: state.limit, total: items.length, totalPages: 1 };

      state.items = items;
      countBadge.textContent = `${pagination.total ?? items.length}`;
      renderRows(items);
      window.UI.renderPagination(paginationEl, pagination, (p) => {
        state.page = p;
        loadMaintenances();
      });
    } catch (error) {
      paginationEl.innerHTML = '';
      tableBody.innerHTML = `
        <tr>
          <td colspan="7">${window.UI.renderConnectionErrorState(error.message, 'window.ReloadMaint')}</td>
        </tr>
      `;
    }
  }

  async function openNewModal(preselectedAssetId = '') {
    maintForm.reset();
    maintForm.classList.remove('was-validated');
    document.getElementById('maintDate').value = new Date().toISOString().slice(0, 10);
    await loadFormOptions(preselectedAssetId);
    maintModal.show();
  }

  document.getElementById('newMaintenanceBtn').addEventListener('click', () => openNewModal());

  document.getElementById('maintenanceFilterForm').addEventListener('submit', (e) => {
    e.preventDefault();
    state.search = document.getElementById('maintSearch').value.trim();
    state.maintenance_type = document.getElementById('maintTypeFilter').value;
    state.status = document.getElementById('maintStatusFilter').value;
    state.page = 1;
    loadMaintenances();
  });

  tableBody.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action="complete"]');
    if (!btn) return;
    const item = state.items.find((m) => String(m.id) === String(btn.dataset.id));
    if (!item) return;

    completeForm.reset();
    completeForm.classList.remove('was-validated');
    document.getElementById('completeMaintId').value = item.id;
    document.getElementById('completeMaintLabel').textContent = `${item.asset_name} (${item.asset_code})`;
    document.getElementById('completeCost').value = item.cost ?? '0.00';
    completeModal.show();
  });

  maintForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    maintForm.classList.add('was-validated');
    if (!maintForm.checkValidity()) return;

    const payload = {
      asset_id: Number(document.getElementById('maintAssetId').value),
      maintenance_type: document.getElementById('maintType').value,
      scheduled_date: document.getElementById('maintDate').value,
      technician_id: Number(document.getElementById('maintTechId').value),
      description: document.getElementById('maintDescription').value.trim()
    };

    const btn = document.getElementById('saveMaintBtn');
    window.UI.setButtonLoading(btn, true, 'Programando...');
    try {
      await window.ApiClient.post('/maintenance', payload);
      window.UI.showToast('Mantenimiento programado correctamente.', 'success');
      maintModal.hide();
      loadMaintenances();
    } catch (error) {
      window.UI.showToast(error.message, 'error');
    } finally {
      window.UI.setButtonLoading(btn, false);
    }
  });

  completeForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    completeForm.classList.add('was-validated');
    if (!completeForm.checkValidity()) return;

    const id = document.getElementById('completeMaintId').value;
    const payload = {
      work_performed: document.getElementById('completeWorkPerformed').value.trim(),
      cost: Number(document.getElementById('completeCost').value || 0),
      resulting_asset_status: document.getElementById('completeAssetStatus').value
    };

    const btn = document.getElementById('confirmCompleteMaintBtn');
    window.UI.setButtonLoading(btn, true, 'Cerrando...');
    try {
      await window.ApiClient.patch(`/maintenance/${id}/complete`, payload);
      window.UI.showToast('Mantenimiento marcado como completado.', 'success');
      completeModal.hide();
      loadMaintenances();
    } catch (error) {
      window.UI.showToast(error.message, 'error');
    } finally {
      window.UI.setButtonLoading(btn, false);
    }
  });

  window.ReloadMaint = loadMaintenances;
  loadMaintenances();

  const params = new URLSearchParams(window.location.search);
  if (params.get('action') === 'new') {
    openNewModal(params.get('asset_id') || '');
  }
})();
