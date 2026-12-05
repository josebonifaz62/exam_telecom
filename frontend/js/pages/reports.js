/**
 * ITManager - Reportes Filtrables y Exportación PDF / Excel
 */
(function () {
  'use strict';

  const { ADMIN, TECH } = window.AppConfig.ROLES;
  const initialized = window.Layout.init({
    pageId: 'reports',
    title: 'Reportes',
    subtitle: 'Analítica operativa y exportación documental (PDF / Excel)',
    allowedRoles: [ADMIN, TECH]
  });
  if (!initialized) return;

  const reportTypeEl = document.getElementById('reportType');
  const startDateEl = document.getElementById('reportStartDate');
  const endDateEl = document.getElementById('reportEndDate');
  const categoryEl = document.getElementById('reportCategory');
  const departmentEl = document.getElementById('reportDepartment');

  const tableHead = document.getElementById('reportTableHead');
  const tableBody = document.getElementById('reportTableBody');
  const rowsCountBadge = document.getElementById('reportRowsCount');
  const tableTitleEl = document.getElementById('reportTableTitle');

  function buildParams(extra = {}) {
    const params = new URLSearchParams({
      type: reportTypeEl.value,
      ...extra
    });
    if (startDateEl.value) params.set('start_date', startDateEl.value);
    if (endDateEl.value) params.set('end_date', endDateEl.value);
    if (categoryEl.value) params.set('category_id', categoryEl.value);
    if (departmentEl.value) params.set('department_id', departmentEl.value);
    return params;
  }

  async function loadFilterCatalogs() {
    try {
      const [catRes, deptRes] = await Promise.all([
        window.ApiClient.get('/categories?limit=100'),
        window.ApiClient.get('/departments?limit=100')
      ]);
      const cats = catRes?.data?.items || catRes?.data || [];
      const depts = deptRes?.data?.items || deptRes?.data || [];

      categoryEl.innerHTML = '<option value="">Todas</option>' +
        cats.map((c) => `<option value="${c.id}">${window.UI.escapeHtml(c.name)}</option>`).join('');
      departmentEl.innerHTML = '<option value="">Todos</option>' +
        depts.map((d) => `<option value="${d.id}">${window.UI.escapeHtml(d.name)}</option>`).join('');
    } catch {
      // Silencioso si API aún no está conectada
    }
  }

  function renderReportTable(columns = [], rows = []) {
    rowsCountBadge.textContent = `${rows.length} registros`;

    if (!columns.length || !rows.length) {
      tableHead.innerHTML = '';
      tableBody.innerHTML = `
        <tr>
          <td>${window.UI.renderEmptyState('bi-file-earmark-bar-graph', 'Sin resultados', 'No existen registros para los filtros seleccionados.')}</td>
        </tr>
      `;
      return;
    }

    tableHead.innerHTML = `<tr>${columns.map((col) => `<th>${window.UI.escapeHtml(col.label)}</th>`).join('')}</tr>`;
    tableBody.innerHTML = rows
      .map(
        (row) =>
          `<tr>${columns
            .map((col) => {
              const val = row[col.key];
              return `<td>${window.UI.escapeHtml(val === null || val === undefined || val === '' ? '—' : String(val))}</td>`;
            })
            .join('')}</tr>`
      )
      .join('');
  }

  async function loadReport() {
    const selectedLabel = reportTypeEl.options[reportTypeEl.selectedIndex]?.text || 'Reporte';
    tableTitleEl.innerHTML = `<i class="bi bi-file-earmark-bar-graph text-primary"></i>${window.UI.escapeHtml(selectedLabel)}`;
    tableBody.innerHTML = '<tr><td class="text-center text-secondary py-4"><span class="spinner-border spinner-border-sm me-2"></span>Generando reporte...</td></tr>';

    try {
      const res = await window.ApiClient.get(`/reports?${buildParams().toString()}`);
      const data = res?.data || res || {};
      renderReportTable(data.columns || [], data.rows || []);
    } catch (error) {
      tableHead.innerHTML = '';
      rowsCountBadge.textContent = 'Error';
      tableBody.innerHTML = `<tr><td>${window.UI.renderConnectionErrorState(error.message, 'window.ReloadReport')}</td></tr>`;
    }
  }

  async function downloadExport(format, buttonEl) {
    window.UI.setButtonLoading(buttonEl, true, 'Exportando...');
    const baseUrl = window.AppConfig.API_BASE_URL.replace(/\/+$/, '');
    const token = window.Auth.getToken();
    const url = `${baseUrl}/reports/export?${buildParams({ format }).toString()}`;

    try {
      const response = await fetch(url, {
        headers: token ? { Authorization: `Bearer ${token}` } : {}
      });

      if (!response.ok) {
        const errData = await response.json().catch(() => null);
        throw new Error((errData && errData.message) || `Error HTTP ${response.status} al exportar reporte.`);
      }

      const blob = await response.blob();
      const ext = format === 'pdf' ? 'pdf' : 'xlsx';
      const downloadUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = downloadUrl;
      a.download = `itmanager-${reportTypeEl.value}.${ext}`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(downloadUrl);
      window.UI.showToast(`Reporte exportado en formato ${ext.toUpperCase()}.`, 'success');
    } catch (error) {
      window.UI.showToast(error.message || 'No se pudo exportar el reporte.', 'error');
    } finally {
      window.UI.setButtonLoading(buttonEl, false);
    }
  }

  document.getElementById('reportFilterForm').addEventListener('submit', (e) => {
    e.preventDefault();
    loadReport();
  });

  document.getElementById('exportPdfBtn').addEventListener('click', function () {
    downloadExport('pdf', this);
  });

  document.getElementById('exportExcelBtn').addEventListener('click', function () {
    downloadExport('excel', this);
  });

  window.ReloadReport = loadReport;
  loadFilterCatalogs().then(loadReport);
})();
