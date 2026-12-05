/**
 * ITManager - Gestión de Ubicaciones Físicas
 */
(function () {
  'use strict';

  const { ADMIN, TECH } = window.AppConfig.ROLES;
  const initialized = window.Layout.init({
    pageId: 'locations',
    title: 'Ubicaciones',
    subtitle: 'Edificios, pisos, oficinas, laboratorios y salas técnicas',
    allowedRoles: [ADMIN, TECH]
  });
  if (!initialized) return;

  const TYPE_LABELS = {
    edificio: { label: 'Edificio', badge: 'badge-violet' },
    piso: { label: 'Piso', badge: 'badge-neutral' },
    oficina: { label: 'Oficina', badge: 'badge-info' },
    laboratorio: { label: 'Laboratorio', badge: 'badge-success' },
    sala_tecnica: { label: 'Sala técnica', badge: 'badge-warning' }
  };

  let locations = [];
  const tableBody = document.getElementById('locationsTableBody');
  const countBadge = document.getElementById('locationsCountBadge');
  const searchInput = document.getElementById('locationSearchInput');
  const typeFilter = document.getElementById('locationTypeFilter');
  const locationModal = new bootstrap.Modal(document.getElementById('locationModal'));
  const locationForm = document.getElementById('locationForm');

  function renderTable() {
    const q = searchInput.value.trim().toLowerCase();
    const t = typeFilter.value;

    const filtered = locations.filter((loc) => {
      const matchesType = !t || loc.location_type === t || loc.type === t;
      const matchesText =
        !q ||
        (loc.name || '').toLowerCase().includes(q) ||
        (loc.building || '').toLowerCase().includes(q) ||
        (loc.floor || '').toLowerCase().includes(q) ||
        (loc.code || '').toLowerCase().includes(q);
      return matchesType && matchesText;
    });

    countBadge.textContent = `${filtered.length} ubicaciones`;

    if (!filtered.length) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="6">
            ${window.UI.renderEmptyState('bi-geo-alt', 'Sin ubicaciones', 'No hay espacios que coincidan con el filtro.')}
          </td>
        </tr>
      `;
      return;
    }

    tableBody.innerHTML = filtered
      .map((loc) => {
        const typeKey = loc.location_type || loc.type || 'oficina';
        return `
          <tr>
            <td>
              <div class="fw-semibold text-light">${window.UI.escapeHtml(loc.name)}</div>
              ${loc.code ? `<div class="font-mono text-info" style="font-size:0.74rem;">${window.UI.escapeHtml(loc.code)}</div>` : ''}
            </td>
            <td>${window.UI.renderBadge(typeKey, TYPE_LABELS)}</td>
            <td class="text-secondary">${window.UI.escapeHtml(loc.building || '—')}</td>
            <td class="text-secondary">${window.UI.escapeHtml(loc.floor || '—')}</td>
            <td><span class="status-badge badge-neutral">${Number(loc.asset_count || 0)} equipos</span></td>
            <td class="text-end">
              <button type="button" class="btn btn-sm btn-outline-secondary" data-action="edit" data-id="${loc.id}">
                <i class="bi bi-pencil me-1"></i>Editar
              </button>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  async function loadLocations() {
    tableBody.innerHTML = `
      <tr>
        <td colspan="6" class="text-center text-secondary py-4">
          <span class="spinner-border spinner-border-sm me-2"></span>Cargando ubicaciones...
        </td>
      </tr>
    `;
    try {
      const res = await window.ApiClient.get('/locations');
      locations = res?.data?.items || res?.data || [];
      renderTable();
    } catch (error) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="6">${window.UI.renderConnectionErrorState(error.message, 'window.ReloadLocations')}</td>
        </tr>
      `;
    }
  }

  function openModal(loc = null) {
    locationForm.reset();
    locationForm.classList.remove('was-validated');
    document.getElementById('locationId').value = loc ? loc.id : '';
    document.getElementById('locationModalTitle').textContent = loc ? 'Editar ubicación' : 'Nueva ubicación';
    if (loc) {
      document.getElementById('locationName').value = loc.name || '';
      document.getElementById('locationType').value = loc.location_type || loc.type || 'oficina';
      document.getElementById('locationBuilding').value = loc.building || '';
      document.getElementById('locationFloor').value = loc.floor || '';
      document.getElementById('locationCode').value = loc.code || '';
      document.getElementById('locationDescription').value = loc.description || '';
    }
    locationModal.show();
  }

  document.getElementById('newLocationBtn').addEventListener('click', () => openModal(null));
  searchInput.addEventListener('input', renderTable);
  typeFilter.addEventListener('change', renderTable);

  tableBody.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action="edit"]');
    if (!btn) return;
    const loc = locations.find((l) => String(l.id) === String(btn.dataset.id));
    if (loc) openModal(loc);
  });

  locationForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    locationForm.classList.add('was-validated');
    if (!locationForm.checkValidity()) return;

    const id = document.getElementById('locationId').value;
    const payload = {
      name: document.getElementById('locationName').value.trim(),
      location_type: document.getElementById('locationType').value,
      building: document.getElementById('locationBuilding').value.trim() || null,
      floor: document.getElementById('locationFloor').value.trim() || null,
      code: document.getElementById('locationCode').value.trim() || null,
      description: document.getElementById('locationDescription').value.trim() || null
    };

    const btn = document.getElementById('saveLocationBtn');
    window.UI.setButtonLoading(btn, true, 'Guardando...');
    try {
      if (id) {
        await window.ApiClient.put(`/locations/${id}`, payload);
        window.UI.showToast('Ubicación actualizada.', 'success');
      } else {
        await window.ApiClient.post('/locations', payload);
        window.UI.showToast('Ubicación creada.', 'success');
      }
      locationModal.hide();
      loadLocations();
    } catch (error) {
      window.UI.showToast(error.message, 'error');
    } finally {
      window.UI.setButtonLoading(btn, false);
    }
  });

  window.ReloadLocations = loadLocations;
  loadLocations();
})();
