/**
 * <eh-participants-modal> — Modal kelola daftar peserta & status kehadiran per event (Admin).
 */

import { registrationService } from '../services/registrationService.js';
import { downloadParticipantsCsv } from '../utils/csv.js';
import { escapeHtml, formatDateTimeID } from '../utils/format.js';
import { openConfirmModal } from './eh-confirm-modal.js';
import { showToast } from './eh-toast.js';

export function openParticipantsModal(event, { onChanged = null } = {}) {
  window.dispatchEvent(
    new CustomEvent('eh:open-participants', {
      detail: { event, onChanged },
    })
  );
}

class EhParticipantsModal extends HTMLElement {
  constructor() {
    super();
    this.isOpen = false;
    this.event = null;
    this.onChanged = null;
    this.loading = false;
    this.error = '';
    this.participants = [];
    this.totalRegistered = 0;
    this.maxSeats = 0;
    this.updatingId = null;
  }

  connectedCallback() {
    this.onOpen = (e) => {
      this.event = e.detail?.event || null;
      this.onChanged = e.detail?.onChanged || null;
      this.isOpen = true;
      this.fetchParticipants();
    };
    this.onKey = (e) => {
      if (this.isOpen && e.key === 'Escape') this.close();
    };

    window.addEventListener('eh:open-participants', this.onOpen);
    window.addEventListener('keydown', this.onKey);
  }

  disconnectedCallback() {
    window.removeEventListener('eh:open-participants', this.onOpen);
    window.removeEventListener('keydown', this.onKey);
  }

  close() {
    this.isOpen = false;
    this.innerHTML = '';
  }

  async fetchParticipants() {
    if (!this.event) return;
    this.loading = true;
    this.error = '';
    this.render();

    try {
      const data = await registrationService.getEventParticipants(this.event.id);
      this.participants = Array.isArray(data.participants) ? data.participants : [];
      this.totalRegistered = Number(data.total_registered || 0);
      this.maxSeats = Number(data.max_seats || this.event.max_seats || 0);
      this.loading = false;
      this.render();
    } catch (err) {
      this.loading = false;
      this.error = err?.message || 'Gagal memuat daftar peserta.';
      this.render();
    }
  }

