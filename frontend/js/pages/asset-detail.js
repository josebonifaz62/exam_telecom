/**
 * ITManager - Detalle técnico e historial completo de un equipo
 */
(function () {
  'use strict';

  const initialized = window.Layout.init({
    pageId: 'assets',
    title: 'Ficha Técnica de Equipo',
    subtitle: 'Especificaciones, asignación vigente y trazabilidad histórica'
  });
  if (!initialized) return;

  const { ADMIN, TECH } = window.AppConfig.ROLES;
  const canManage = window.Auth.hasRole([ADMIN, TECH]);

  const params = new URLSearchParams(window.location.search);
  const assetId = params.get('id');

  const container = document.getElementById('assetDetailContainer');
  const actionsEl = document.getElementById('assetDetailActions');

  if (!assetId) {
    container.innerHTML = `
      <div class="saas-card p-4">
        ${window.UI.renderEmptyState('bi-exclamation-circle', 'Equipo no especificado', 'Selecciona un equipo desde el inventario para ver su detalle.')}
      </div>
    `;
    return;
  }

  function renderAssignmentsTab(assignments = []) {
    if (!assignments.length) {
      return window.UI.renderEmptyState('bi-arrow-left-right', 'Sin asignaciones previas', 'Este equipo no registra entregas o devoluciones.');
    }
    return `
      <div class="table-responsive">
        <table class="table table-dark-saas align-middle">
          <thead>
            <tr>
              <th>Usuario asignado</th>
              <th>Entregado por</th>
              <th>Fecha asignación</th>
              <th>Fecha devolución</th>
              <th>Estado</th>
              <th>Observaciones</th>
            </tr>
          </thead>
          <tbody>
            ${assignments
              .map(
                (a) => `
                <tr>
                  <td class="fw-semibold">${window.UI.escapeHtml(a.user_name || '—')}</td>
                  <td class="text-secondary">${window.UI.escapeHtml(a.assigned_by_name || '—')}</td>
                  <td class="font-mono small">${window.UI.formatDate(a.assigned_at)}</td>
                  <td class="font-mono small">${a.returned_at ? window.UI.formatDate(a.returned_at) : '—'}</td>
                  <td>
                    <span class="status-badge ${a.returned_at ? 'badge-neutral' : 'badge-info'}">
                      ${a.returned_at ? 'Devuelto' : 'Activa'}
                    </span>
                  </td>
                  <td class="text-secondary small">${window.UI.escapeHtml(a.notes || '—')}</td>
                </tr>
              `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderIncidentsTab(incidents = []) {
    if (!incidents.length) {
      return window.UI.renderEmptyState('bi-exclamation-diamond', 'Sin incidencias registradas', 'No hay fallas o reportes técnicos asociados.');
    }
    return `
      <div class="table-responsive">
        <table class="table table-dark-saas align-middle">
          <thead>
            <tr>
              <th>Título</th>
              <th>Prioridad</th>
              <th>Estado</th>
              <th>Reportado por</th>
              <th>Técnico</th>
              <th>Fecha</th>
            </tr>
          </thead>
          <tbody>
            ${incidents
              .map(
                (inc) => `
                <tr>
                  <td class="fw-semibold">${window.UI.escapeHtml(inc.title)}</td>
                  <td>${window.UI.renderBadge(inc.priority, window.AppConfig.INCIDENT_PRIORITY_MAP)}</td>
                  <td>${window.UI.renderBadge(inc.status, window.AppConfig.INCIDENT_STATUS_MAP)}</td>
                  <td class="text-secondary">${window.UI.escapeHtml(inc.reported_by_name || '—')}</td>
                  <td class="text-secondary">${window.UI.escapeHtml(inc.assigned_to_name || 'Sin asignar')}</td>
                  <td class="font-mono small">${window.UI.formatDate(inc.created_at)}</td>
                </tr>
              `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  function renderMaintenanceTab(maintenances = []) {
    if (!maintenances.length) {
      return window.UI.renderEmptyState('bi-tools', 'Sin mantenimientos', 'No se han programado mantenimientos para este equipo.');
    }
    return `
      <div class="table-responsive">
        <table class="table table-dark-saas align-middle">
          <thead>
            <tr>
              <th>Tipo</th>
              <th>Fecha programada</th>
              <th>Técnico</th>
              <th>Estado</th>
              <th>Costo</th>
              <th>Trabajos realizados</th>
            </tr>
          </thead>
          <tbody>
            ${maintenances
              .map(
                (m) => `
                <tr>
                  <td class="text-capitalize fw-semibold">${window.UI.escapeHtml(m.maintenance_type || m.type || '—')}</td>
                  <td class="font-mono small">${window.UI.formatDate(m.scheduled_date)}</td>
                  <td class="text-secondary">${window.UI.escapeHtml(m.technician_name || '—')}</td>
                  <td>${window.UI.renderBadge(m.status, window.AppConfig.MAINTENANCE_STATUS_MAP)}</td>
                  <td class="font-mono">${window.UI.formatCurrency(m.cost)}</td>
                  <td class="text-secondary small">${window.UI.escapeHtml(m.work_performed || m.description || '—')}</td>
                </tr>
              `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    `;
  }

  async function loadDetail() {
    try {
      const res = await window.ApiClient.get(`/assets/${encodeURIComponent(assetId)}`);
      const data = res?.data || res || {};
      const asset = data.asset || data;
      const assignments = data.assignments || [];
      const incidents = data.incidents || [];
      const maintenances = data.maintenances || data.maintenance || [];

      if (canManage) {
        actionsEl.innerHTML = `
          <a href="incidents.html?action=new&asset_id=${encodeURIComponent(asset.id)}" class="btn btn-sm btn-outline-warning">
            <i class="bi bi-exclamation-diamond me-1"></i>Reportar incidencia
          </a>
          <a href="maintenance.html?action=new&asset_id=${encodeURIComponent(asset.id)}" class="btn btn-sm btn-outline-info">
            <i class="bi bi-tools me-1"></i>Programar mantenimiento
          </a>
          <a href="assignments.html?action=new&asset_id=${encodeURIComponent(asset.id)}" class="btn btn-sm btn-primary">
            <i class="bi bi-arrow-left-right me-1"></i>Gestionar asignación
          </a>
        `;
      } else {
        actionsEl.innerHTML = `
          <a href="incidents.html?action=new&asset_id=${encodeURIComponent(asset.id)}" class="btn btn-sm btn-outline-warning">
            <i class="bi bi-exclamation-diamond me-1"></i>Reportar incidencia
          </a>
        `;
      }

      container.innerHTML = `
        <div class="row g-3 mb-4">
          <div class="col-12 col-lg-8">
            <div class="saas-card h-100">
              <div class="saas-card-header">
                <div>
                  <span class="font-mono text-info small">${window.UI.escapeHtml(asset.asset_code || asset.patrimonial_code || 'SIN CÓDIGO')}</span>
                  <h2 class="h5 fw-bold mb-0 mt-1">${window.UI.escapeHtml(asset.name)}</h2>
                </div>
                ${window.UI.renderBadge(asset.status, window.AppConfig.ASSET_STATUS_MAP)}
              </div>
              <div class="saas-card-body">
                <div class="row g-3">
                  <div class="col-6 col-md-4">
                    <div class="text-muted small">Marca</div>
                    <div class="fw-semibold">${window.UI.escapeHtml(asset.brand || '—')}</div>
                  </div>
                  <div class="col-6 col-md-4">
                    <div class="text-muted small">Modelo</div>
                    <div class="fw-semibold">${window.UI.escapeHtml(asset.model || '—')}</div>
                  </div>
                  <div class="col-6 col-md-4">
                    <div class="text-muted small">Número de serie</div>
                    <div class="font-mono">${window.UI.escapeHtml(asset.serial_number || '—')}</div>
                  </div>
                  <div class="col-6 col-md-4">
                    <div class="text-muted small">Categoría</div>
                    <div>${window.UI.escapeHtml(asset.category_name || '—')}</div>
                  </div>
                  <div class="col-6 col-md-4">
                    <div class="text-muted small">Ubicación actual</div>
                    <div>${window.UI.escapeHtml(asset.location_name || '—')}</div>
                  </div>
                  <div class="col-6 col-md-4">
                    <div class="text-muted small">Fecha de compra</div>
                    <div>${window.UI.formatDate(asset.purchase_date)}</div>
                  </div>
                  <div class="col-6 col-md-4">
                    <div class="text-muted small">Valor de compra</div>
                    <div class="font-mono text-success">${window.UI.formatCurrency(asset.purchase_price)}</div>
                  </div>
                  <div class="col-12 col-md-8">
                    <div class="text-muted small">Observaciones</div>
                    <div class="text-secondary small">${window.UI.escapeHtml(asset.notes || asset.observations || 'Sin observaciones registradas.')}</div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div class="col-12 col-lg-4">
            <div class="saas-card h-100">
              <div class="saas-card-header">
                <h3 class="saas-card-title"><i class="bi bi-person-badge text-info"></i>Asignación vigente</h3>
              </div>
              <div class="saas-card-body">
                ${
                  asset.current_user_name
                    ? `
                      <div class="d-flex align-items-center gap-3 mb-3">
                        <div class="user-avatar">${window.UI.escapeHtml(window.Auth.getInitials(asset.current_user_name))}</div>
                        <div>
                          <div class="fw-semibold">${window.UI.escapeHtml(asset.current_user_name)}</div>
                          <div class="small text-secondary">${window.UI.escapeHtml(asset.current_department_name || 'Departamento no especificado')}</div>
                        </div>
                      </div>
                      <div class="small text-secondary">
                        <i class="bi bi-calendar-check me-1"></i>Asignado el ${window.UI.formatDate(asset.current_assigned_at)}
                      </div>
                    `
                    : window.UI.renderEmptyState('bi-person-dash', 'Sin usuario asignado', 'El equipo no posee una asignación activa actualmente.')
                }
              </div>
            </div>
          </div>
        </div>

        <div class="saas-card">
          <div class="saas-card-header pb-0 border-bottom-0">
            <ul class="nav nav-tabs border-secondary border-opacity-25" role="tablist">
              <li class="nav-item" role="presentation">
                <button class="nav-link active" data-bs-toggle="tab" data-bs-target="#tabAssignments" type="button" role="tab">
                  <i class="bi bi-arrow-left-right me-1"></i>Asignaciones (${assignments.length})
                </button>
              </li>
              <li class="nav-item" role="presentation">
                <button class="nav-link" data-bs-toggle="tab" data-bs-target="#tabIncidents" type="button" role="tab">
                  <i class="bi bi-exclamation-diamond me-1"></i>Incidencias (${incidents.length})
                </button>
              </li>
              <li class="nav-item" role="presentation">
                <button class="nav-link" data-bs-toggle="tab" data-bs-target="#tabMaintenance" type="button" role="tab">
                  <i class="bi bi-tools me-1"></i>Mantenimientos (${maintenances.length})
                </button>
              </li>
            </ul>
          </div>
          <div class="tab-content p-3">
            <div class="tab-pane fade show active" id="tabAssignments" role="tabpanel">
              ${renderAssignmentsTab(assignments)}
            </div>
            <div class="tab-pane fade" id="tabIncidents" role="tabpanel">
              ${renderIncidentsTab(incidents)}
            </div>
            <div class="tab-pane fade" id="tabMaintenance" role="tabpanel">
              ${renderMaintenanceTab(maintenances)}
            </div>
          </div>
        </div>
      `;
    } catch (error) {
      container.innerHTML = `
        <div class="saas-card p-4">
          ${window.UI.renderConnectionErrorState(error.message, 'window.ReloadAssetDetail')}
        </div>
      `;
    }
  }

  window.ReloadAssetDetail = loadDetail;
  loadDetail();
})();
