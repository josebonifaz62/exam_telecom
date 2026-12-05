/**
 * ITManager - Gestión de Departamentos
 */
(function () {
  'use strict';

  const { ADMIN } = window.AppConfig.ROLES;
  const initialized = window.Layout.init({
    pageId: 'departments',
    title: 'Departamentos',
    subtitle: 'Áreas corporativas y organización de usuarios',
    allowedRoles: [ADMIN]
  });
  if (!initialized) return;

  let departments = [];
  const tableBody = document.getElementById('deptsTableBody');
  const countBadge = document.getElementById('deptsCountBadge');
  const deptModal = new bootstrap.Modal(document.getElementById('deptModal'));
  const deptForm = document.getElementById('deptForm');

  function renderTable() {
    countBadge.textContent = `${departments.length}`;
    if (!departments.length) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="5">${window.UI.renderEmptyState('bi-diagram-3', 'Sin departamentos', 'Crea el primer departamento de la organización.')}</td>
        </tr>
      `;
      return;
    }

    tableBody.innerHTML = departments
      .map(
        (d) => `
        <tr>
          <td class="fw-semibold text-light">${window.UI.escapeHtml(d.name)}</td>
          <td class="font-mono text-info small">${window.UI.escapeHtml(d.code || '—')}</td>
          <td class="text-secondary small">${window.UI.escapeHtml(d.description || '—')}</td>
          <td><span class="status-badge badge-neutral">${Number(d.user_count || 0)} miembros</span></td>
          <td class="text-end">
            <button type="button" class="btn btn-sm btn-outline-secondary" data-action="edit" data-id="${d.id}">
              <i class="bi bi-pencil me-1"></i>Editar
            </button>
          </td>
        </tr>
      `
      )
      .join('');
  }

  async function loadDepartments() {
    tableBody.innerHTML = `
      <tr>
        <td colspan="5" class="text-center text-secondary py-4">
          <span class="spinner-border spinner-border-sm me-2"></span>Cargando departamentos...
        </td>
      </tr>
    `;
    try {
      const res = await window.ApiClient.get('/departments');
      departments = res?.data?.items || res?.data || [];
      renderTable();
    } catch (error) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="5">${window.UI.renderConnectionErrorState(error.message, 'window.ReloadDepts')}</td>
        </tr>
      `;
    }
  }

  function openModal(dept = null) {
    deptForm.reset();
    deptForm.classList.remove('was-validated');
    document.getElementById('deptId').value = dept ? dept.id : '';
    document.getElementById('deptModalTitle').textContent = dept ? 'Editar departamento' : 'Nuevo departamento';
    if (dept) {
      document.getElementById('deptName').value = dept.name || '';
      document.getElementById('deptCode').value = dept.code || '';
      document.getElementById('deptDescription').value = dept.description || '';
    }
    deptModal.show();
  }

  document.getElementById('newDeptBtn').addEventListener('click', () => openModal(null));

  tableBody.addEventListener('click', (e) => {
    const btn = e.target.closest('button[data-action="edit"]');
    if (!btn) return;
    const dept = departments.find((d) => String(d.id) === String(btn.dataset.id));
    if (dept) openModal(dept);
  });

  deptForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    deptForm.classList.add('was-validated');
    if (!deptForm.checkValidity()) return;

    const id = document.getElementById('deptId').value;
    const payload = {
      name: document.getElementById('deptName').value.trim(),
      code: document.getElementById('deptCode').value.trim() || null,
      description: document.getElementById('deptDescription').value.trim() || null
    };

    const btn = document.getElementById('saveDeptBtn');
    window.UI.setButtonLoading(btn, true, 'Guardando...');
    try {
      if (id) {
        await window.ApiClient.put(`/departments/${id}`, payload);
        window.UI.showToast('Departamento actualizado.', 'success');
      } else {
        await window.ApiClient.post('/departments', payload);
        window.UI.showToast('Departamento creado.', 'success');
      }
      deptModal.hide();
      loadDepartments();
    } catch (error) {
      window.UI.showToast(error.message, 'error');
    } finally {
      window.UI.setButtonLoading(btn, false);
    }
  });

  window.ReloadDepts = loadDepartments;
  loadDepartments();
})();
