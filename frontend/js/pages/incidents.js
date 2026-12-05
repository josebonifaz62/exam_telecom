/**
 * ITManager - Gestión de Incidencias Técnicas y Comentarios
 */
(function () {
  'use strict';

  const initialized = window.Layout.init({
    pageId: 'incidents',
    title: 'Incidencias Técnicas',
    subtitle: 'Seguimiento, diagnóstico y resolución de fallas'
  });
  if (!initialized) return;

  const { ADMIN, TECH } = window.AppConfig.ROLES;
  const canManage = window.Auth.hasRole([ADMIN, TECH]);

  const state = {
    page: 1,
    limit: 10,
    search: '',
    status: '',
    priority: '',
    technicians: [],
    currentIncidentId: null
  };

  const tableBody = document.getElementById('incidentsTableBody');
  const countBadge = document.getElementById('incidentsCountBadge');
  const paginationEl = document.getElementById('incidentsPagination');

  const newIncidentModal = new bootstrap.Modal(document.getElementById('newIncidentModal'));
  const detailModal = new bootstrap.Modal(document.getElementById('incidentDetailModal'));
  const newIncidentForm = document.getElementById('newIncidentForm');

  async function loadAssetAndTechOptions(preselectedAssetId = '') {
    try {
      const requests = [window.ApiClient.get('/assets?limit=100')];
      if (canManage) {
        requests.push(window.ApiClient.get('/users?role=Técnico,Administrador&limit=100'));
      }
      const [assetsRes, techRes] = await Promise.all(requests);
      const assets = assetsRes?.data?.items || assetsRes?.data || [];
      if (techRes) {
        state.technicians = techRes?.data?.items || techRes?.data || [];
      }

      const select = document.getElementById('incidentAssetId');
      select.innerHTML = '<option value="">Selecciona un equipo...</option>' +
        assets
          .map((a) => `<option value="${a.id}">${window.UI.escapeHtml(a.asset_code)} — ${window.UI.escapeHtml(a.name)}</option>`)
          .join('');
      if (preselectedAssetId) select.value = preselectedAssetId;
    } catch (err) {
      window.UI.showToast(`No se pudieron cargar equipos: ${err.message}`, 'warning');
    }
  }

  function renderRows(items) {
    if (!items.length) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="8">${window.UI.renderEmptyState('bi-exclamation-diamond', 'Sin incidencias', 'No hay tickets que coincidan con el filtro.')}</td>
        </tr>
      `;
      return;
    }

    tableBody.innerHTML = items
      .map(
        (inc) => `
        <tr>
          <td>
            <div class="fw-semibold text-light">${window.UI.escapeHtml(inc.title)}</div>
            <div class="font-mono text-secondary" style="font-size:0.74rem;">#${inc.id}</div>
          </td>
          <td>
            <div>${window.UI.escapeHtml(inc.asset_name || '—')}</div>
            <div class="font-mono text-info" style="font-size:0.74rem;">${window.UI.escapeHtml(inc.asset_code || '')}</div>
          </td>
          <td>${window.UI.renderBadge(inc.priority, window.AppConfig.INCIDENT_PRIORITY_MAP)}</td>
          <td>${window.UI.renderBadge(inc.status, window.AppConfig.INCIDENT_STATUS_MAP)}</td>
          <td class="text-secondary small">${window.UI.escapeHtml(inc.reported_by_name || '—')}</td>
          <td class="text-secondary small">${window.UI.escapeHtml(inc.assigned_to_name || 'Sin asignar')}</td>
          <td class="font-mono small text-secondary">${window.UI.formatDate(inc.created_at)}</td>
          <td class="text-end">
            <button type="button" class="btn btn-sm btn-outline-info" data-action="detail" data-id="${inc.id}">
              <i class="bi bi-chat-square-text me-1"></i>Gestionar
            </button>
          </td>
        </tr>
      `
      )
      .join('');
  }

  async function loadIncidents() {
    tableBody.innerHTML = `
      <tr>
        <td colspan="8" class="text-center text-secondary py-4">
          <span class="spinner-border spinner-border-sm me-2"></span>Cargando incidencias...
        </td>
      </tr>
    `;

    const query = new URLSearchParams({
      page: String(state.page),
      limit: String(state.limit)
    });
    if (state.search) query.set('search', state.search);
    if (state.status) query.set('status', state.status);
    if (state.priority) query.set('priority', state.priority);

    try {
      const res = await window.ApiClient.get(`/incidents?${query.toString()}`);
      const payload = res?.data || res || {};
      const items = payload.items || (Array.isArray(payload) ? payload : []);
      const pagination = payload.pagination || { page: state.page, limit: state.limit, total: items.length, totalPages: 1 };

      countBadge.textContent = `${pagination.total ?? items.length}`;
      renderRows(items);
      window.UI.renderPagination(paginationEl, pagination, (p) => {
        state.page = p;
        loadIncidents();
      });
    } catch (error) {
      paginationEl.innerHTML = '';
      tableBody.innerHTML = `
        <tr>
          <td colspan="8">${window.UI.renderConnectionErrorState(error.message, 'window.ReloadIncidents')}</td>
        </tr>
      `;
    }
  }

  async function openIncidentDetail(id) {
    state.currentIncidentId = id;
    const body = document.getElementById('incidentDetailBody');
    document.getElementById('detailIncidentHeading').textContent = `Incidencia #${id}`;
    body.innerHTML = '<div class="text-center text-secondary py-4"><span class="spinner-border spinner-border-sm me-2"></span>Cargando ticket...</div>';
    detailModal.show();

    try {
      if (canManage && state.technicians.length === 0) {
        const techRes = await window.ApiClient.get('/users?role=Técnico,Administrador&limit=100');
        state.technicians = techRes?.data?.items || techRes?.data || [];
      }

      const res = await window.ApiClient.get(`/incidents/${encodeURIComponent(id)}`);
      const data = res?.data || {};
      const inc = data.incident || data;
      const comments = data.comments || [];

      const techOptions = state.technicians
        .map(
          (t) => `<option value="${t.id}" ${String(t.id) === String(inc.assigned_to) ? 'selected' : ''}>${window.UI.escapeHtml(t.full_name)}</option>`
        )
        .join('');

      const managementSection = canManage
        ? `
          <form id="updateIncidentForm" class="p-3 rounded-3 mb-4" style="background: var(--bg-elevated); border: 1px solid var(--border-subtle);">
            <div class="fw-semibold small text-info mb-3"><i class="bi bi-wrench me-1"></i>Gestión técnica</div>
            <div class="row g-2">
              <div class="col-12 col-md-6">
                <label class="form-label">Técnico asignado</label>
                <select class="form-select form-select-sm" id="detailAssignTech">
                  <option value="">Sin asignar</option>
                  ${techOptions}
                </select>
              </div>
              <div class="col-12 col-md-6">
                <label class="form-label">Estado</label>
                <select class="form-select form-select-sm" id="detailStatus">
                  <option value="pendiente" ${inc.status === 'pendiente' ? 'selected' : ''}>Pendiente</option>
                  <option value="asignada" ${inc.status === 'asignada' ? 'selected' : ''}>Asignada</option>
                  <option value="en_proceso" ${inc.status === 'en_proceso' ? 'selected' : ''}>En proceso</option>
                  <option value="resuelta" ${inc.status === 'resuelta' ? 'selected' : ''}>Resuelta</option>
                </select>
              </div>
              <div class="col-12">
                <label class="form-label">Solución aplicada</label>
                <textarea class="form-control form-control-sm" id="detailSolution" rows="2" placeholder="Documenta la solución técnica al resolver...">${window.UI.escapeHtml(inc.solution || '')}</textarea>
              </div>
              <div class="col-12 text-end mt-2">
                <button type="submit" class="btn btn-sm btn-primary" id="updateIncidentBtn">
                  <i class="bi bi-save me-1"></i>Actualizar ticket
                </button>
              </div>
            </div>
          </form>
        `
        : '';

      body.innerHTML = `
        <div class="mb-3">
          <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 mb-2">
            <h6 class="fw-bold text-white mb-0">${window.UI.escapeHtml(inc.title)}</h6>
            <div class="d-flex gap-2">
              ${window.UI.renderBadge(inc.priority, window.AppConfig.INCIDENT_PRIORITY_MAP)}
              ${window.UI.renderBadge(inc.status, window.AppConfig.INCIDENT_STATUS_MAP)}
            </div>
          </div>
          <div class="small text-secondary mb-2">
            Equipo: <strong class="text-light">${window.UI.escapeHtml(inc.asset_name || '—')}</strong>
            (<span class="font-mono text-info">${window.UI.escapeHtml(inc.asset_code || '')}</span>)
            · Reportado por: ${window.UI.escapeHtml(inc.reported_by_name || '—')}
            · ${window.UI.formatDateTime(inc.created_at)}
          </div>
          <div class="p-3 rounded-3 small text-light" style="background: var(--bg-input); border: 1px solid var(--border-subtle);">
            ${window.UI.escapeHtml(inc.description || '')}
          </div>
          ${
            inc.solution && !canManage
              ? `<div class="mt-2 p-3 rounded-3 small" style="background: rgba(16,185,129,0.08); border: 1px solid rgba(16,185,129,0.25);">
                   <strong class="text-success d-block mb-1">Solución documentada:</strong>
                   ${window.UI.escapeHtml(inc.solution)}
                 </div>`
              : ''
          }
        </div>

        ${managementSection}

        <h6 class="fw-semibold small mb-2"><i class="bi bi-chat-dots me-1"></i>Comentarios y bitácora (${comments.length})</h6>
        <div class="d-flex flex-column gap-2 mb-3" style="max-height: 240px; overflow-y: auto;">
          ${
            comments.length
              ? comments
                  .map(
                    (c) => `
                    <div class="p-2 rounded-3" style="background: var(--bg-elevated); border: 1px solid var(--border-subtle);">
                      <div class="d-flex justify-content-between small mb-1">
                        <strong class="text-light">${window.UI.escapeHtml(c.user_name || 'Usuario')}</strong>
                        <span class="text-muted font-mono" style="font-size:0.72rem;">${window.UI.formatDateTime(c.created_at)}</span>
                      </div>
                      <div class="small text-secondary">${window.UI.escapeHtml(c.comment)}</div>
                    </div>
                  `
                  )
                  .join('')
              : '<div class="text-secondary small">Aún no hay comentarios en esta incidencia.</div>'
          }
        </div>

        <form id="addCommentForm" class="d-flex gap-2">
          <input type="text" class="form-control form-control-sm" id="newCommentInput" placeholder="Escribe un comentario o actualización..." required minlength="2" />
          <button type="submit" class="btn btn-sm btn-outline-info flex-shrink-0" id="addCommentBtn">Comentar</button>
        </form>
      `;

      const updateForm = document.getElementById('updateIncidentForm');
      if (updateForm) {
        updateForm.addEventListener('submit', async (ev) => {
          ev.preventDefault();
          const btn = document.getElementById('updateIncidentBtn');
          window.UI.setButtonLoading(btn, true, 'Actualizando...');
          try {
            await window.ApiClient.patch(`/incidents/${id}`, {
              assigned_to: document.getElementById('detailAssignTech').value
                ? Number(document.getElementById('detailAssignTech').value)
                : null,
              status: document.getElementById('detailStatus').value,
              solution: document.getElementById('detailSolution').value.trim() || null
            });
            window.UI.showToast('Incidencia actualizada.', 'success');
            loadIncidents();
            openIncidentDetail(id);
          } catch (err) {
            window.UI.showToast(err.message, 'error');
          } finally {
            window.UI.setButtonLoading(btn, false);
          }
        });
      }

      document.getElementById('addCommentForm').addEventListener('submit', async (ev) => {
        ev.preventDefault();
        const comment = document.getElementById('newCommentInput').value.trim();
        if (comment.length < 2) return;
        const btn = document.getElementById('addCommentBtn');
        window.UI.setButtonLoading(btn, true, 'Enviando...');
        try {
          await window.ApiClient.post(`/incidents/${id}/comments`, { comment });
          window.UI.showToast('Comentario agregado.', 'success');
          openIncidentDetail(id);
        } catch (err) {
          window.UI.showToast(err.message, 'error');
        } finally {
          window.UI.setButtonLoading(btn, false);
        }
      });
    } catch (error) {
      body.innerHTML = window.UI.renderConnectionErrorState(error.message);
    }
  }

  async function openNewModal(preselectedAssetId = '') {
    newIncidentForm.reset();
    newIncidentForm.classList.remove('was-validated');
    await loadAssetAndTechOptions(preselectedAssetId);
    newIncidentModal.show();
  }

  document.getElementById('newIncidentBtn').addEventListener('click', () => openNewModal());

  document.getElementById('incidentsFilterForm').addEventListener('submit', (e) => {
    e.preventDefault();
    state.search = document.getElementById('incidentSearch').value.trim();
    state.status = document.getElementById('incidentStatusFilter').value;
    state.priority = document.getElementById('incidentPriorityFilter').value;
    state.page = 1;
    loadIncidents();
  });

  tableBody.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action="detail"]');
    if (btn) openIncidentDetail(btn.dataset.id);
  });

  newIncidentForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    newIncidentForm.classList.add('was-validated');
    if (!newIncidentForm.checkValidity()) return;

    const payload = {
      asset_id: Number(document.getElementById('incidentAssetId').value),
      title: document.getElementById('incidentTitle').value.trim(),
      priority: document.getElementById('incidentPriority').value,
      description: document.getElementById('incidentDescription').value.trim()
    };

    const btn = document.getElementById('createIncidentBtn');
    window.UI.setButtonLoading(btn, true, 'Enviando...');
    try {
      await window.ApiClient.post('/incidents', payload);
      window.UI.showToast('Incidencia reportada correctamente.', 'success');
      newIncidentModal.hide();
      loadIncidents();
    } catch (error) {
      window.UI.showToast(error.message, 'error');
    } finally {
      window.UI.setButtonLoading(btn, false);
    }
  });

  window.ReloadIncidents = loadIncidents;
  loadIncidents();

  const params = new URLSearchParams(window.location.search);
  if (params.get('action') === 'new') {
    openNewModal(params.get('asset_id') || '');
  }
})();
