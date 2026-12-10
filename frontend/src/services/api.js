/**
 * API Client terpusat berbasis Fetch API async/await.
 * Menangani header JWT, format JSON {success, message, data, errors}, dan error jaringan/HTTP.
 */

import { authStore } from './authStore.js';

export const API_BASE_URL = (
  import.meta.env.VITE_API_BASE_URL || 'http://localhost:8080'
).replace(/\/+$/, '');

export class ApiError extends Error {
  constructor(message, { status = 0, errors = null, isNetworkError = false } = {}) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.errors = errors;
    this.isNetworkError = isNetworkError;
  }
}

export async function apiRequest(
  endpoint,
  { method = 'GET', body = undefined, auth = true, signal = undefined } = {}
) {
  const url = `${API_BASE_URL}${endpoint.startsWith('/') ? endpoint : `/${endpoint}`}`;
  const headers = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  const { token } = authStore.getState();
  if (auth && token) {
    headers.Authorization = `Bearer ${token}`;
  }

  let response;
  try {
    response = await fetch(url, {
      method,
      headers,
      body: body !== undefined ? JSON.stringify(body) : undefined,
      signal,
    });
  } catch (err) {
    if (err?.name === 'AbortError') throw err;
    throw new ApiError(
      `Tidak dapat terhubung ke server API (${API_BASE_URL}). Pastikan server backend PHP sedang berjalan.`,
      { status: 0, isNetworkError: true }
    );
  }

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    throw new ApiError(
      `Respons server tidak valid (HTTP ${response.status}).`,
      { status: response.status }
    );
  }

  if (!response.ok || payload?.success === false) {
    if (response.status === 401 && auth && token && !endpoint.includes('/api/auth/login')) {
      authStore.clearSession();
      window.dispatchEvent(
        new CustomEvent('eh:toast', {
          detail: {
            type: 'error',
            message: 'Sesi login telah berakhir. Silakan masuk kembali.',
          },
        })
      );
    }

    throw new ApiError(payload?.message || `Permintaan gagal (HTTP ${response.status})`, {
      status: response.status,
      errors: payload?.errors || null,
    });
  }

  return payload;
}
