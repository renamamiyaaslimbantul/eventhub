/**
 * <eh-confirm-modal> — Modal konfirmasi reusable untuk aksi sensitif (hapus event / batal daftar).
 */

import { escapeHtml } from '../utils/format.js';

export function openConfirmModal(options) {
  window.dispatchEvent(new CustomEvent('eh:open-confirm', { detail: options }));
}

class EhConfirmModal extends HTMLElement {
  constructor() {
    super();
    this.opts = null;
  }

  connectedCallback() {
    this.onOpen = (e) => {
      this.opts = e.detail || null;
      this.render();
    };
    this.onKey = (e) => {
      if (this.opts && e.key === 'Escape') {
        this.close();
      }
    };
    window.addEventListener('eh:open-confirm', this.onOpen);
    window.addEventListener('keydown', this.onKey);
  }

  disconnectedCallback() {
    window.removeEventListener('eh:open-confirm', this.onOpen);
    window.removeEventListener('keydown', this.onKey);
  }

  close() {
    this.opts = null;
    this.innerHTML = '';
  }

  render() {
    if (!this.opts) {
      this.innerHTML = '';
      return;
    }

    const {
      title = 'Konfirmasi Tindakan',
      message = 'Apakah kamu yakin ingin melanjutkan?',
      confirmLabel = 'Lanjutkan',
      cancelLabel = 'Batal',
      danger = false,
      onConfirm = null,
    } = this.opts;

    this.innerHTML = `
      <div class="modal-backdrop" data-backdrop>
        <div class="modal-panel" role="dialog" aria-modal="true" style="max-width: 430px;">
          <div class="modal-header">
            <h2 class="modal-title">${escapeHtml(title)}</h2>
            <button type="button" class="modal-close" data-close aria-label="Tutup">&times;</button>
          </div>
          <div class="modal-body">
            <p style="color: var(--text-secondary); font-size: 0.93rem;">
              ${escapeHtml(message)}
            </p>
          </div>
          <div class="modal-footer">
            <button type="button" class="btn btn-ghost" data-close>${escapeHtml(cancelLabel)}</button>
            <button type="button" class="btn ${danger ? 'btn-danger' : 'btn-primary'}" data-confirm>
              ${escapeHtml(confirmLabel)}
            </button>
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
    this.querySelector('[data-confirm]')?.addEventListener('click', () => {
      const fn = onConfirm;
      this.close();
      if (typeof fn === 'function') fn();
    });
  }
}

if (!customElements.get('eh-confirm-modal')) {
  customElements.define('eh-confirm-modal', EhConfirmModal);
}
