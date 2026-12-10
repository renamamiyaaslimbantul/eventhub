/**
 * Halaman Creator Dashboard Admin (#/admin) — Statistik, CRUD Event, & Manajemen Peserta.
 */

import { authStore } from '../services/authStore.js';
import { eventService } from '../services/eventService.js';
import { openAuthModal } from '../components/eh-auth-modal.js';
import { createEmptyState, createErrorState } from '../components/eh-loader.js';
import { openEventFormModal } from '../components/eh-event-form-modal.js';
import { openParticipantsModal } from '../components/eh-participants-modal.js';
import { openConfirmModal } from '../components/eh-confirm-modal.js';
import { showToast } from '../components/eh-toast.js';
import {
  escapeHtml,
  formatDateID,
  getCategoryVisual,
  getQuotaMeta,
  isPastDate,
} from '../utils/format.js';

export function mountAdminPage(container) {
  let events = [];
  let filterCategory = '';
  let filterKeyword = '';

  function renderGuardOrShell() {
    const { isAuthenticated, isAdmin } = authStore.getState();

    if (!isAuthenticated) {
      container.innerHTML = `<div class="container" id="admin-guard"></div>`;
      container.querySelector('#admin-guard')?.appendChild(
        createEmptyState({
          title: 'Login Admin Diperlukan',
          message: 'Silakan masuk menggunakan akun Admin untuk membuka Creator Dashboard.',
          actionLabel: 'Masuk Sebagai Admin',
          onAction: () => openAuthModal('login'),
        })
      );
      return false;
    }

    if (!isAdmin) {
      container.innerHTML = `<div class="container" id="admin-guard"></div>`;
      container.querySelector('#admin-guard')?.appendChild(
        createEmptyState({
          title: 'Akses Ditolak (403)',
          message: 'Halaman Creator Dashboard hanya dapat diakses oleh pengguna dengan role Admin.',
          actionLabel: 'Kembali ke Beranda',
          onAction: () => {
            window.location.hash = '#/';
          },
        })
      );
      return false;
    }

    container.innerHTML = `
      <div class="container">
        <div class="page-top">
          <div>
            <h1 class="page-title">Creator Dashboard</h1>
            <p class="page-subtitle">Kelola acara kampus, kuota kursi, dan kehadiran peserta secara terpusat.</p>
          </div>
          <button type="button" class="btn btn-primary btn-lg" id="btn-create-event">
            + Buat Event Baru
          </button>
        </div>

        <div class="stats-grid" id="admin-stats">
          <div class="stat-panel">
            <div class="stat-panel-label">Total Event</div>
            <div class="stat-panel-value" data-adm-stat="total">-</div>
          </div>
          <div class="stat-panel">
            <div class="stat-panel-label">Total Peserta Aktif</div>
            <div class="stat-panel-value orange" data-adm-stat="registered">-</div>
          </div>
          <div class="stat-panel">
            <div class="stat-panel-label">Total Kapasitas Kursi</div>
            <div class="stat-panel-value" data-adm-stat="capacity">-</div>
          </div>
          <div class="stat-panel">
            <div class="stat-panel-label">Tingkat Keterisian</div>
            <div class="stat-panel-value" data-adm-stat="rate">-</div>
          </div>
        </div>

        <div class="table-card">
          <div class="table-toolbar">
            <div class="category-pills" id="admin-cat-pills">
              ${['', 'Webinar', 'Workshop', 'Seminar']
                .map(
                  (c) => `
                  <button
                    type="button"
                    class="pill-btn ${filterCategory === c ? 'active' : ''}"
                    data-adm-cat="${c}"
                  >
                    ${c || 'Semua'}
                  </button>
                `
                )
                .join('')}
            </div>

            <div style="min-width:240px;">
              <input
                type="search"
                id="admin-table-search"
                class="form-control"
                placeholder="Filter judul atau lokasi..."
                value="${escapeHtml(filterKeyword)}"
                style="padding:0.48rem 0.85rem;font-size:0.85rem;"
              />
            </div>
          </div>

          <div id="admin-table-body">
            <div style="padding:2rem;"><eh-loader variant="list"></eh-loader></div>
          </div>
        </div>
      </div>
    `;

    container.querySelector('#btn-create-event')?.addEventListener('click', () => {
      openEventFormModal({
        event: null,
        onSaved: () => loadAdminEvents(),
      });
    });

    container.querySelectorAll('[data-adm-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        filterCategory = btn.getAttribute('data-adm-cat') || '';
        container.querySelectorAll('[data-adm-cat]').forEach((b) => {
          b.classList.toggle('active', (b.getAttribute('data-adm-cat') || '') === filterCategory);
        });
        renderTable();
      });
    });

    const searchInput = container.querySelector('#admin-table-search');
    searchInput?.addEventListener('input', () => {
      filterKeyword = searchInput.value.trim().toLowerCase();
      renderTable();
    });

    return true;
  }

  function updateSummaryStats() {
    const total = events.length;
    let regSum = 0;
    let capSum = 0;

    events.forEach((ev) => {
      regSum += Math.max(0, Number(ev.registered_count) || 0);
      capSum += Math.max(0, Number(ev.max_seats) || 0);
    });

    const rate = capSum > 0 ? `${Math.round((regSum / capSum) * 100)}%` : '0%';

    const setStat = (key, val) => {
      const el = container.querySelector(`[data-adm-stat="${key}"]`);
      if (el) el.textContent = String(val);
    };

    setStat('total', total);
    setStat('registered', regSum);
    setStat('capacity', capSum);
    setStat('rate', rate);
  }

  async function loadAdminEvents() {
    if (!renderGuardOrShell()) return;

    const tableBody = container.querySelector('#admin-table-body');
    if (!tableBody) return;
    tableBody.innerHTML = `<div style="padding:1.5rem;"><eh-loader variant="list"></eh-loader></div>`;

    try {
      events = await eventService.getAll();
      updateSummaryStats();
      renderTable();
    } catch (err) {
      tableBody.innerHTML = '';
      tableBody.appendChild(
        createErrorState({
          title: 'Gagal Memuat Data Event',
          message: err?.message || 'Tidak dapat mengambil daftar event dari server.',
          onRetry: loadAdminEvents,
        })
      );
    }
  }

  function renderTable() {
    const tableBody = container.querySelector('#admin-table-body');
    if (!tableBody) return;

    const filtered = events.filter((ev) => {
      if (filterCategory && ev.category !== filterCategory) return false;
      if (filterKeyword) {
        const hay = `${ev.title} ${ev.location}`.toLowerCase();
        if (!hay.includes(filterKeyword)) return false;
      }
      return true;
    });

    if (filtered.length === 0) {
      tableBody.innerHTML = '';
      tableBody.appendChild(
        createEmptyState({
          title: events.length === 0 ? 'Belum Ada Event Dibuat' : 'Tidak Ada Event yang Cocok',
          message:
            events.length === 0
              ? 'Mulai publikasikan event kampus pertama melalui tombol "+ Buat Event Baru".'
              : 'Coba ubah filter kategori atau kata kunci pencarian.',
          actionLabel: events.length === 0 ? '+ Buat Event Baru' : '',
          onAction:
            events.length === 0
              ? () => openEventFormModal({ event: null, onSaved: () => loadAdminEvents() })
              : null,
        })
      );
      return;
    }

    tableBody.innerHTML = `
      <div class="table-responsive">
        <table class="data-table">
          <thead>
            <tr>
              <th>Acara &amp; Lokasi</th>
              <th>Kategori</th>
              <th>Tanggal</th>
              <th>Kuota Kursi</th>
              <th>Aksi Manajemen</th>
            </tr>
          </thead>
          <tbody>
            ${filtered
              .map((ev) => {
                const visual = getCategoryVisual(ev.category);
                const quota = getQuotaMeta(ev.registered_count, ev.max_seats);
                const past = isPastDate(ev.event_date);

                return `
                  <tr>
                    <td style="min-width:240px;">
                      <a
                        href="#/events/${ev.id}"
                        style="font-weight:700;color:var(--text-primary);display:block;margin-bottom:0.2rem;"
                      >
                        ${escapeHtml(ev.title)}
                      </a>
                      <span style="font-size:0.79rem;color:var(--text-muted);">
                        📍 ${escapeHtml(ev.location)}
                      </span>
                    </td>
                    <td>
                      <span class="badge ${visual.tagClass}">${escapeHtml(ev.category)}</span>
                    </td>
                    <td style="white-space:nowrap;">
                      <div>${escapeHtml(formatDateID(ev.event_date))}</div>
                      ${
                        past
                          ? `<span style="font-size:0.72rem;color:var(--text-muted);">Selesai</span>`
                          : ''
                      }
                    </td>
                    <td style="min-width:155px;">
                      <div style="display:flex;justify-content:space-between;font-size:0.78rem;margin-bottom:0.3rem;">
                        <strong style="color:${quota.isFull ? 'var(--danger)' : 'var(--accent-hover)'};">
                          ${quota.registered} / ${quota.max}
                        </strong>
                        <span style="color:var(--text-muted);">${quota.percent}%</span>
                      </div>
                      <div class="quota-track">
                        <div class="quota-fill ${quota.isFull ? 'full' : ''}" style="width:${quota.percent}%;"></div>
                      </div>
                    </td>
                    <td>
                      <div class="row-actions">
                        <button
                          type="button"
                          class="btn btn-secondary btn-sm"
                          data-participants="${ev.id}"
                        >
                          Peserta (${quota.registered})
                        </button>
                        <button
                          type="button"
                          class="btn btn-ghost btn-sm"
                          data-edit="${ev.id}"
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          class="btn btn-danger btn-sm"
                          data-delete="${ev.id}"
                        >
                          Hapus
                        </button>
                      </div>
                    </td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    `;

    tableBody.querySelectorAll('[data-participants]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.getAttribute('data-participants'));
        const ev = events.find((item) => Number(item.id) === id);
        if (ev) {
          openParticipantsModal(ev, {
            onChanged: () => loadAdminEvents(),
          });
        }
      });
    });

    tableBody.querySelectorAll('[data-edit]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.getAttribute('data-edit'));
        const ev = events.find((item) => Number(item.id) === id);
        if (ev) {
          openEventFormModal({
            event: ev,
            onSaved: () => loadAdminEvents(),
          });
        }
      });
    });

    tableBody.querySelectorAll('[data-delete]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const id = Number(btn.getAttribute('data-delete'));
        const ev = events.find((item) => Number(item.id) === id);
        if (!ev) return;

        openConfirmModal({
          title: 'Hapus Event Ini?',
          message: `Event "${ev.title}" beserta seluruh data pendaftarannya akan dihapus permanen.`,
          confirmLabel: 'Ya, Hapus Event',
          danger: true,
          onConfirm: async () => {
            try {
              await eventService.remove(id);
              events = events.filter((item) => Number(item.id) !== id);
              updateSummaryStats();
              renderTable();
              showToast('Event berhasil dihapus.', 'info');
            } catch (err) {
              showToast(err?.message || 'Gagal menghapus event.', 'error');
            }
          },
        });
      });
    });
  }

  const unsubAuth = authStore.subscribe(() => loadAdminEvents());
  loadAdminEvents();

  return () => {
    unsubAuth();
  };
}
