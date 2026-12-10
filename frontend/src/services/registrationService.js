/**
 * RegistrationService — pendaftaran peserta & manajemen kehadiran.
 */

import { apiRequest } from './api.js';

export const registrationService = {
  async registerForEvent(eventId) {
    const res = await apiRequest(`/api/events/${encodeURIComponent(eventId)}/register`, {
      method: 'POST',
    });
    return res.data;
  },

  async getMyRegistrations() {
    const res = await apiRequest('/api/registrations/me');
    return Array.isArray(res.data) ? res.data : [];
  },

  async getEventParticipants(eventId) {
    const res = await apiRequest(`/api/events/${encodeURIComponent(eventId)}/participants`);
    return res.data;
  },

  async updateStatus(registrationId, status) {
    const res = await apiRequest(
      `/api/registrations/${encodeURIComponent(registrationId)}/status`,
      {
        method: 'PATCH',
        body: { status },
      }
    );
    return res.data;
  },

  async cancel(registrationId) {
    return apiRequest(`/api/registrations/${encodeURIComponent(registrationId)}`, {
      method: 'DELETE',
    });
  },
};
