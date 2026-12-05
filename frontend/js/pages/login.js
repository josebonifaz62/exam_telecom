/**
 * ITManager - Lógica de inicio de sesión
 */
(function () {
  'use strict';

  window.Auth.redirectIfAuthenticated();

  const form = document.getElementById('loginForm');
  const emailInput = document.getElementById('emailInput');
  const passwordInput = document.getElementById('passwordInput');
  const toggleBtn = document.getElementById('togglePasswordBtn');
  const submitBtn = document.getElementById('loginSubmitBtn');
  const alertBox = document.getElementById('loginAlert');
  const endpointPreview = document.getElementById('apiEndpointPreview');

  if (endpointPreview) {
    endpointPreview.textContent = window.AppConfig.API_BASE_URL;
  }

  function showError(message, type = 'danger') {
    alertBox.className = `alert alert-${type} py-2 px-3 small`;
    alertBox.innerHTML = `<i class="bi bi-exclamation-triangle-fill me-2"></i>${window.UI.escapeHtml(message)}`;
    alertBox.classList.remove('d-none');
  }

  function hideError() {
    alertBox.classList.add('d-none');
  }

  // Mostrar motivo si la sesión expiró
  const params = new URLSearchParams(window.location.search);
  if (params.get('reason') === 'session_expired') {
    showError('Tu sesión expiró. Por favor inicia sesión nuevamente.', 'warning');
  }

  // Mostrar / ocultar contraseña
  if (toggleBtn) {
    toggleBtn.addEventListener('click', () => {
      const isPassword = passwordInput.type === 'password';
      passwordInput.type = isPassword ? 'text' : 'password';
      toggleBtn.innerHTML = isPassword
        ? '<i class="bi bi-eye-slash"></i>'
        : '<i class="bi bi-eye"></i>';
    });
  }

  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    hideError();

    const email = emailInput.value.trim();
    const password = passwordInput.value;

    form.classList.add('was-validated');
    if (!form.checkValidity() || !email || password.length < 6) {
      return;
    }

    window.UI.setButtonLoading(submitBtn, true, 'Autenticando...');

    try {
      const response = await window.ApiClient.post(
        '/auth/login',
        { email, password },
        { skipAuthRedirect: true }
      );

      const token = response?.data?.token || response?.token;
      const user = response?.data?.user || response?.user;

      if (!token || !user) {
        throw new Error('Respuesta de autenticación incompleta del servidor.');
      }

      window.Auth.setSession(token, user);
      window.location.href = 'dashboard.html';
    } catch (error) {
      showError(error.message || 'No se pudo iniciar sesión.');
    } finally {
      window.UI.setButtonLoading(submitBtn, false);
    }
  });
})();
