/**
 * Halaman Event Saya (#/my-events) — Daftar tiket/registrasi milik Participant ala Loket "Tiket Saya".
 */

import { authStore } from '../services/authStore.js';
import { registrationService } from '../services/registrationService.js';
import { openAuthModal } from '../components/eh-auth-modal.js';
import { createEmptyState, createErrorState } from '../components/eh-loader.js';
import { showToast } from '../components/eh-toast.js';
import { openConfirmModal } from '../components/eh-confirm-modal.js';
import {
  escapeHtml,
  formatDateID,
  formatDateTimeID,
  getCategoryVisual,
  isPastDate,
} from '../utils/format.js';

const STATUS_FILTERS = [
  { label: 'Semua', value: '' },
  { label: 'Terdaftar', value: 'registered' },
  { label: 'Hadir', value: 'attended' },
  { label: 'Dibatalkan', value: 'canceled' },
];

function renderStatusBadge(status) {
  if (status === 'attended') {
    return `<span class="badge badge-success">✓ Hadir (Attended)</span>`;
  }
  if (status === 'canceled') {
    return `<span class="badge badge-danger">Dibatalkan</span>`;
  }
  return `<span class="badge badge-registered">Terdaftar Aktif</span>`;
}

export function mountMyEventsPage(container) {
  let registrations = [];
  let activeFilter = '';
  let cancelingId = null;

  function renderGuardOrShell() {
    const { isAuthenticated, isAdmin } = authStore.getState();

    if (!isAuthenticated) {
      container.innerHTML = `<div class="container" id="guard-wrap"></div>`;
      container.querySelector('#guard-wrap')?.appendChild(
        createEmptyState({
          title: 'Silakan Masuk Terlebih Dahulu',
          message: 'Masuk sebagai Participant untuk melihat daftar event yang kamu ikuti.',
          actionLabel: 'Masuk Akun',
          onAction: () => openAuthModal('login'),
        })
      );
      return false;
    }

    if (isAdmin) {
      container.innerHTML = `<div class="container" id="guard-wrap"></div>`;
      container.querySelector('#guard-wrap')?.appendChild(
        createEmptyState({
          title: 'Kamu Masuk Sebagai Admin',
          message: 'Akun Admin mengelola acara & daftar peserta melalui Creator Dashboard.',
          actionLabel: 'Buka Creator Dashboard',
          onAction: () => {
            window.location.hash = '#/admin';
          },
        })
      );
      return false;
    }

    container.innerHTML = `
      <div class="container">
        <div class="page-top">
          <div>
            <h1 class="page-title">Event Saya</h1>
            <p class="page-subtitle">Daftar seminar, workshop, dan webinar yang telah kamu daftari.</p>
          </div>
          <a href="#/" class="btn btn-secondary">+ Cari Event Lain</a>
        </div>

        <div class="filter-bar">
          <div class="category-pills" id="status-pills"></div>
          <div class="filter-summary" id="my-events-count"></div>
        </div>

        <div id="my-events-body">
          <eh-loader variant="list"></eh-loader>
        </div>
      </div>
    `;
    return true;
  }

  function renderFilterPills() {
    const wrap = container.querySelector('#status-pills');
    if (!wrap) return;

    wrap.innerHTML = STATUS_FILTERS.map(
      (f) => `
        <button
          type="button"
          class="pill-btn ${activeFilter === f.value ? 'active' : ''}"
          data-status="${escapeHtml(f.value)}"
        >
          ${escapeHtml(f.label)}
        </button>
      `
    ).join('');

    wrap.querySelectorAll('[data-status]').forEach((btn) => {
      btn.addEventListener('click', () => {
        activeFilter = btn.getAttribute('data-status') || '';
        renderFilterPills();
        renderList();
      });
    });
  }

  async function loadRegistrations() {
    if (!renderGuardOrShell()) return;
    renderFilterPills();

    const bodyEl = container.querySelector('#my-events-body');
    if (!bodyEl) return;
    bodyEl.innerHTML = `<eh-loader variant="list"></eh-loader>`;

    try {
      registrations = await registrationService.getMyRegistrations();
      renderList();
    } catch (err) {
      bodyEl.innerHTML = '';
      bodyEl.appendChild(
        createErrorState({
          title: 'Gagal Memuat Event Saya',
          message: err?.message || 'Terjadi kesalahan saat mengambil data registrasi.',
          onRetry: loadRegistrations,
        })
      );
    }
  }

  function renderList() {
    const bodyEl = container.querySelector('#my-events-body');
    const countEl = container.querySelector('#my-events-count');
    if (!bodyEl) return;

    const filtered = activeFilter
      ? registrations.filter((r) => r.status === activeFilter)
      : registrations;

    if (countEl) {
      countEl.textContent = `${filtered.length} registrasi ditampilkan`;
    }

    if (filtered.length === 0) {
      bodyEl.innerHTML = '';
      bodyEl.appendChild(
        createEmptyState({
          title: activeFilter ? 'Tidak Ada Registrasi di Status Ini' : 'Belum Mengikuti Event',
          message: activeFilter
            ? 'Coba pilih tab status lain untuk melihat riwayat pendaftaranmu.'
            : 'Jelajahi katalog event kampus dan daftarkan dirimu sekarang.',
          actionLabel: activeFilter ? 'Lihat Semua' : 'Jelajahi Event',
          onAction: () => {
            if (activeFilter) {
              activeFilter = '';
              renderFilterPills();
              renderList();
            } else {
              window.location.hash = '#/';
            }
          },
        })
      );
      return;
    }

    bodyEl.innerHTML = `
      <div class="tickets-list">
        ${filtered
          .map((item) => {
            const visual = getCategoryVisual(item.category);
            const past = isPastDate(item.event_date);
            const canCancel = item.status === 'registered' && !past;
            const isCanceling = cancelingId === Number(item.registration_id);

            return `
              <article class="ticket-card status-${escapeHtml(item.status)}">
                <div class="ticket-main">
                  <div class="ticket-badges">
                    <span class="badge ${visual.tagClass}">${escapeHtml(item.category)}</span>
                    ${renderStatusBadge(item.status)}
                  </div>
                  <h3 class="ticket-title" data-goto="${item.event_id}">
                    ${escapeHtml(item.title)}
                  </h3>
                  <div class="ticket-meta">
                    <span>📅 ${escapeHtml(formatDateID(item.event_date, { full: true }))}</span>
                    <span>📍 ${escapeHtml(item.location)}</span>
                    <span>🕒 Terdaftar: ${escapeHtml(formatDateTimeID(item.registered_at))}</span>
                  </div>
                </div>

                <div class="ticket-actions">
                  <a href="#/events/${item.event_id}" class="btn btn-secondary btn-sm">Detail</a>
                  ${
                    canCancel
                      ? `
                    <button
                      type="button"
                      class="btn btn-danger btn-sm"
                      data-cancel="${item.registration_id}"
                      data-title="${escapeHtml(item.title)}"
                      ${isCanceling ? 'disabled' : ''}
                    >
                      ${isCanceling ? '<span class="spinner"></span>' : 'Batalkan'}
                    </button>
                  `
                      : ''
                  }
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    `;

    bodyEl.querySelectorAll('[data-goto]').forEach((el) => {
      el.addEventListener('click', () => {
        window.location.hash = `#/events/${el.getAttribute('data-goto')}`;
      });
    });

    bodyEl.querySelectorAll('[data-cancel]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const regId = Number(btn.getAttribute('data-cancel'));
        const title = btn.getAttribute('data-title') || 'event ini';
        openConfirmModal({
          title: 'Batalkan Pendaftaran Event?',
          message: `Pendaftaran kamu untuk "${title}" akan dihapus.`,
          confirmLabel: 'Ya, Batalkan',
          danger: true,
          onConfirm: async () => {
            cancelingId = regId;
            renderList();
            try {
              await registrationService.cancel(regId);
              registrations = registrations.filter((r) => Number(r.registration_id) !== regId);
              showToast('Pendaftaran event telah dibatalkan.', 'info');
            } catch (err) {
              showToast(err?.message || 'Gagal membatalkan pendaftaran.', 'error');
            } finally {
              cancelingId = null;
              renderList();
            }
          },
        });
      });
    });
  }

  const unsubAuth = authStore.subscribe(() => loadRegistrations());
  loadRegistrations();

  return () => {
    unsubAuth();
  };
}
