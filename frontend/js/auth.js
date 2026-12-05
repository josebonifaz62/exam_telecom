/**
 * ITManager - Gestión de sesión, JWT y control de acceso por roles
 */
(function (global) {
  'use strict';

  const { TOKEN, USER } = global.AppConfig.STORAGE_KEYS;

  function getToken() {
    return localStorage.getItem(TOKEN);
  }

  function getUser() {
    try {
      const raw = localStorage.getItem(USER);
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  function setSession(token, user) {
    localStorage.setItem(TOKEN, token);
    localStorage.setItem(USER, JSON.stringify(user));
  }

  function clearSession() {
    localStorage.removeItem(TOKEN);
    localStorage.removeItem(USER);
  }

  function isAuthenticated() {
    return Boolean(getToken() && getUser());
  }

  function getUserRole() {
    const user = getUser();
    return user ? user.role || user.role_name || '' : '';
  }

  function hasRole(allowedRoles) {
    if (!allowedRoles || allowedRoles.length === 0) return true;
    const currentRole = getUserRole();
    return allowedRoles.includes(currentRole);
  }

  function requireAuth(allowedRoles = []) {
    if (!isAuthenticated()) {
      window.location.replace('login.html');
      return false;
    }
    if (allowedRoles.length > 0 && !hasRole(allowedRoles)) {
      window.location.replace('dashboard.html?error=forbidden');
      return false;
    }
    return true;
  }

  function redirectIfAuthenticated() {
    if (isAuthenticated()) {
      window.location.replace('dashboard.html');
    }
  }

  async function logout() {
    try {
      if (getToken() && global.ApiClient) {
        await global.ApiClient.post('/auth/logout', {}, { skipAuthRedirect: true });
      }
    } catch {
      // Cerramos sesión localmente incluso si el servidor no responde
    } finally {
      clearSession();
      window.location.href = 'login.html';
    }
  }

  function getInitials(fullName) {
    if (!fullName || typeof fullName !== 'string') return 'IT';
    const parts = fullName.trim().split(/\s+/);
    if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }

  global.Auth = {
    getToken,
    getUser,
    setSession,
    clearSession,
    isAuthenticated,
    getUserRole,
    hasRole,
    requireAuth,
    redirectIfAuthenticated,
    logout,
    getInitials
  };
})(window);
