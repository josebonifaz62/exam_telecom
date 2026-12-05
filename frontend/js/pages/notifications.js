/**
 * ITManager - Centro de Notificaciones Internas
 */
(function () {
  'use strict';

  const initialized = window.Layout.init({
    pageId: 'notifications',
    title: 'Notificaciones',
    subtitle: 'Alertas operativas y avisos en tiempo real'
  });
  if (!initialized) return;

  const state = {
    page: 1,
    limit: 15,
    filter: 'all'
  };

  const listEl = document.getElementById('notificationsListContainer');
  const totalBadge = document.getElementById('notifTotalBadge');
  const paginationEl = document.getElementById('notificationsPagination');
  const filterSelect = document.getElementById('notifFilterSelect');
  const markAllBtn = document.getElementById('markAllReadBtn');

  const TYPE_ICON_MAP = {
    maintenance_upcoming: { icon: 'bi-calendar-event text-warning', badge: 'badge-warning', label: 'Mantenimiento' },
    maintenance_completed: { icon: 'bi-check2-circle text-success', badge: 'badge-success', label: 'Mantenimiento' },
    asset_out_of_service: { icon: 'bi-exclamation-octagon text-danger', badge: 'badge-danger', label: 'Equipo' },
    incident_critical: { icon: 'bi-fire text-danger', badge: 'badge-danger', label: 'Crítica' },
    incident_assigned: { icon: 'bi-person-check text-info', badge: 'badge-info', label: 'Incidencia' },
    asset_returned: { icon: 'bi-box-arrow-in-left text-violet', badge: 'badge-violet', label: 'Devolución' }
  };

  function renderList(items) {
    if (!items.length) {
      listEl.innerHTML = window.UI.renderEmptyState(
        'bi-bell-slash',
        'Sin notificaciones',
        state.filter === 'unread'
          ? 'No tienes alertas sin leer en este momento.'
          : 'Aún no se han generado alertas en el sistema.'
      );
      return;
    }

    listEl.innerHTML = items
      .map((n) => {
        const meta = TYPE_ICON_MAP[n.type] || {
          icon: 'bi-info-circle text-info',
          badge: 'badge-neutral',
          label: n.type || 'Sistema'
        };
        return `
          <div class="p-3 mb-2 rounded-3 d-flex flex-wrap align-items-start justify-content-between gap-3 ${n.is_read ? '' : 'border-primary border-opacity-50'}"
               style="background: ${n.is_read ? 'var(--bg-elevated)' : 'rgba(59,130,246,0.08)'}; border: 1px solid var(--border-subtle);">
            <div class="d-flex align-items-start gap-3 flex-grow-1">
              <div class="kpi-icon blue" style="width:38px;height:38px;font-size:1rem;">
                <i class="bi ${meta.icon}"></i>
              </div>
              <div>
                <div class="d-flex flex-wrap align-items-center gap-2 mb-1">
                  <span class="fw-semibold text-light">${window.UI.escapeHtml(n.title)}</span>
                  <span class="status-badge ${meta.badge}">${window.UI.escapeHtml(meta.label)}</span>
                  ${!n.is_read ? '<span class="badge bg-primary">Nueva</span>' : ''}
                </div>
                <div class="text-secondary small">${window.UI.escapeHtml(n.message)}</div>
                <div class="text-muted font-mono mt-1" style="font-size:0.72rem;">${window.UI.formatDateTime(n.created_at)}</div>
              </div>
            </div>
            <div>
              ${
                !n.is_read
                  ? `<button type="button" class="btn btn-sm btn-outline-info" data-action="mark-read" data-id="${n.id}">
                       <i class="bi bi-check2 me-1"></i>Marcar leída
                     </button>`
                  : '<span class="text-muted small"><i class="bi bi-check2-all me-1"></i>Leída</span>'
              }
            </div>
          </div>
        `;
      })
      .join('');
  }

  async function loadNotifications() {
    listEl.innerHTML = '<div class="text-center text-secondary py-4"><span class="spinner-border spinner-border-sm me-2"></span>Cargando alertas...</div>';

    const query = new URLSearchParams({
      page: String(state.page),
      limit: String(state.limit)
    });
    if (state.filter === 'unread') {
      query.set('unread', 'true');
    }

    try {
      const res = await window.ApiClient.get(`/notifications?${query.toString()}`);
      const payload = res?.data || res || {};
      const items = payload.items || (Array.isArray(payload) ? payload : []);
      const pagination = payload.pagination || { page: state.page, limit: state.limit, total: items.length, totalPages: 1 };

      totalBadge.textContent = `${pagination.total ?? items.length}`;
      renderList(items);
      window.UI.renderPagination(paginationEl, pagination, (p) => {
        state.page = p;
        loadNotifications();
      });
      window.Layout.refreshNotifications();
    } catch (error) {
      paginationEl.innerHTML = '';
      listEl.innerHTML = window.UI.renderConnectionErrorState(error.message, 'window.ReloadNotifications');
    }
  }

  filterSelect.addEventListener('change', () => {
    state.filter = filterSelect.value;
    state.page = 1;
    loadNotifications();
  });

  listEl.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action="mark-read"]');
    if (!btn) return;
    try {
      await window.ApiClient.patch(`/notifications/${btn.dataset.id}/read`, {});
      window.UI.showToast('Notificación marcada como leída.', 'success');
      loadNotifications();
    } catch (error) {
      window.UI.showToast(error.message, 'error');
    }
  });

  markAllBtn.addEventListener('click', async () => {
    window.UI.setButtonLoading(markAllBtn, true, 'Actualizando...');
    try {
      await window.ApiClient.patch('/notifications/read-all', {});
      window.UI.showToast('Todas las notificaciones fueron marcadas como leídas.', 'success');
      loadNotifications();
    } catch (error) {
      window.UI.showToast(error.message, 'error');
    } finally {
      window.UI.setButtonLoading(markAllBtn, false);
    }
  });

  window.ReloadNotifications = loadNotifications;
  loadNotifications();
})();
