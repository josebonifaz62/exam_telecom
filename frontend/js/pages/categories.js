/**
 * ITManager - Gestión de Categorías de Activos
 */
(function () {
  'use strict';

  const { ADMIN, TECH } = window.AppConfig.ROLES;
  const initialized = window.Layout.init({
    pageId: 'categories',
    title: 'Categorías',
    subtitle: 'Clasificación de hardware y equipamiento TI',
    allowedRoles: [ADMIN, TECH]
  });
  if (!initialized) return;

  let categories = [];
  const tableBody = document.getElementById('categoriesTableBody');
  const countBadge = document.getElementById('categoriesCountBadge');
  const searchInput = document.getElementById('categorySearchInput');
  const categoryModal = new bootstrap.Modal(document.getElementById('categoryModal'));
  const categoryForm = document.getElementById('categoryForm');

  function renderTable(filterText = '') {
    const query = filterText.trim().toLowerCase();
    const filtered = query
      ? categories.filter(
          (c) =>
            (c.name || '').toLowerCase().includes(query) ||
            (c.description || '').toLowerCase().includes(query)
        )
      : categories;

    countBadge.textContent = `${filtered.length} categorías`;

    if (!filtered.length) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="5">
            ${window.UI.renderEmptyState('bi-tags', 'Sin categorías', 'No hay categorías que coincidan con tu búsqueda.')}
          </td>
        </tr>
      `;
      return;
    }

    tableBody.innerHTML = filtered
      .map(
        (c) => `
        <tr>
          <td class="fw-semibold text-light">${window.UI.escapeHtml(c.name)}</td>
          <td class="text-secondary small">${window.UI.escapeHtml(c.description || '—')}</td>
          <td><span class="status-badge badge-info">${Number(c.asset_count || 0)} equipos</span></td>
          <td class="font-mono small text-secondary">${window.UI.formatDate(c.updated_at || c.created_at)}</td>
          <td class="text-end">
            <button type="button" class="btn btn-sm btn-outline-secondary" data-action="edit" data-id="${c.id}">
              <i class="bi bi-pencil me-1"></i>Editar
            </button>
          </td>
        </tr>
      `
      )
      .join('');
  }

  async function loadCategories() {
    tableBody.innerHTML = `
      <tr>
        <td colspan="5" class="text-center text-secondary py-4">
          <span class="spinner-border spinner-border-sm me-2"></span>Cargando categorías...
        </td>
      </tr>
    `;
    try {
      const res = await window.ApiClient.get('/categories');
      categories = res?.data?.items || res?.data || [];
      renderTable(searchInput.value);
    } catch (error) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="5">${window.UI.renderConnectionErrorState(error.message, 'window.ReloadCategories')}</td>
        </tr>
      `;
    }
  }

  function openModal(category = null) {
    categoryForm.reset();
    categoryForm.classList.remove('was-validated');
    document.getElementById('categoryId').value = category ? category.id : '';
    document.getElementById('categoryModalTitle').textContent = category ? 'Editar categoría' : 'Nueva categoría';
    if (category) {
      document.getElementById('categoryName').value = category.name || '';
      document.getElementById('categoryDescription').value = category.description || '';
    }
    categoryModal.show();
  }

  document.getElementById('newCategoryBtn').addEventListener('click', () => openModal(null));
  searchInput.addEventListener('input', () => renderTable(searchInput.value));

  tableBody.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action="edit"]');
    if (!btn) return;
    const cat = categories.find((c) => String(c.id) === String(btn.dataset.id));
    if (cat) openModal(cat);
  });

  categoryForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    categoryForm.classList.add('was-validated');
    if (!categoryForm.checkValidity()) return;

    const id = document.getElementById('categoryId').value;
    const payload = {
      name: document.getElementById('categoryName').value.trim(),
      description: document.getElementById('categoryDescription').value.trim()
    };

    const btn = document.getElementById('saveCategoryBtn');
    window.UI.setButtonLoading(btn, true, 'Guardando...');
    try {
      if (id) {
        await window.ApiClient.put(`/categories/${id}`, payload);
        window.UI.showToast('Categoría actualizada.', 'success');
      } else {
        await window.ApiClient.post('/categories', payload);
        window.UI.showToast('Categoría creada.', 'success');
      }
      categoryModal.hide();
      loadCategories();
    } catch (error) {
      window.UI.showToast(error.message, 'error');
    } finally {
      window.UI.setButtonLoading(btn, false);
    }
  });

  window.ReloadCategories = loadCategories;
  loadCategories();
})();
