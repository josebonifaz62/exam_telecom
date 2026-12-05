/**
 * ITManager - Gestión de Usuarios, Roles y Estado de Cuentas
 */
(function () {
  'use strict';

  const { ADMIN } = window.AppConfig.ROLES;
  const initialized = window.Layout.init({
    pageId: 'users',
    title: 'Usuarios',
    subtitle: 'Administración de cuentas, roles y departamentos',
    allowedRoles: [ADMIN]
  });
  if (!initialized) return;

  const state = {
    page: 1,
    limit: 10,
    search: '',
    role_id: '',
    department_id: '',
    roles: [],
    departments: [],
    items: []
  };

  const tableBody = document.getElementById('usersTableBody');
  const countBadge = document.getElementById('usersCountBadge');
  const paginationEl = document.getElementById('usersPagination');
  const userModal = new bootstrap.Modal(document.getElementById('userModal'));
  const historyModal = new bootstrap.Modal(document.getElementById('userHistoryModal'));
  const userForm = document.getElementById('userForm');

  function populateSelect(el, list, defaultLabel) {
    if (!el) return;
    el.innerHTML = `<option value="">${window.UI.escapeHtml(defaultLabel)}</option>` +
      list.map((i) => `<option value="${i.id}">${window.UI.escapeHtml(i.name)}</option>`).join('');
  }

  async function loadCatalogs() {
    try {
      const [rolesRes, deptRes] = await Promise.all([
        window.ApiClient.get('/users/roles'),
        window.ApiClient.get('/departments?limit=100')
      ]);
      state.roles = rolesRes?.data?.items || rolesRes?.data || [];
      state.departments = deptRes?.data?.items || deptRes?.data || [];

      populateSelect(document.getElementById('userRoleFilter'), state.roles, 'Todos los roles');
      populateSelect(document.getElementById('userRole'), state.roles, 'Selecciona un rol...');
      populateSelect(document.getElementById('userDeptFilter'), state.departments, 'Todos los departamentos');
      populateSelect(document.getElementById('userDepartment'), state.departments, 'Sin departamento');
    } catch (err) {
      window.UI.showToast(`No se pudieron cargar roles/departamentos: ${err.message}`, 'warning');
    }
  }

  function renderRows(items) {
    if (!items.length) {
      tableBody.innerHTML = `
        <tr>
          <td colspan="6">
            ${window.UI.renderEmptyState('bi-people', 'Sin usuarios encontrados', 'Ajusta los filtros o crea una nueva cuenta.')}
          </td>
        </tr>
      `;
      return;
    }

    tableBody.innerHTML = items
      .map((u) => {
        const isActive = u.is_active !== false;
        const roleBadge = u.role_name === ADMIN ? 'badge-violet' : u.role_name === 'Técnico' ? 'badge-info' : 'badge-neutral';
        return `
          <tr>
            <td>
              <div class="d-flex align-items-center gap-2">
                <div class="user-avatar" style="width:32px;height:32px;font-size:0.74rem;">
                  ${window.UI.escapeHtml(window.Auth.getInitials(u.full_name))}
                </div>
                <div>
                  <div class="fw-semibold text-light">${window.UI.escapeHtml(u.full_name)}</div>
                  <div class="text-secondary small">${window.UI.escapeHtml(u.email)}</div>
                </div>
              </div>
            </td>
            <td><span class="status-badge ${roleBadge}">${window.UI.escapeHtml(u.role_name || 'Usuario')}</span></td>
            <td class="text-secondary">${window.UI.escapeHtml(u.department_name || 'Sin asignar')}</td>
            <td>
              <span class="status-badge ${isActive ? 'badge-success' : 'badge-danger'}">
                ${isActive ? 'Activo' : 'Inactivo'}
              </span>
            </td>
            <td class="font-mono small text-secondary">${u.last_login_at ? window.UI.formatDateTime(u.last_login_at) : 'Nunca'}</td>
            <td class="text-end">
              <div class="d-inline-flex gap-1">
                <button type="button" class="btn btn-sm btn-outline-info" data-action="history" data-id="${u.id}" title="Equipos e historial">
                  <i class="bi bi-card-list"></i>
                </button>
                <button type="button" class="btn btn-sm btn-outline-secondary" data-action="edit" data-id="${u.id}" title="Editar">
                  <i class="bi bi-pencil"></i>
                </button>
                <button
                  type="button"
                  class="btn btn-sm ${isActive ? 'btn-outline-danger' : 'btn-outline-success'}"
                  data-action="toggle-status"
                  data-id="${u.id}"
                  title="${isActive ? 'Desactivar cuenta' : 'Activar cuenta'}"
                >
                  <i class="bi ${isActive ? 'bi-person-slash' : 'bi-person-check'}"></i>
                </button>
              </div>
            </td>
          </tr>
        `;
      })
      .join('');
  }

  async function loadUsers() {
    tableBody.innerHTML = `
      <tr>
        <td colspan="6" class="text-center text-secondary py-4">
          <span class="spinner-border spinner-border-sm me-2"></span>Cargando usuarios...
        </td>
      </tr>
    `;

    const query = new URLSearchParams({
      page: String(state.page),
      limit: String(state.limit)
    });
    if (state.search) query.set('search', state.search);
    if (state.role_id) query.set('role_id', state.role_id);
    if (state.department_id) query.set('department_id', state.department_id);

    try {
      const res = await window.ApiClient.get(`/users?${query.toString()}`);
      const payload = res?.data || res || {};
      const items = payload.items || (Array.isArray(payload) ? payload : []);
      const pagination = payload.pagination || { page: state.page, limit: state.limit, total: items.length, totalPages: 1 };

      state.items = items;
      countBadge.textContent = `${pagination.total ?? items.length} usuarios`;
      renderRows(items);
      window.UI.renderPagination(paginationEl, pagination, (p) => {
        state.page = p;
        loadUsers();
      });
    } catch (error) {
      paginationEl.innerHTML = '';
      tableBody.innerHTML = `
        <tr>
          <td colspan="6">${window.UI.renderConnectionErrorState(error.message, 'window.ReloadUsers')}</td>
        </tr>
      `;
    }
  }

  function openUserModal(user = null) {
    userForm.reset();
    userForm.classList.remove('was-validated');
    document.getElementById('userId').value = user ? user.id : '';
    document.getElementById('userModalTitle').textContent = user ? 'Editar usuario' : 'Nuevo usuario';

    const pwdInput = document.getElementById('userPassword');
    const pwdLabel = document.getElementById('userPasswordLabel');

    if (user) {
      document.getElementById('userFullName').value = user.full_name || '';
      document.getElementById('userEmail').value = user.email || '';
      document.getElementById('userRole').value = user.role_id || '';
      document.getElementById('userDepartment').value = user.department_id || '';
      document.getElementById('userPhone').value = user.phone || '';
      pwdInput.required = false;
      pwdInput.placeholder = 'Dejar vacío para conservar actual';
      pwdLabel.textContent = 'Nueva contraseña (opcional)';
    } else {
      pwdInput.required = true;
      pwdInput.placeholder = 'Mínimo 8 caracteres';
      pwdLabel.textContent = 'Contraseña *';
    }

    userModal.show();
  }

  async function openUserHistory(userId) {
    const body = document.getElementById('userHistoryBody');
    document.getElementById('userHistoryTitle').textContent = 'Equipos e historial del usuario';
    body.innerHTML = '<div class="text-center text-secondary py-4"><span class="spinner-border spinner-border-sm me-2"></span>Consultando historial...</div>';
    historyModal.show();

    try {
      const res = await window.ApiClient.get(`/users/${encodeURIComponent(userId)}/history`);
      const data = res?.data || {};
      const user = data.user || {};
      const activeAssets = data.active_assignments || [];
      const history = data.assignment_history || [];

      document.getElementById('userHistoryTitle').textContent = `Perfil — ${user.full_name || 'Usuario'}`;

      body.innerHTML = `
        <div class="mb-4 p-3 rounded-3" style="background: var(--bg-elevated); border: 1px solid var(--border-subtle);">
          <div class="row g-2 small">
            <div class="col-md-6"><span class="text-secondary">Correo:</span> ${window.UI.escapeHtml(user.email || '—')}</div>
            <div class="col-md-6"><span class="text-secondary">Rol:</span> ${window.UI.escapeHtml(user.role_name || '—')}</div>
            <div class="col-md-6"><span class="text-secondary">Departamento:</span> ${window.UI.escapeHtml(user.department_name || 'Sin departamento')}</div>
            <div class="col-md-6"><span class="text-secondary">Teléfono:</span> ${window.UI.escapeHtml(user.phone || '—')}</div>
          </div>
        </div>

        <h6 class="fw-semibold mb-2">Equipos asignados actualmente (${activeAssets.length})</h6>
        ${
          activeAssets.length
            ? `<ul class="list-group list-group-flush mb-4">
                ${activeAssets
                  .map(
                    (a) => `
                    <li class="list-group-item bg-transparent text-light border-secondary border-opacity-25 d-flex justify-content-between align-items-center px-0">
                      <div>
                        <span class="font-mono text-info small me-2">${window.UI.escapeHtml(a.asset_code)}</span>
                        <span class="fw-semibold">${window.UI.escapeHtml(a.asset_name)}</span>
                      </div>
                      <span class="text-secondary small">${window.UI.formatDate(a.assigned_at)}</span>
                    </li>
                  `
                  )
                  .join('')}
              </ul>`
            : '<p class="text-secondary small mb-4">No tiene equipos asignados actualmente.</p>'
        }

        <h6 class="fw-semibold mb-2">Historial de movimientos (${history.length})</h6>
        ${
          history.length
            ? `<div class="table-responsive">
                <table class="table table-dark-saas table-sm">
                  <thead>
                    <tr>
                      <th>Equipo</th>
                      <th>Asignado</th>
                      <th>Devuelto</th>
                    </tr>
                  </thead>
                  <tbody>
                    ${history
                      .map(
                        (h) => `
                        <tr>
                          <td>${window.UI.escapeHtml(h.asset_name)} <span class="font-mono text-info small">(${window.UI.escapeHtml(h.asset_code)})</span></td>
                          <td class="font-mono small">${window.UI.formatDate(h.assigned_at)}</td>
                          <td class="font-mono small">${h.returned_at ? window.UI.formatDate(h.returned_at) : '<span class="text-info">Activa</span>'}</td>
                        </tr>
                      `
                      )
                      .join('')}
                  </tbody>
                </table>
              </div>`
            : '<p class="text-secondary small mb-0">Sin historial de asignaciones.</p>'
        }
      `;
    } catch (error) {
      body.innerHTML = window.UI.renderConnectionErrorState(error.message);
    }
  }

  document.getElementById('newUserBtn').addEventListener('click', () => openUserModal(null));

  document.getElementById('usersFilterForm').addEventListener('submit', (e) => {
    e.preventDefault();
    state.search = document.getElementById('userSearchInput').value.trim();
    state.role_id = document.getElementById('userRoleFilter').value;
    state.department_id = document.getElementById('userDeptFilter').value;
    state.page = 1;
    loadUsers();
  });

  tableBody.addEventListener('click', async (e) => {
    const btn = e.target.closest('button[data-action]');
    if (!btn) return;
    const id = btn.dataset.id;
    const user = state.items.find((u) => String(u.id) === String(id));
    if (!user) return;

    if (btn.dataset.action === 'edit') {
      openUserModal(user);
    } else if (btn.dataset.action === 'history') {
      openUserHistory(id);
    } else if (btn.dataset.action === 'toggle-status') {
      const nextStatus = user.is_active === false;
      try {
        await window.ApiClient.patch(`/users/${id}/status`, { is_active: nextStatus });
        window.UI.showToast(`Usuario ${nextStatus ? 'activado' : 'desactivado'} correctamente.`, 'success');
        loadUsers();
      } catch (error) {
        window.UI.showToast(error.message, 'error');
      }
    }
  });

  userForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    userForm.classList.add('was-validated');
    if (!userForm.checkValidity()) return;

    const id = document.getElementById('userId').value;
    const payload = {
      full_name: document.getElementById('userFullName').value.trim(),
      email: document.getElementById('userEmail').value.trim(),
      role_id: Number(document.getElementById('userRole').value),
      department_id: document.getElementById('userDepartment').value
        ? Number(document.getElementById('userDepartment').value)
        : null,
      phone: document.getElementById('userPhone').value.trim() || null
    };

    const password = document.getElementById('userPassword').value;
    if (password) {
      payload.password = password;
    }

    const btn = document.getElementById('saveUserBtn');
    window.UI.setButtonLoading(btn, true, 'Guardando...');
    try {
      if (id) {
        await window.ApiClient.put(`/users/${id}`, payload);
        window.UI.showToast('Usuario actualizado.', 'success');
      } else {
        await window.ApiClient.post('/users', payload);
        window.UI.showToast('Usuario creado.', 'success');
      }
      userModal.hide();
      loadUsers();
    } catch (error) {
      window.UI.showToast(error.message, 'error');
    } finally {
      window.UI.setButtonLoading(btn, false);
    }
  });

  window.ReloadUsers = loadUsers;
  loadCatalogs().then(loadUsers);
})();