  render() {
    if (!this.isOpen || !this.event) {
      this.innerHTML = '';
      return;
    }

    this.innerHTML = `
      <div class="modal-backdrop" data-backdrop>
        <div class="modal-panel modal-xl" role="dialog" aria-modal="true">
          <div class="modal-header">
            <div>
              <h2 class="modal-title">Daftar Peserta Event</h2>
              <div class="modal-subtitle">
                ${escapeHtml(this.event.title)} &bull; Kuota aktif:
                <strong>${this.totalRegistered} / ${this.maxSeats}</strong>
              </div>
            </div>
            <button type="button" class="modal-close" data-close aria-label="Tutup">&times;</button>
          </div>

          <div class="modal-body">
            ${
              this.loading
                ? `<div class="modal-state-note"><span class="spinner"></span><span>Memuat data peserta...</span></div>`
                : this.error
                  ? `
                  <div class="alert-box alert-error">${escapeHtml(this.error)}</div>
                  <button type="button" class="btn btn-secondary btn-sm" id="retry-participants">Coba Lagi</button>
                `
                  : this.participants.length === 0
                    ? `
                    <div class="modal-state-note">
                      Belum ada mahasiswa yang mendaftar pada event ini.
                    </div>
                  `
                    : `
                    <div class="table-responsive">
                      <table class="data-table">
                        <thead>
                          <tr>
                            <th>Nama Mahasiswa</th>
                            <th>Email</th>
                            <th>Waktu Daftar</th>
                            <th>Status Kehadiran</th>
                            <th>Aksi</th>
                          </tr>
                        </thead>
                        <tbody>
                          ${this.participants
                            .map(
                              (p) => `
                              <tr>
                                <td class="table-strong">${escapeHtml(p.name)}</td>
                                <td class="table-muted">${escapeHtml(p.email)}</td>
                                <td class="table-muted col-date">
                                  ${escapeHtml(formatDateTimeID(p.registered_at))}
                                </td>
                                <td>
                                  <select
                                    class="status-select"
                                    data-status-id="${p.id}"
                                    ${this.updatingId === Number(p.id) ? 'disabled' : ''}
                                  >
                                    ${['registered', 'attended', 'canceled']
                                      .map(
                                        (st) => `
                                        <option value="${st}" ${p.status === st ? 'selected' : ''}>
                                          ${
                                            st === 'registered'
                                              ? 'Registered (Terdaftar)'
                                              : st === 'attended'
                                                ? 'Attended (Hadir)'
                                                : 'Canceled (Dibatalkan)'
                                          }
                                        </option>
                                      `
                                      )
                                      .join('')}
                                  </select>
                                </td>
                                <td>
                                  <button
                                    type="button"
                                    class="btn btn-danger btn-sm"
                                    data-remove-reg="${p.id}"
                                    data-name="${escapeHtml(p.name)}"
                                    ${this.updatingId === Number(p.id) ? 'disabled' : ''}
                                  >
                                    Hapus
                                  </button>
                                </td>
                              </tr>
                            `
                            )
                            .join('')}
                        </tbody>
                      </table>
                    </div>
                  `
            }
          </div>

          <div class="modal-footer modal-footer-between">
            <button
              type="button"
              class="btn btn-primary btn-sm"
              id="btn-export-participants-csv"
              ${this.loading || this.error || this.participants.length === 0 ? 'disabled' : ''}
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
                <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/>
                <polyline points="7 10 12 15 17 10"/>
                <line x1="12" x2="12" y1="15" y2="3"/>
              </svg>
              Unduh CSV (Excel)
            </button>
            <button type="button" class="btn btn-secondary btn-sm" data-close>Tutup</button>
          </div>
        </div>
      </div>
    `;

    this.querySelectorAll('[data-close]').forEach((btn) =>
      btn.addEventListener('click', () => this.close())
    );
    this.querySelector('[data-backdrop]')?.addEventListener('click', (e) => {
      if (e.target.hasAttribute('data-backdrop')) this.close();
    });
    this.querySelector('#retry-participants')?.addEventListener('click', () =>
      this.fetchParticipants()
    );
    this.querySelector('#btn-export-participants-csv')?.addEventListener('click', () => {
      if (this.participants.length === 0) return;
      try {
        downloadParticipantsCsv(this.event, this.participants);
        showToast(
          `Daftar peserta (${this.participants.length} data) berhasil diunduh sebagai CSV.`,
          'success'
        );
      } catch {
        showToast('Gagal mengekspor daftar peserta ke CSV.', 'error');
      }
    });

    this.querySelectorAll('[data-status-id]').forEach((select) => {
      select.addEventListener('change', async () => {
        const regId = Number(select.getAttribute('data-status-id'));
        const newStatus = select.value;
        this.updatingId = regId;
        select.disabled = true;

        try {
          await registrationService.updateStatus(regId, newStatus);
          showToast(`Status peserta diperbarui menjadi "${newStatus}".`, 'success');
          await this.fetchParticipants();
          if (typeof this.onChanged === 'function') this.onChanged();
        } catch (err) {
          this.updatingId = null;
          select.disabled = false;
          showToast(err?.message || 'Gagal memperbarui status peserta.', 'error');
          this.fetchParticipants();
        } finally {
          this.updatingId = null;
        }
      });
    });

    this.querySelectorAll('[data-remove-reg]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const regId = Number(btn.getAttribute('data-remove-reg'));
        const name = btn.getAttribute('data-name') || 'peserta ini';
        openConfirmModal({
          title: 'Hapus Registrasi Peserta?',
          message: `Data pendaftaran ${name} akan dihapus permanen dari event ini.`,
          confirmLabel: 'Hapus Registrasi',
          danger: true,
          onConfirm: async () => {
            this.updatingId = regId;
            this.render();
            try {
              await registrationService.cancel(regId);
              showToast(`Registrasi ${name} telah dihapus.`, 'info');
              await this.fetchParticipants();
              if (typeof this.onChanged === 'function') this.onChanged();
            } catch (err) {
              showToast(err?.message || 'Gagal menghapus registrasi.', 'error');
              this.updatingId = null;
              this.render();
            } finally {
              this.updatingId = null;
            }
          },
        });
      });
    });
  }
}

if (!customElements.get('eh-participants-modal')) {
  customElements.define('eh-participants-modal', EhParticipantsModal);
}
