/**
 * ITManager - Gestión de Inventario Tecnológico
 */
(function () {
  'use strict';

  const initialized = window.Layout.init({
    pageId: 'assets',
    title: 'Inventario Tecnológico',
    subtitle: 'Catálogo maestro de activos de hardware e infraestructura'
  });
  if (!initialized) return;

  const { ADMIN, TECH } = window.AppConfig.ROLES;
  const canManage = window.Auth.hasRole([ADMIN, TECH]);

  const state = {
    page: 1,
    limit: 10,
    search: '',
    category_id: '',
    status: '',
    location_id: '',
    categories: [],
    locations: [],
    items: []
  };

  const newAssetBtn = document.getElementById('newAssetBtn');
  if (canManage && newAssetBtn) {
    newAssetBtn.classList.remove('d-none');
  }

  const assetModal = new bootstrap.Modal(document.getElementById('assetModal'));
  const decommissionModal = new bootstrap.Modal(document.getElementById('decommissionModal'));

  const tableBody = document.getElementById('assetsTableBody');
  const paginationEl = document.getElementById('assetsPagination');
  const totalBadge = document.getElementById('assetsTotalBadge');

  const filterForm = document.getElementById('assetsFilterForm');
  const filterSearch = document.getElementById('filterSearch');
  const filterCategory = document.getElementById('filterCategory');
  const filterStatus = document.getElementById('filterStatus');
  const filterLocation = document.getElementById('filterLocation');
  const resetFiltersBtn = document.getElementById('resetFiltersBtn');

  const assetForm = document.getElementById('assetForm');
  const decommissionForm = document.getElementById('decommissionForm');

  function populateSelectOptions(selectEl, list, defaultLabel) {
    if (!selectEl) return;
    const currentVal = selectEl.value;
    selectEl.innerHTML = `<option value="">${window.UI.escapeHtml(defaultLabel)}</option>` +
      list
        .map((item) => `<option value="${item.id}">${window.UI.escapeHtml(item.name)}</option>`)
        .join('');
    if (currentVal) selectEl.value = currentVal;
  }

  async function loadCatalogs() {
    try {
      const [catRes, locRes] = await Promise.all([
        window.ApiClient.get('/categories?limit=100'),
        window.ApiClient.get('/locations?limit=100')
      ]);

      state.categories = catRes?.data?.items || catRes?.data || [];
      state.locations = locRes?.data?.items || locRes?.data || [];

      populateSelectOptions(filterCategory, state.categories, 'Todas las categorías');
      populateSelectOptions(document.getElementById('assetCategory'), state.categories, 'Selecciona una categoría...');
      populateSelectOptions(filterLocation, state.locations, 'Todas las ubicaciones');
      populateSelectOptions(document.getElementById('assetLocation'), state.locations, 'Selecciona una ubicación...');
    } catch (err) {
      window.UI.showToast(`No se pudieron cargar categorías/ubicaciones: ${err.message}`, 'warning');
    }
  }

  function renderRows(items) {
    if (!items.length) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="8">
            ${window.UI.renderEmptyState(
              'bi-pc-display',
              'No se encontraron equipos',
              'Prueba ajustando los filtros de búsqueda o registra un nuevo equipo.'
            )}
          </td>
        </tr>
      `;
      return;
    }

    tableBody.innerHTML = items
      .map((asset) => {
        const manageActions = canManage && asset.status !== 'baja'
          ? `
            <button type="button" class="btn btn-sm btn-outline-secondary" data-action="edit" data-id="${asset.id}" title="Editar">
              <i class="bi bi-pencil"></i>
            </button>
            <button type="button" class="btn btn-sm btn-outline-danger" data-action="decommission" data-id="${asset.id}" title="Dar de baja">
              <i class="bi bi-archive"></i>
            </button>
          `
          : '';

        return `
          <tr>
            <td class="font-mono text-info fw-semibold">${window.UI.escapeHtml(asset.asset_code || asset.patrimonial_code || '—')}</td>
            <td>
              <div class="fw-semibold text-light">${window.UI.escapeHtml(asset.name)}</div>
              <div class="text-secondary small">${window.UI.escapeHtml(asset.brand || '')} ${window.UI.escapeHtml(asset.model || '')}</div>
            </td>
            <td class="font-mono small text-secondary">${window.UI.escapeHtml(asset.serial_number || '—')}</td>
            <td>${window.UI.escapeHtml(asset.category_name || '—')}</td>
            <td>${window.UI.escapeHtml(asset.location_name || '—')}</td>
            <td>${window.UI.renderBadge(asset.status, window.AppConfig.ASSET_STATUS_MAP)}</td>
            <td class="text-secondary small">${window.UI.formatDate(asset.purchase_date)}</td>
            <td class="text-end">
              <div class="d-inline-flex gap-1">
                <a href="asset-detail.html?id=${encodeURIComponent(asset.id)}" class="btn btn-sm btn-outline-info" title="Ver detalles">
                  <i class="bi bi-eye"></i>
                </a>
                ${manageActions}
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  async function loadAssets() {
    tableBody.innerHTML = `
      <tr>
        <td colspan="8" class="text-center text-secondary py-4">
          <span class="spinner-border spinner-border-sm me-2"></span>Cargando equipos...
        </td>
      </tr>
    `;

    const query = new URLSearchParams({
      page: String(state.page),
      limit: String(state.limit)
    });
    if (state.search) query.set('search', state.search);
    if (state.category_id) query.set('category_id', state.category_id);
    if (state.status) query.set('status', state.status);
    if (state.location_id) query.set('location_id', state.location_id);

    try {
      const res = await window.ApiClient.get(`/assets?${query.toString()}`);
      const payload = res?.data || res || {};
      const items = payload.items || payload.assets || (Array.isArray(payload) ? payload : []);
      const pagination = payload.pagination || {
        page: state.page,
        limit: state.limit,
        total: items.length,
        totalPages: 1
      };

      state.items = items;
      totalBadge.textContent = `${pagination.total ?? items.length} equipos`;
      renderRows(items);
      window.UI.renderPagination(paginationEl, pagination, (nextPage) => {
        state.page = nextPage;
        loadAssets();
      });
    } catch (error) {
      totalBadge.textContent = 'Error';
      paginationEl.innerHTML = '';
      tableBody.innerHTML = `
        <tr>
          <td colspan="8">${window.UI.renderConnectionErrorState(error.message, 'window.ReloadAssets')}</td>
        </tr>
      `;
    }
  }

  function openAssetModal(asset = null) {
    assetForm.reset();
    assetForm.classList.remove('was-validated');
    document.getElementById('assetId').value = asset ? asset.id : '';
    document.getElementById('assetModalTitle').textContent = asset ? 'Editar equipo' : 'Registrar equipo';

    if (asset) {
      document.getElementById('assetName').value = asset.name || '';
      document.getElementById('assetCode').value = asset.asset_code || asset.patrimonial_code || '';
      document.getElementById('assetSerial').value = asset.serial_number || '';
      document.getElementById('assetCategory').value = asset.category_id || '';
      document.getElementById('assetBrand').value = asset.brand || '';
      document.getElementById('assetModel').value = asset.model || '';
      document.getElementById('assetPurchaseDate').value = asset.purchase_date ? String(asset.purchase_date).slice(0, 10) : '';
      document.getElementById('assetPurchasePrice').value = asset.purchase_price ?? '';
      document.getElementById('assetStatus').value = asset.status || 'disponible';
      document.getElementById('assetLocation').value = asset.location_id || '';
      document.getElementById('assetNotes').value = asset.notes || asset.observations || '';
    }

    assetModal.show();
  }

  function openDecommissionModal(asset) {
    decommissionForm.reset();
    decommissionForm.classList.remove('was-validated');
    document.getElementById('decommissionAssetId').value = asset.id;
    document.getElementById('decommissionAssetLabel').textContent =
      `${asset.name} (${asset.asset_code || asset.serial_number})`;
    decommissionModal.show();
  }

  // Event listeners
  if (newAssetBtn) {
    newAssetBtn.addEventListener('click', () => openAssetModal(null));
  }

  tableBody.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const id = btn.dataset.id;
    const asset = state.items.find((a) => String(a.id) === String(id));
    if (!asset) return;

    if (btn.dataset.action === 'edit') {
      openAssetModal(asset);
    } else if (btn.dataset.action === 'decommission') {
      openDecommissionModal(asset);
    }
  });

  filterForm.addEventListener('submit', (e) => {
    e.preventDefault();
    state.search = filterSearch.value.trim();
    state.category_id = filterCategory.value;
    state.status = filterStatus.value;
    state.location_id = filterLocation.value;
    state.page = 1;
    loadAssets();
  });

  resetFiltersBtn.addEventListener('click', () => {
    filterForm.reset();
    state.search = '';
    state.category_id = '';
    state.status = '';
    state.location_id = '';
    state.page = 1;
    loadAssets();
  });

  assetForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    assetForm.classList.add('was-validated');
    if (!assetForm.checkValidity()) return;

    const id = document.getElementById('assetId').value;
    const payload = {
      name: document.getElementById('assetName').value.trim(),
      asset_code: document.getElementById('assetCode').value.trim(),
      serial_number: document.getElementById('assetSerial').value.trim(),
      category_id: Number(document.getElementById('assetCategory').value),
      brand: document.getElementById('assetBrand').value.trim(),
      model: document.getElementById('assetModel').value.trim(),
      purchase_date: document.getElementById('assetPurchaseDate').value || null,
      purchase_price: document.getElementById('assetPurchasePrice').value !== ''
        ? Number(document.getElementById('assetPurchasePrice').value)
        : null,
      status: document.getElementById('assetStatus').value,
      location_id: Number(document.getElementById('assetLocation').value),
      notes: document.getElementById('assetNotes').value.trim()
    };

    const saveBtn = document.getElementById('saveAssetBtn');
    window.UI.setButtonLoading(saveBtn, true, 'Guardando...');

    try {
      if (id) {
        await window.ApiClient.put(`/assets/${id}`, payload);
        window.UI.showToast('Equipo actualizado correctamente.', 'success');
      } else {
        await window.ApiClient.post('/assets', payload);
        window.UI.showToast('Equipo registrado correctamente.', 'success');
      }
      assetModal.hide();
      loadAssets();
    } catch (error) {
      window.UI.showToast(error.message, 'error');
    } finally {
      window.UI.setButtonLoading(saveBtn, false);
    }
  });

  decommissionForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    decommissionForm.classList.add('was-validated');
    if (!decommissionForm.checkValidity()) return;

    const id = document.getElementById('decommissionAssetId').value;
    const reason = document.getElementById('decommissionReason').value.trim();
    const confirmBtn = document.getElementById('confirmDecommissionBtn');

    window.UI.setButtonLoading(confirmBtn, true, 'Procesando baja...');
    try {
      await window.ApiClient.patch(`/assets/${id}/decommission`, { reason });
      window.UI.showToast('Equipo dado de baja de forma controlada.', 'success');
      decommissionModal.hide();
      loadAssets();
    } catch (error) {
      window.UI.showToast(error.message, 'error');
    } finally {
      window.UI.setButtonLoading(confirmBtn, false);
    }
  });

  // Leer parámetros iniciales de URL (?search=... o ?action=new)
  const params = new URLSearchParams(window.location.search);
  if (params.get('search')) {
    state.search = params.get('search');
    filterSearch.value = state.search;
  }

  window.ReloadAssets = loadAssets;

  loadCatalogs().then(() => {
    loadAssets();
    if (params.get('action') === 'new' && canManage) {
      openAssetModal(null);
    }
  });
})();
