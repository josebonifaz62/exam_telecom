/**
 * ITManager - Utilidades UI (Seguridad XSS, Toasts, Estados, Formateadores)
 */
(function (global) {
  'use strict';

  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function formatDate(dateInput) {
    if (!dateInput) return '—';
    const date = new Date(dateInput);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    }).format(date);
  }

  function formatDateTime(dateInput) {
    if (!dateInput) return '—';
    const date = new Date(dateInput);
    if (Number.isNaN(date.getTime())) return '—';
    return new Intl.DateTimeFormat('es-ES', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  }

  function formatCurrency(amount) {
    if (amount === null || amount === undefined || amount === '') return '—';
    const num = Number(amount);
    if (Number.isNaN(num)) return '—';
    return new Intl.NumberFormat('es-ES', {
      style: 'currency',
      currency: 'USD',
      minimumFractionDigits: 2
    }).format(num);
  }

  function renderBadge(value, map) {
    const key = String(value || '').toLowerCase();
    const info = (map && map[key]) || { label: value || 'N/A', badge: 'badge-neutral' };
    return `<span class="status-badge ${info.badge}">${escapeHtml(info.label)}</span>`;
  }

  function getToastContainer() {
    let container = document.getElementById('saasToastContainer');
    if (!container) {
      container = document.createElement('div');
      container.id = 'saasToastContainer';
      container.className = 'toast-container-saas';
      document.body.appendChild(container);
    }
    return container;
  }

  function showToast(message, type = 'info', duration = 4200) {
    const container = getToastContainer();
    const icons = {
      success: 'bi-check-circle-fill text-success',
      error: 'bi-exclamation-octagon-fill text-danger',
      warning: 'bi-exclamation-triangle-fill text-warning',
      info: 'bi-info-circle-fill text-info'
    };

    const toast = document.createElement('div');
    toast.className = 'saas-toast';
    toast.setAttribute('role', 'alert');
    toast.innerHTML = `
      <i class="bi ${icons[type] || icons.info} fs-5 mt-1"></i>
      <div class="flex-grow-1 small">${escapeHtml(message)}</div>
      <button type="button" class="btn-close btn-close-sm ms-2" aria-label="Cerrar"></button>
    `;

    const closeBtn = toast.querySelector('.btn-close');
    const removeToast = () => {
      toast.style.opacity = '0';
      toast.style.transform = 'translateY(8px)';
      toast.style.transition = 'all 150ms ease';
      setTimeout(() => toast.remove(), 160);
    };

    closeBtn.addEventListener('click', removeToast);
    container.appendChild(toast);

    if (duration > 0) {
      setTimeout(removeToast, duration);
    }
  }

  function setButtonLoading(button, isLoading, loadingText = 'Procesando...') {
    if (!button) return;
    if (isLoading) {
      if (!button.dataset.originalHtml) {
        button.dataset.originalHtml = button.innerHTML;
      }
      button.disabled = true;
      button.innerHTML = `<span class="spinner-border spinner-border-sm me-2" role="status" aria-hidden="true"></span>${escapeHtml(loadingText)}`;
    } else {
      button.disabled = false;
      if (button.dataset.originalHtml) {
        button.innerHTML = button.dataset.originalHtml;
      }
    }
  }

  function renderEmptyState(iconClass, title, description = '') {
    return `
      <div class="empty-state">
        <i class="bi ${escapeHtml(iconClass)}"></i>
        <div class="fw-semibold text-light mb-1">${escapeHtml(title)}</div>
        ${description ? `<div class="small text-secondary">${escapeHtml(description)}</div>` : ''}
      </div>
    `;
  }

  function renderConnectionErrorState(errorMessage, retryCallbackName = '') {
    return `
      <div class="empty-state">
        <i class="bi bi-cloud-slash text-danger"></i>
        <div class="fw-semibold text-light mb-1">Error de conexión con la API</div>
        <div class="small text-secondary mb-3">${escapeHtml(errorMessage)}</div>
        ${
          retryCallbackName
            ? `<button type="button" class="btn btn-sm btn-outline-secondary" onclick="${retryCallbackName}()">
                 <i class="bi bi-arrow-clockwise me-1"></i>Reintentar
               </button>`
            : ''
        }
      </div>
    `;
  }

  function renderPagination(container, { page = 1, totalPages = 1, total = 0, limit = 10 }, onPageChange) {
    if (!container) return;
    if (total === 0) {
      container.innerHTML = '';
      return;
    }

    const start = (page - 1) * limit + 1;
    const end = Math.min(page * limit, total);
    const pages = [];
    const maxVisible = 5;
    let startPage = Math.max(1, page - Math.floor(maxVisible / 2));
    const endPage = Math.min(totalPages, startPage + maxVisible - 1);
    if (endPage - startPage + 1 < maxVisible) {
      startPage = Math.max(1, endPage - maxVisible + 1);
    }

    for (let i = startPage; i <= endPage; i += 1) {
      pages.push(i);
    }

    container.innerHTML = `
      <div class="d-flex flex-wrap align-items-center justify-content-between gap-2 px-3 py-2 border-top border-secondary border-opacity-25">
        <div class="small text-secondary">
          Mostrando <span class="text-light fw-semibold">${start}</span>–<span class="text-light fw-semibold">${end}</span>
          de <span class="text-light fw-semibold">${total}</span> registros
        </div>
        <nav aria-label="Paginación">
          <ul class="pagination pagination-sm mb-0">
            <li class="page-item ${page <= 1 ? 'disabled' : ''}">
              <button class="page-link bg-dark border-secondary text-light" data-page="${page - 1}" ${page <= 1 ? 'disabled' : ''}>
                <i class="bi bi-chevron-left"></i>
              </button>
            </li>
            ${pages
              .map(
                (p) => `
                <li class="page-item ${p === page ? 'active' : ''}">
                  <button class="page-link ${p === page ? 'bg-primary border-primary text-white' : 'bg-dark border-secondary text-light'}" data-page="${p}">
                    ${p}
                  </button>
                </li>
              `
              )
              .join('')}
            <li class="page-item ${page >= totalPages ? 'disabled' : ''}">
              <button class="page-link bg-dark border-secondary text-light" data-page="${page + 1}" ${page >= totalPages ? 'disabled' : ''}>
                <i class="bi bi-chevron-right"></i>
              </button>
            </li>
          </ul>
        </nav>
      </div>
    `;

    container.querySelectorAll('button[data-page]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const nextPage = Number(btn.dataset.page);
        if (nextPage >= 1 && nextPage <= totalPages && nextPage !== page) {
          onPageChange(nextPage);
        }
      });
    });
  }

  global.UI = {
    escapeHtml,
    formatDate,
    formatDateTime,
    formatCurrency,
    renderBadge,
    showToast,
    setButtonLoading,
    renderEmptyState,
    renderConnectionErrorState,
    renderPagination
  };
})(window);
