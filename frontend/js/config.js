/**
 * ITManager - Configuración global del Frontend
 */
(function (global) {
  'use strict';

  const isLocalStaticDev =
    ['5500', '5501', '5173', '4173', '8000', '8081'].includes(window.location.port) ||
    window.location.protocol === 'file:';

  const DEFAULT_API_BASE = isLocalStaticDev
    ? 'http://localhost:3000/api'
    : '/api';

  const API_BASE_URL =
    window.ITMANAGER_API_URL ||
    localStorage.getItem('itmanager_api_url') ||
    DEFAULT_API_BASE;

  const ROLES = Object.freeze({
    ADMIN: 'Administrador',
    TECH: 'Técnico',
    USER: 'Usuario'
  });

  const ASSET_STATUS_MAP = Object.freeze({
    disponible: { label: 'Disponible', badge: 'badge-success' },
    asignado: { label: 'Asignado', badge: 'badge-info' },
    mantenimiento: { label: 'En mantenimiento', badge: 'badge-warning' },
    fuera_servicio: { label: 'Fuera de servicio', badge: 'badge-danger' },
    baja: { label: 'Dado de baja', badge: 'badge-neutral' }
  });

  const INCIDENT_STATUS_MAP = Object.freeze({
    pendiente: { label: 'Pendiente', badge: 'badge-warning' },
    asignada: { label: 'Asignada', badge: 'badge-violet' },
    en_proceso: { label: 'En proceso', badge: 'badge-info' },
    resuelta: { label: 'Resuelta', badge: 'badge-success' }
  });

  const INCIDENT_PRIORITY_MAP = Object.freeze({
    baja: { label: 'Baja', badge: 'badge-neutral' },
    media: { label: 'Media', badge: 'badge-info' },
    alta: { label: 'Alta', badge: 'badge-warning' },
    critica: { label: 'Crítica', badge: 'badge-danger' }
  });

  const MAINTENANCE_STATUS_MAP = Object.freeze({
    programado: { label: 'Programado', badge: 'badge-violet' },
    en_proceso: { label: 'En proceso', badge: 'badge-info' },
    completado: { label: 'Completado', badge: 'badge-success' },
    cancelado: { label: 'Cancelado', badge: 'badge-neutral' }
  });

  global.AppConfig = Object.freeze({
    APP_NAME: 'ITManager',
    APP_VERSION: '1.0.0',
    API_BASE_URL,
    REQUEST_TIMEOUT_MS: 12000,
    STORAGE_KEYS: {
      TOKEN: 'itmanager_token',
      USER: 'itmanager_user'
    },
    ROLES,
    ASSET_STATUS_MAP,
    INCIDENT_STATUS_MAP,
    INCIDENT_PRIORITY_MAP,
    MAINTENANCE_STATUS_MAP
  });
})(window);
