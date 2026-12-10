/**
 * AuthService — komunikasi endpoint /api/auth/* (login, register, me, logout).
 */

import { apiRequest } from './api.js';
import { authStore } from './authStore.js';

export const authService = {
  async login({ email, password }) {
    const res = await apiRequest('/api/auth/login', {
      method: 'POST',
      auth: false,
      body: { email, password },
    });
    authStore.setSession(res.data);
    return res.data;
  },

  async register({ name, email, password }) {
    const res = await apiRequest('/api/auth/register', {
      method: 'POST',
      auth: false,
      body: { name, email, password },
    });
    authStore.setSession(res.data);
    return res.data;
  },

  async fetchProfile() {
    const { token } = authStore.getState();
    if (!token) return null;
    const res = await apiRequest('/api/auth/me');
    authStore.updateUser(res.data);
    return res.data;
  },

  logout() {
    authStore.clearSession();
  },
};
