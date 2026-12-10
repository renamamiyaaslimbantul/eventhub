/**
 * <eh-toast> — Komponen Web Component untuk notifikasi mengambang (sukses/error/info).
 */

import { escapeHtml } from '../utils/format.js';

export function showToast(message, type = 'info') {
  window.dispatchEvent(
    new CustomEvent('eh:toast', {
      detail: { message, type },
    })
  );
}

class EhToast extends HTMLElement {
  connectedCallback() {
    this.innerHTML = `<div class="toast-stack" role="status" aria-live="polite"></div>`;
    this.stack = this.querySelector('.toast-stack');
    this.onToast = (e) => this.push(e.detail?.message, e.detail?.type);
    window.addEventListener('eh:toast', this.onToast);
  }

  disconnectedCallback() {
    window.removeEventListener('eh:toast', this.onToast);
  }

  push(message, type = 'info') {
    if (!message || !this.stack) return;
    const item = document.createElement('div');
    item.className = `toast-item ${type}`;
    item.innerHTML = `
      <div class="toast-msg">${escapeHtml(message)}</div>
      <button type="button" class="toast-close" aria-label="Tutup">&times;</button>
    `;

    const remove = () => {
      if (item.parentNode) item.remove();
    };

    item.querySelector('.toast-close')?.addEventListener('click', remove);
    this.stack.appendChild(item);
    setTimeout(remove, 4200);
  }
}

if (!customElements.get('eh-toast')) {
  customElements.define('eh-toast', EhToast);
}
