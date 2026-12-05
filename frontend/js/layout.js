/**
 * ITManager - Renderizador compartido de Sidebar, Topbar y Centro de Notificaciones
 */
(function (global) {
  'use strict';

  const { ADMIN, TECH, USER } = global.AppConfig.ROLES;

  const NAV_SECTIONS = [
    {
      label: 'Principal',
      items: [
        { id: 'dashboard', label: 'Dashboard', href: 'dashboard.html', icon: 'bi-grid-1x2-fill', roles: [ADMIN, TECH, USER] }
      ]
    },
    {
      label: 'Infraestructura',
      items: [
        { id: 'assets', label: 'Inventario', href: 'assets.html', icon: 'bi-pc-display', roles: [ADMIN, TECH, USER] },
        { id: 'categories', label: 'Categorías', href: 'categories.html', icon: 'bi-tags', roles: [ADMIN, TECH] },
        { id: 'locations', label: 'Ubicaciones', href: 'locations.html', icon: 'bi-geo-alt', roles: [ADMIN, TECH] },
        { id: 'users', label: 'Usuarios', href: 'users.html', icon: 'bi-people', roles: [ADMIN] },
        { id: 'departments', label: 'Departamentos', href: 'departments.html', icon: 'bi-diagram-3', roles: [ADMIN] }
      ]
    },
    {
      label: 'Operaciones',
      items: [
        { id: 'assignments', label: 'Asignaciones', href: 'assignments.html', icon: 'bi-arrow-left-right', roles: [ADMIN, TECH, USER] },
        { id: 'incidents', label: 'Incidencias', href: 'incidents.html', icon: 'bi-exclamation-diamond', roles: [ADMIN, TECH, USER] },
        { id: 'maintenance', label: 'Mantenimientos', href: 'maintenance.html', icon: 'bi-tools', roles: [ADMIN, TECH] },
        { id: 'notifications', label: 'Notificaciones', href: 'notifications.html', icon: 'bi-bell', roles: [ADMIN, TECH, USER], badgeId: 'sidebarNotifCount' }
      ]
    },
    {
      label: 'Gobierno y Sistema',
      items: [
        { id: 'reports', label: 'Reportes', href: 'reports.html', icon: 'bi-file-earmark-bar-graph', roles: [ADMIN, TECH] },
        { id: 'audit', label: 'Auditoría', href: 'audit.html', icon: 'bi-shield-check', roles: [ADMIN] },
        { id: 'settings', label: 'Configuración', href: 'settings.html', icon: 'bi-sliders', roles: [ADMIN, TECH, USER] }
      ]
    }
  ];

  function buildSidebarHtml(activePageId, user) {
    const role = user?.role || user?.role_name || USER;
    const initials = global.Auth.getInitials(user?.full_name || user?.name || 'Usuario');

    const navHtml = NAV_SECTIONS.map((section) => {
      const visibleItems = section.items.filter((item) => item.roles.includes(role));
      if (visibleItems.length === 0) return '';

      const linksHtml = visibleItems
        .map((item) => {
          const isActive = item.id === activePageId ? 'active' : '';
          const badge = item.badgeId
            ? `<span class="sidebar-pill d-none" id="${item.badgeId}">0</span>`
            : '';
          return `
            <a href="${item.href}" class="sidebar-link ${isActive}">
              <i class="bi ${item.icon}"></i>
              <span>${global.UI.escapeHtml(item.label)}</span>
              ${badge}
            </a>
          `;
        })
        .join('');

      return `
        <div class="nav-section-label">${global.UI.escapeHtml(section.label)}</div>
        ${linksHtml}
      `;
    }).join('');

    return `
      <div class="sidebar-brand">
        <a href="dashboard.html" class="brand-link">
          <div class="brand-logo-wrap">
            <img src="assets/logo.svg" alt="ITManager Logo" />
          </div>
          <div>
            <div class="brand-title">
              ITManager <span class="brand-badge">Pro</span>
            </div>
            <div class="text-secondary" style="font-size: 0.68rem;">Infraestructura TI</div>
          </div>
        </a>
        <button type="button" class="icon-btn d-lg-none" id="closeSidebarBtn" aria-label="Cerrar menú">
          <i class="bi bi-x-lg"></i>
        </button>
      </div>

      <nav class="sidebar-nav" aria-label="Navegación principal">
        ${navHtml}
      </nav>

      <div class="sidebar-footer">
        <div class="sidebar-user-card">
          <div class="user-avatar">${global.UI.escapeHtml(initials)}</div>
          <div class="flex-grow-1 min-w-0">
            <div class="fw-semibold text-truncate small">${global.UI.escapeHtml(user?.full_name || user?.name || 'Sesión')}</div>
            <div class="text-secondary text-truncate" style="font-size: 0.72rem;">${global.UI.escapeHtml(role)}</div>
          </div>
          <button type="button" class="icon-btn" id="sidebarLogoutBtn" title="Cerrar sesión" aria-label="Cerrar sesión" style="width:32px;height:32px;">
            <i class="bi bi-box-arrow-right"></i>
          </button>
        </div>
      </div>
    `;
  }

  function buildTopbarHtml(title, subtitle, user) {
    const role = user?.role || user?.role_name || 'Usuario';
    const fullName = user?.full_name || user?.name || 'Usuario';
    const initials = global.Auth.getInitials(fullName);

    return `
      <div class="topbar-left">
        <button type="button" class="icon-btn d-lg-none" id="openSidebarBtn" aria-label="Abrir menú">
          <i class="bi bi-list fs-5"></i>
        </button>
        <div class="min-w-0">
          <h1 class="topbar-page-title">${global.UI.escapeHtml(title)}</h1>
          ${subtitle ? `<div class="topbar-subtitle d-none d-sm-block">${global.UI.escapeHtml(subtitle)}</div>` : ''}
        </div>
      </div>

      <form class="topbar-search d-none d-md-block" id="globalSearchForm">
        <i class="bi bi-search"></i>
        <input
          type="search"
          id="globalSearchInput"
          placeholder="Buscar equipo, serie o código..."
          aria-label="Buscador global"
        />
      </form>

      <div class="topbar-actions">
        <div class="dropdown">
          <button
            type="button"
            class="icon-btn"
            id="notifBellBtn"
            data-bs-toggle="dropdown"
            aria-expanded="false"
            title="Centro de notificaciones"
            aria-label="Notificaciones"
          >
            <i class="bi bi-bell"></i>
            <span class="notif-dot-count d-none" id="topbarNotifBadge">0</span>
          </button>
          <div class="dropdown-menu dropdown-menu-end notif-dropdown" aria-labelledby="notifBellBtn">
            <div class="d-flex align-items-center justify-content-between px-3 py-2 border-bottom border-secondary border-opacity-25">
              <span class="fw-semibold small">Notificaciones</span>
              <a href="notifications.html" class="small text-info">Ver todas</a>
            </div>
            <div id="topbarNotifList" class="p-2" style="max-height: 290px; overflow-y: auto;">
              <div class="text-center text-secondary small py-3">Cargando alertas...</div>
            </div>
          </div>
        </div>

        <div class="dropdown">
          <button
            type="button"
            class="profile-trigger"
            id="profileMenuBtn"
            data-bs-toggle="dropdown"
            aria-expanded="false"
          >
            <div class="user-avatar" style="width:30px;height:30px;font-size:0.74rem;">
              ${global.UI.escapeHtml(initials)}
            </div>
            <div class="d-none d-xl-block text-start lh-sm">
              <div class="small fw-semibold">${global.UI.escapeHtml(fullName)}</div>
              <div class="text-secondary" style="font-size: 0.7rem;">${global.UI.escapeHtml(role)}</div>
            </div>
            <i class="bi bi-chevron-down text-secondary small d-none d-xl-inline"></i>
          </button>
          <ul class="dropdown-menu dropdown-menu-end" aria-labelledby="profileMenuBtn">
            <li class="px-3 py-2">
              <div class="fw-semibold small text-light">${global.UI.escapeHtml(fullName)}</div>
              <div class="text-secondary" style="font-size: 0.75rem;">${global.UI.escapeHtml(user?.email || '')}</div>
            </li>
            <li><hr class="dropdown-divider" /></li>
            <li>
              <a class="dropdown-item" href="settings.html">
                <i class="bi bi-person-gear me-2"></i>Perfil y configuración
              </a>
            </li>
            <li>
              <a class="dropdown-item" href="notifications.html">
                <i class="bi bi-bell me-2"></i>Centro de alertas
              </a>
            </li>
            <li><hr class="dropdown-divider" /></li>
            <li>
              <button type="button" class="dropdown-item text-danger" id="topbarLogoutBtn">
                <i class="bi bi-box-arrow-right me-2"></i>Cerrar sesión
              </button>
            </li>
          </ul>
        </div>
      </div>
    `;
  }

  async function loadTopbarNotifications() {
    const listEl = document.getElementById('topbarNotifList');
    const topBadge = document.getElementById('topbarNotifBadge');
    const sideBadge = document.getElementById('sidebarNotifCount');
    if (!listEl) return;

    try {
      const res = await global.ApiClient.get('/notifications?limit=5');
      const items = res?.data?.items || res?.items || res?.data || [];
      const unreadCount =
        typeof res?.data?.unreadCount === 'number'
          ? res.data.unreadCount
          : items.filter((n) => !n.is_read).length;

      [topBadge, sideBadge].forEach((badge) => {
        if (!badge) return;
        if (unreadCount > 0) {
          badge.textContent = unreadCount > 99 ? '99+' : String(unreadCount);
          badge.classList.remove('d-none');
        } else {
          badge.classList.add('d-none');
        }
      });

      if (!items.length) {
        listEl.innerHTML = '<div class="text-center text-secondary small py-3">Sin notificaciones recientes.</div>';
        return;
      }

      listEl.innerHTML = items
        .slice(0, 5)
        .map((n) => `
          <div class="notif-item ${n.is_read ? '' : 'unread'}">
            <div class="d-flex justify-content-between gap-2">
              <span class="fw-semibold small text-light">${global.UI.escapeHtml(n.title || 'Alerta del sistema')}</span>
              <span class="text-muted" style="font-size:0.68rem;">${global.UI.formatDate(n.created_at)}</span>
            </div>
            <div class="text-secondary mt-1" style="font-size:0.78rem;">${global.UI.escapeHtml(n.message || '')}</div>
          </div>
        `)
        .join('');
    } catch {
      listEl.innerHTML =
        '<div class="text-center text-secondary small py-3">Notificaciones disponibles al conectar con la API.</div>';
    }
  }

  function initLayout({ pageId, title, subtitle = '', allowedRoles = [] }) {
    if (!global.Auth.requireAuth(allowedRoles)) {
      return false;
    }

    const user = global.Auth.getUser();
    const sidebarEl = document.getElementById('appSidebar');
    const topbarEl = document.getElementById('appTopbar');
    const backdropEl = document.getElementById('sidebarBackdrop');

    if (sidebarEl) {
      sidebarEl.innerHTML = buildSidebarHtml(pageId, user);
    }
    if (topbarEl) {
      topbarEl.innerHTML = buildTopbarHtml(title, subtitle, user);
    }

    // Mobile drawer handlers
    const openBtn = document.getElementById('openSidebarBtn');
    const closeBtn = document.getElementById('closeSidebarBtn');
    const toggleSidebar = (open) => {
      if (!sidebarEl || !backdropEl) return;
      sidebarEl.classList.toggle('open', open);
      backdropEl.classList.toggle('show', open);
    };

    if (openBtn) openBtn.addEventListener('click', () => toggleSidebar(true));
    if (closeBtn) closeBtn.addEventListener('click', () => toggleSidebar(false));
    if (backdropEl) backdropEl.addEventListener('click', () => toggleSidebar(false));

    // Logout handlers
    const sideLogout = document.getElementById('sidebarLogoutBtn');
    const topLogout = document.getElementById('topbarLogoutBtn');
    if (sideLogout) sideLogout.addEventListener('click', global.Auth.logout);
    if (topLogout) topLogout.addEventListener('click', global.Auth.logout);

    // Global search handler
    const searchForm = document.getElementById('globalSearchForm');
    if (searchForm) {
      searchForm.addEventListener('submit', (e) => {
        e.preventDefault();
        const query = document.getElementById('globalSearchInput')?.value.trim();
        if (query) {
          window.location.href = `assets.html?search=${encodeURIComponent(query)}`;
        }
      });
    }

    loadTopbarNotifications();
    return true;
  }

  global.Layout = {
    init: initLayout,
    refreshNotifications: loadTopbarNotifications
  };
})(window);
