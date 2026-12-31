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
    const iconSvg =
      type === 'success'
        ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"/><polyline points="22 4 12 14.01 9 11.01"/></svg>`
        : type === 'error'
          ? `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="8" y2="12"/><line x1="12" x2="12.01" y1="16" y2="16"/></svg>`
          : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" x2="12" y1="16" y2="12"/><line x1="12" x2="12.01" y1="8" y2="8"/></svg>`;

    const item = document.createElement('div');
    item.className = `toast-item ${type}`;
    item.innerHTML = `
      <span class="toast-icon" aria-hidden="true">${iconSvg}</span>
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
