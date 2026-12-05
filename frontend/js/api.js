/**
 * ITManager - Cliente HTTP centralizado para API REST
 */
(function (global) {
  'use strict';

  class ApiError extends Error {
    constructor(message, status = 0, code = 'UNKNOWN_ERROR', details = null) {
      super(message);
      this.name = 'ApiError';
      this.status = status;
      this.code = code;
      this.details = details;
    }
  }

  async function request(endpoint, options = {}) {
    const {
      method = 'GET',
      body = null,
      headers = {},
      timeout = global.AppConfig.REQUEST_TIMEOUT_MS,
      skipAuthRedirect = false
    } = options;

    const controller = new AbortController();
    const timerId = setTimeout(() => controller.abort(), timeout);

    const token = localStorage.getItem(global.AppConfig.STORAGE_KEYS.TOKEN);
    const requestHeaders = {
      Accept: 'application/json',
      ...headers
    };

    if (token) {
      requestHeaders.Authorization = `Bearer ${token}`;
    }

    let payload = body;
    if (body && !(body instanceof FormData) && typeof body === 'object') {
      requestHeaders['Content-Type'] = 'application/json';
      payload = JSON.stringify(body);
    }

    const baseUrl = global.AppConfig.API_BASE_URL.replace(/\/+$/, '');
    const path = endpoint.startsWith('/') ? endpoint : `/${endpoint}`;
    const url = `${baseUrl}${path}`;

    try {
      const response = await fetch(url, {
        method,
        headers: requestHeaders,
        body: payload,
        signal: controller.signal
      });

      clearTimeout(timerId);

      const contentType = response.headers.get('content-type') || '';
      let data = null;

      if (contentType.includes('application/json')) {
        data = await response.json().catch(() => null);
      } else {
        const text = await response.text().catch(() => '');
        data = text ? { message: text } : null;
      }

      if (!response.ok) {
        if (response.status === 401 && !skipAuthRedirect) {
          if (global.Auth) {
            global.Auth.clearSession();
          }
          if (!window.location.pathname.endsWith('login.html')) {
            window.location.href = 'login.html?reason=session_expired';
          }
        }

        const msg =
          (data && (data.message || data.error)) ||
          `Error HTTP ${response.status} al comunicarse con el servidor.`;

        throw new ApiError(
          msg,
          response.status,
          (data && data.code) || `HTTP_${response.status}`,
          data && data.errors ? data.errors : data
        );
      }

      return data;
    } catch (err) {
      clearTimeout(timerId);

      if (err instanceof ApiError) {
        throw err;
      }

      if (err.name === 'AbortError') {
        throw new ApiError(
          'Tiempo de espera agotado al conectar con el servidor API.',
          0,
          'TIMEOUT_ERROR'
        );
      }

      throw new ApiError(
        `No se pudo establecer conexión con el servidor API (${baseUrl}). Verifica que el backend esté activo.`,
        0,
        'NETWORK_ERROR'
      );
    }
  }

  global.ApiClient = {
    ApiError,
    request,
    get: (endpoint, opts) => request(endpoint, { ...opts, method: 'GET' }),
    post: (endpoint, body, opts) => request(endpoint, { ...opts, method: 'POST', body }),
    put: (endpoint, body, opts) => request(endpoint, { ...opts, method: 'PUT', body }),
    patch: (endpoint, body, opts) => request(endpoint, { ...opts, method: 'PATCH', body }),
    delete: (endpoint, opts) => request(endpoint, { ...opts, method: 'DELETE' })
  };
})(window);
