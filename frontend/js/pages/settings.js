/**
 * ITManager - Perfil de Usuario, Seguridad y Diagnóstico del Sistema
 */
(function () {
  'use strict';

  const initialized = window.Layout.init({
    pageId: 'settings',
    title: 'Configuración',
    subtitle: 'Preferencias de cuenta y estado de plataforma'
  });
  if (!initialized) return;

  const profileForm = document.getElementById('profileForm');
  const passwordForm = document.getElementById('passwordForm');
  const healthBadge = document.getElementById('healthStatusBadge');

  document.getElementById('settingsApiUrl').textContent = window.AppConfig.API_BASE_URL;

  function fillProfile(user) {
    if (!user) return;
    document.getElementById('profileFullName').value = user.full_name || '';
    document.getElementById('profileEmail').value = user.email || '';
    document.getElementById('profilePhone').value = user.phone || '';
    document.getElementById('profileDepartment').value = user.department_name || 'Sin departamento';
    document.getElementById('settingsRoleBadge').textContent = user.role || user.role_name || 'Usuario';
  }

  async function loadProfile() {
    fillProfile(window.Auth.getUser());
    try {
      const res = await window.ApiClient.get('/auth/me');
      const user = res?.data?.user || res?.data || res;
      if (user) {
        fillProfile(user);
        window.Auth.setSession(window.Auth.getToken(), user);
      }
    } catch {
      // Mantiene datos actuales si hay fallo temporal de red
    }
  }

  async function checkHealth() {
    healthBadge.className = 'status-badge badge-neutral';
    healthBadge.textContent = 'Verificando...';
    try {
      const res = await window.ApiClient.get('/health', { skipAuthRedirect: true });
      const dbOk = res?.data?.database === 'connected' || res?.status === 'ok';
      healthBadge.className = `status-badge ${dbOk ? 'badge-success' : 'badge-warning'}`;
      healthBadge.textContent = dbOk ? 'En línea (PostgreSQL OK)' : 'API activa';
    } catch {
      healthBadge.className = 'status-badge badge-danger';
      healthBadge.textContent = 'Sin conexión';
    }
  }

  profileForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    profileForm.classList.add('was-validated');
    if (!profileForm.checkValidity()) return;

    const btn = document.getElementById('saveProfileBtn');
    window.UI.setButtonLoading(btn, true, 'Guardando...');
    try {
      const res = await window.ApiClient.put('/auth/profile', {
        full_name: document.getElementById('profileFullName').value.trim(),
        phone: document.getElementById('profilePhone').value.trim() || null
      });
      const updatedUser = res?.data?.user || res?.data;
      if (updatedUser) {
        window.Auth.setSession(window.Auth.getToken(), updatedUser);
      }
      window.UI.showToast('Perfil actualizado correctamente.', 'success');
    } catch (error) {
      window.UI.showToast(error.message, 'error');
    } finally {
      window.UI.setButtonLoading(btn, false);
    }
  });

  passwordForm.addEventListener('submit', async (e) => {
    e.preventDefault();
    passwordForm.classList.add('was-validated');
    if (!passwordForm.checkValidity()) return;

    const currentPassword = document.getElementById('currentPassword').value;
    const newPassword = document.getElementById('newPassword').value;
    const confirmPassword = document.getElementById('confirmPassword').value;

    if (newPassword !== confirmPassword) {
      window.UI.showToast('La confirmación de contraseña no coincide.', 'warning');
      return;
    }

    const btn = document.getElementById('savePasswordBtn');
    window.UI.setButtonLoading(btn, true, 'Actualizando...');
    try {
      await window.ApiClient.put('/auth/password', {
        current_password: currentPassword,
        new_password: newPassword
      });
      passwordForm.reset();
      passwordForm.classList.remove('was-validated');
      window.UI.showToast('Contraseña actualizada correctamente.', 'success');
    } catch (error) {
      window.UI.showToast(error.message, 'error');
    } finally {
      window.UI.setButtonLoading(btn, false);
    }
  });

  document.getElementById('checkHealthBtn').addEventListener('click', checkHealth);

  loadProfile();
  checkHealth();
})();
