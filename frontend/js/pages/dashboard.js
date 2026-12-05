/**
 * ITManager - Lógica del Dashboard principal (conectado a API REST)
 */
(function () {
  'use strict';

  const initialized = window.Layout.init({
    pageId: 'dashboard',
    title: 'Dashboard',
    subtitle: 'Panel ejecutivo de infraestructura tecnológica'
  });

  if (!initialized) return;

  // Filtrar accesos rápidos según el rol autenticado
  const currentRole = window.Auth.getUserRole();
  document.querySelectorAll('#quickActionsContainer [data-roles]').forEach((el) => {
    const allowed = el.dataset.roles.split(',').map((r) => r.trim());
    if (!allowed.includes(currentRole)) {
      el.classList.add('d-none');
    }
  });

  const statusBanner = document.getElementById('dashboardStatusBanner');
  const statusMsg = document.getElementById('dashboardStatusMsg');
  const retryBtn = document.getElementById('retryDashboardBtn');
  const refreshBtn = document.getElementById('refreshDashboardBtn');
  const lastUpdatedLabel = document.getElementById('lastUpdatedLabel');

  const charts = {
    category: null,
    incidents: null,
    maintenance: null
  };

  function setKpiValue(id, value) {
    const el = document.getElementById(id);
    if (el) {
      el.textContent = typeof value === 'number' ? String(value) : '0';
    }
  }

  function destroyChart(key) {
    if (charts[key]) {
      charts[key].destroy();
      charts[key] = null;
    }
  }

  function renderCategoryChart(rows = []) {
    destroyChart('category');
    const ctx = document.getElementById('assetsByCategoryChart');
    if (!ctx) return;

    const labels = rows.length ? rows.map((r) => r.category || r.name) : ['Sin datos'];
    const values = rows.length ? rows.map((r) => Number(r.total || r.count || 0)) : [0];

    charts.category = new Chart(ctx, {
      type: 'doughnut',
      data: {
        labels,
        datasets: [
          {
            data: values,
            backgroundColor: [
              '#3b82f6',
              '#06b6d4',
              '#8b5cf6',
              '#10b981',
              '#f59e0b',
              '#ec4899',
              '#6366f1'
            ],
            borderColor: '#0f1623',
            borderWidth: 2
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: '66%',
        plugins: {
          legend: {
            position: 'bottom',
            labels: { color: '#94a3b8', boxWidth: 12, padding: 14, font: { size: 11 } }
          }
        }
      }
    });
  }

  function renderIncidentsChart(rows = []) {
    destroyChart('incidents');
    const ctx = document.getElementById('incidentsByStatusChart');
    if (!ctx) return;

    const labels = rows.length ? rows.map((r) => r.status_label || r.status) : ['Sin datos'];
    const values = rows.length ? rows.map((r) => Number(r.total || r.count || 0)) : [0];

    charts.incidents = new Chart(ctx, {
      type: 'bar',
      data: {
        labels,
        datasets: [
          {
            label: 'Incidencias',
            data: values,
            backgroundColor: ['#f59e0b', '#8b5cf6', '#06b6d4', '#10b981'],
            borderRadius: 7,
            maxBarThickness: 38
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#94a3b8', font: { size: 11 } }
          },
          y: {
            beginAtZero: true,
            ticks: { color: '#94a3b8', precision: 0 },
            grid: { color: 'rgba(148, 163, 184, 0.1)' }
          }
        }
      }
    });
  }

  function renderMaintenanceChart(rows = []) {
    destroyChart('maintenance');
    const ctx = document.getElementById('maintenanceByMonthChart');
    if (!ctx) return;

    const labels = rows.length ? rows.map((r) => r.month || r.label) : ['Sin datos'];
    const values = rows.length ? rows.map((r) => Number(r.total || r.count || 0)) : [0];

    charts.maintenance = new Chart(ctx, {
      type: 'line',
      data: {
        labels,
        datasets: [
          {
            label: 'Mantenimientos',
            data: values,
            borderColor: '#8b5cf6',
            backgroundColor: 'rgba(139, 92, 246, 0.18)',
            fill: true,
            tension: 0.35,
            pointBackgroundColor: '#22d3ee',
            pointRadius: 4
          }
        ]
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: { display: false }
        },
        scales: {
          x: {
            grid: { display: false },
            ticks: { color: '#94a3b8', font: { size: 11 } }
          },
          y: {
            beginAtZero: true,
            ticks: { color: '#94a3b8', precision: 0 },
            grid: { color: 'rgba(148, 163, 184, 0.1)' }
          }
        }
      }
    });
  }

  function renderRecentActivities(activities = []) {
    const container = document.getElementById('recentActivitiesList');
    if (!container) return;

    if (!activities.length) {
      container.innerHTML = window.UI.renderEmptyState(
        'bi-activity',
        'Sin actividad reciente',
        'Las operaciones registradas aparecerán aquí automáticamente.'
      );
      return;
    }

    container.innerHTML = activities
      .map(
        (item) => `
          <div class="d-flex align-items-start gap-3 py-2 border-bottom border-secondary border-opacity-25">
            <div class="kpi-icon blue" style="width:32px;height:32px;font-size:0.85rem;border-radius:8px;">
              <i class="bi bi-journal-text"></i>
            </div>
            <div class="flex-grow-1 min-w-0">
              <div class="small fw-semibold text-light text-truncate">
                ${window.UI.escapeHtml(item.action || 'Operación')} · ${window.UI.escapeHtml(item.entity_type || '')}
              </div>
              <div class="text-secondary text-truncate" style="font-size:0.78rem;">
                ${window.UI.escapeHtml(item.user_name || 'Sistema')} — ${window.UI.escapeHtml(item.details || '')}
              </div>
            </div>
            <span class="text-muted font-mono flex-shrink-0" style="font-size:0.72rem;">
              ${window.UI.formatDateTime(item.created_at)}
            </span>
          </div>
        `
      )
      .join('');
  }

  function renderImportantAlerts(alerts = []) {
    const container = document.getElementById('importantAlertsList');
    if (!container) return;

    if (!alerts.length) {
      container.innerHTML = window.UI.renderEmptyState(
        'bi-shield-check',
        'Sin alertas críticas',
        'No hay incidencias críticas ni mantenimientos vencidos.'
      );
      return;
    }

    container.innerHTML = alerts
      .map((alert) => {
        const typeClass =
          alert.severity === 'danger' || alert.type === 'critical'
            ? 'badge-danger'
            : 'badge-warning';
        return `
          <div class="p-2 mb-2 rounded-3" style="background: var(--bg-elevated); border: 1px solid var(--border-subtle);">
            <div class="d-flex align-items-center justify-content-between gap-2 mb-1">
              <span class="status-badge ${typeClass}">${window.UI.escapeHtml(alert.category || 'Alerta')}</span>
              <span class="text-muted font-mono" style="font-size:0.7rem;">${window.UI.formatDate(alert.created_at)}</span>
            </div>
            <div class="small fw-semibold text-light">${window.UI.escapeHtml(alert.title || '')}</div>
            <div class="text-secondary" style="font-size:0.78rem;">${window.UI.escapeHtml(alert.message || '')}</div>
          </div>
        `;
      })
      .join('');
  }

  async function loadDashboard() {
    statusBanner.classList.add('d-none');
    statusBanner.classList.remove('d-flex');

    try {
      const res = await window.ApiClient.get('/dashboard/summary');
      const data = res?.data || res || {};
      const kpis = data.kpis || {};

      setKpiValue('kpiTotalAssets', kpis.total_assets ?? 0);
      setKpiValue('kpiAvailableAssets', kpis.available_assets ?? 0);
      setKpiValue('kpiAssignedAssets', kpis.assigned_assets ?? 0);
      setKpiValue('kpiMaintenanceAssets', kpis.maintenance_assets ?? 0);
      setKpiValue('kpiOutOfServiceAssets', kpis.out_of_service_assets ?? 0);
      setKpiValue('kpiPendingIncidents', kpis.pending_incidents ?? 0);
      setKpiValue('kpiInProgressIncidents', kpis.in_progress_incidents ?? 0);
      setKpiValue('kpiResolvedIncidents', kpis.resolved_incidents ?? 0);
      setKpiValue('kpiUpcomingMaintenance', kpis.upcoming_maintenance ?? 0);

      renderCategoryChart(data.charts?.assets_by_category || []);
      renderIncidentsChart(data.charts?.incidents_by_status || []);
      renderMaintenanceChart(data.charts?.maintenance_by_month || []);
      renderRecentActivities(data.recent_activities || []);
      renderImportantAlerts(data.important_alerts || []);

      lastUpdatedLabel.textContent = `Sync: ${new Date().toLocaleTimeString('es-ES')}`;
    } catch (error) {
      statusMsg.textContent = error.message;
      statusBanner.classList.remove('d-none');
      statusBanner.classList.add('d-flex');

      renderCategoryChart([]);
      renderIncidentsChart([]);
      renderMaintenanceChart([]);
      document.getElementById('recentActivitiesList').innerHTML =
        window.UI.renderConnectionErrorState(error.message, 'window.DashboardRefresh');
      document.getElementById('importantAlertsList').innerHTML =
        window.UI.renderConnectionErrorState(error.message);
      lastUpdatedLabel.textContent = 'Sin conexión';
    }
  }

  window.DashboardRefresh = loadDashboard;
  if (retryBtn) retryBtn.addEventListener('click', loadDashboard);
  if (refreshBtn) refreshBtn.addEventListener('click', loadDashboard);

  loadDashboard();
})();
