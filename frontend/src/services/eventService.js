/**
 * EventService — operasi CRUD endpoint /api/events.
 */

import { apiRequest } from './api.js';

export const eventService = {
  async getAll({ category = '', search = '', signal } = {}) {
    const params = new URLSearchParams();
    if (category) params.set('category', category);
    if (search) params.set('search', search);
    const qs = params.toString() ? `?${params.toString()}` : '';

    const res = await apiRequest(`/api/events${qs}`, { auth: false, signal });
    return Array.isArray(res.data) ? res.data : [];
  },

  async getById(id) {
    const res = await apiRequest(`/api/events/${encodeURIComponent(id)}`, { auth: false });
    return res.data;
  },

  async create(payload) {
    const res = await apiRequest('/api/events', {
      method: 'POST',
      body: payload,
    });
    return res.data;
  },

  async update(id, payload) {
    const res = await apiRequest(`/api/events/${encodeURIComponent(id)}`, {
      method: 'PUT',
      body: payload,
    });
    return res.data;
  },

  async remove(id) {
    return apiRequest(`/api/events/${encodeURIComponent(id)}`, {
      method: 'DELETE',
    });
  },
};
