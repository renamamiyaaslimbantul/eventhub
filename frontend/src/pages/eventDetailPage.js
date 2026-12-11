/**
 * Halaman Detail Event (#/events/:id) — Layout 2 kolom ala Loket.com dengan Sticky Registration Box.
 */

import { authStore } from '../services/authStore.js';
import { eventService } from '../services/eventService.js';
import { registrationService } from '../services/registrationService.js';
import { openAuthModal } from '../components/eh-auth-modal.js';
import { createErrorState } from '../components/eh-loader.js';
import { showToast } from '../components/eh-toast.js';
import { openConfirmModal } from '../components/eh-confirm-modal.js';
import {
  escapeHtml,
  formatDateID,
  getCategoryVisual,
  getInitials,
  getQuotaMeta,
  isPastDate,
} from '../utils/format.js';
import { shareEvent } from '../utils/share.js';

export function mountEventDetailPage(container, eventId) {
  let currentEvent = null;
  let myRegistration = null;
  let actionLoading = false;

  container.innerHTML = `
    <div class="container">
      <div class="page-header-nav">
        <a href="#/" class="back-link">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
            <path d="m15 18-6-6 6-6"/>
          </svg>
          Kembali ke Jelajah Event
        </a>
      </div>
      <div id="detail-body">
        <eh-loader variant="detail"></eh-loader>
      </div>
    </div>
  `;

  const bodyEl = container.querySelector('#detail-body');

  async function fetchDetail() {
    if (!bodyEl) return;
    bodyEl.innerHTML = `<eh-loader variant="detail"></eh-loader>`;

    try {
      const { isParticipant } = authStore.getState();
      const [ev, myRegs] = await Promise.all([
        eventService.getById(eventId),
        isParticipant ? registrationService.getMyRegistrations().catch(() => []) : Promise.resolve([]),
      ]);

      currentEvent = ev;
      myRegistration =
        myRegs.find(
          (r) => Number(r.event_id) === Number(ev.id) && r.status !== 'canceled'
        ) || null;

      renderDetail();
    } catch (err) {
      bodyEl.innerHTML = '';
      bodyEl.appendChild(
        createErrorState({
          title: err?.status === 404 ? 'Event Tidak Ditemukan' : 'Gagal Memuat Detail Event',
          message: err?.message || 'Event mungkin telah dihapus atau koneksi terputus.',
          onRetry: err?.status === 404 ? null : fetchDetail,
        })
      );
    }
  }

  function renderSidebarActions(quota, past) {
    const { isAuthenticated, isAdmin, isParticipant } = authStore.getState();

    if (isAdmin) {
      return `
        <div class="sidebar-actions">
          <a href="#/admin" class="btn btn-primary btn-lg btn-block">Kelola di Creator Dashboard</a>
        </div>
      `;
    }

    if (isParticipant && myRegistration) {
      const isAttended = myRegistration.status === 'attended';
      return `
        <div class="sidebar-actions">
          <div class="registered-banner">
            <span>✓</span>
            <span>${
              isAttended
                ? 'Kehadiran kamu telah tercatat pada event ini.'
                : 'Kamu sudah terdaftar pada event ini.'
            }</span>
          </div>
          <a href="#/my-events" class="btn btn-secondary btn-block">Lihat di Event Saya</a>
          ${
            !isAttended && !past
              ? `
            <button type="button" class="btn btn-danger btn-block" id="btn-cancel-reg" ${
              actionLoading ? 'disabled' : ''
            }>
              ${actionLoading ? '<span class="spinner"></span> Membatalkan...' : 'Batalkan Pendaftaran'}
            </button>
          `
              : ''
          }
        </div>
      `;
    }

    if (past) {
      return `
        <div class="sidebar-actions">
          <button type="button" class="btn btn-secondary btn-lg btn-block" disabled>
            Event Telah Berlangsung
          </button>
        </div>
      `;
    }

    if (quota.isFull) {
      return `
        <div class="sidebar-actions">
          <button type="button" class="btn btn-secondary btn-lg btn-block" disabled>
            Kuota Kursi Penuh
          </button>
        </div>
      `;
    }

    if (!isAuthenticated) {
      return `
        <div class="sidebar-actions">
          <button type="button" class="btn btn-primary btn-lg btn-block" id="btn-login-to-reg">
            Masuk untuk Daftar Event
          </button>
        </div>
      `;
    }

    return `
      <div class="sidebar-actions">
        <button type="button" class="btn btn-primary btn-lg btn-block" id="btn-register-now" ${
          actionLoading ? 'disabled' : ''
        }>
          ${actionLoading ? '<span class="spinner"></span> Mendaftarkan...' : 'Daftar Event Sekarang'}
        </button>
      </div>
    `;
  }

  function renderDetail() {
    if (!bodyEl || !currentEvent) return;
    const ev = currentEvent;
    const visual = getCategoryVisual(ev.category);
    const quota = getQuotaMeta(ev.registered_count, ev.max_seats);
    const past = isPastDate(ev.event_date);

    const fallbackHtml = `
      <div class="card-poster-fallback" style="background: ${visual.gradient};">
        <div class="fallback-icon" style="width:64px;height:64px;">${visual.iconSvg}</div>
        <span class="fallback-sub">${escapeHtml(visual.subtitle)}</span>
      </div>
    `;

    bodyEl.innerHTML = `
      <div class="detail-grid">
        <div class="detail-main">
          <div class="detail-poster">
            ${
              ev.poster_url
                ? `<img src="${escapeHtml(ev.poster_url)}" alt="${escapeHtml(ev.title)}" />`
                : fallbackHtml
            }
          </div>

          <div class="detail-content">
            <div class="detail-badges">
              <span class="badge ${visual.tagClass}">${escapeHtml(ev.category)}</span>
              ${
                past
                  ? `<span class="badge badge-neutral">Selesai</span>`
                  : quota.isFull
                    ? `<span class="badge badge-danger">Kuota Penuh</span>`
                    : `<span class="badge badge-success">Pendaftaran Dibuka</span>`
              }
            </div>

            <h1 class="detail-title">${escapeHtml(ev.title)}</h1>

            <div class="detail-organizer-bar">
              <span class="user-avatar">${escapeHtml(getInitials(ev.organizer_name || 'Panitia'))}</span>
              <div>
                <div style="font-size:0.75rem;color:var(--text-muted);">Diselenggarakan oleh</div>
                <div style="font-weight:700;font-size:0.92rem;">
                  ${escapeHtml(ev.organizer_name || 'Panitia Kampus')}
                </div>
              </div>
            </div>

            <h2 class="detail-section-title">Deskripsi Acara</h2>
            <div class="detail-description">${escapeHtml(ev.description)}</div>
          </div>
        </div>

        <aside class="detail-sidebar">
          <div class="sidebar-heading">Informasi &amp; Tiket Masuk</div>

          <div class="sidebar-info-list">
            <div class="sidebar-info-row">
              <div class="sidebar-icon-box">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <rect width="18" height="18" x="3" y="4" rx="2"/>
                  <line x1="16" x2="16" y1="2" y2="6"/>
                  <line x1="8" x2="8" y1="2" y2="6"/>
                  <line x1="3" x2="21" y1="10" y2="10"/>
                </svg>
              </div>
              <div>
                <div class="sidebar-info-label">Tanggal Pelaksanaan</div>
                <div class="sidebar-info-val">${escapeHtml(formatDateID(ev.event_date, { full: true }))}</div>
              </div>
            </div>

            <div class="sidebar-info-row">
              <div class="sidebar-icon-box">
                <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                  <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
                  <circle cx="12" cy="10" r="3"/>
                </svg>
              </div>
              <div>
                <div class="sidebar-info-label">Lokasi / Media</div>
                <div class="sidebar-info-val">${escapeHtml(ev.location)}</div>
              </div>
            </div>
          </div>

          <div class="quota-box">
            <div class="quota-labels">
              <span class="quota-status ${quota.isFull ? 'full' : ''}">${escapeHtml(quota.statusLabel)}</span>
              <span class="quota-count">${quota.registered} / ${quota.max} kursi</span>
            </div>
            <div class="quota-track" style="height:8px;">
              <div class="quota-fill ${quota.isFull ? 'full' : ''}" style="width:${quota.percent}%;"></div>
            </div>
          </div>

          ${renderSidebarActions(quota, past)}

          <button type="button" class="btn btn-secondary btn-block share-detail-btn" id="btn-share-event">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="18" cy="5" r="3"/>
              <circle cx="6" cy="12" r="3"/>
              <circle cx="18" cy="19" r="3"/>
              <line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/>
              <line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>
            </svg>
            Bagikan Event
          </button>
        </aside>
      </div>
    `;

    const img = bodyEl.querySelector('.detail-poster img');
    if (img) {
      img.addEventListener('error', () => {
        img.insertAdjacentHTML('afterend', fallbackHtml);
        img.remove();
      });
    }

    bodyEl.querySelector('#btn-share-event')?.addEventListener('click', () => {
      shareEvent(ev);
    });

    bodyEl.querySelector('#btn-login-to-reg')?.addEventListener('click', () => {
      openAuthModal('login', () => fetchDetail());
    });

    bodyEl.querySelector('#btn-register-now')?.addEventListener('click', async () => {
      if (actionLoading) return;
      actionLoading = true;
      renderDetail();

      try {
        const res = await registrationService.registerForEvent(ev.id);
        myRegistration = {
          registration_id: res.registration_id,
          event_id: ev.id,
          status: res.status || 'registered',
        };
        currentEvent = {
          ...currentEvent,
          registered_count: Number(currentEvent.registered_count || 0) + 1,
        };
        showToast('Pendaftaran event berhasil! Kursimu sudah diamankan.', 'success');
      } catch (err) {
        showToast(err?.message || 'Gagal mendaftar event.', 'error');
      } finally {
        actionLoading = false;
        renderDetail();
      }
    });

    bodyEl.querySelector('#btn-cancel-reg')?.addEventListener('click', () => {
      if (!myRegistration || actionLoading) return;
      openConfirmModal({
        title: 'Batalkan Pendaftaran?',
        message: `Kursi kamu pada "${ev.title}" akan dilepas dan dapat diisi mahasiswa lain.`,
        confirmLabel: 'Ya, Batalkan',
        danger: true,
        onConfirm: async () => {
          actionLoading = true;
          renderDetail();
          try {
            await registrationService.cancel(myRegistration.registration_id);
            myRegistration = null;
            currentEvent = {
              ...currentEvent,
              registered_count: Math.max(0, Number(currentEvent.registered_count || 1) - 1),
            };
            showToast('Pendaftaran berhasil dibatalkan.', 'info');
          } catch (err) {
            showToast(err?.message || 'Gagal membatalkan pendaftaran.', 'error');
          } finally {
            actionLoading = false;
            renderDetail();
          }
        },
      });
    });
  }

  const unsubAuth = authStore.subscribe(() => {
    fetchDetail();
  });

  fetchDetail();

  return () => {
    unsubAuth();
  };
}
