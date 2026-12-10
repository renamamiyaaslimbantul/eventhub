/**
 * <eh-loader> & State Helpers — komponen loading skeleton dan tampilan error/kosong elegan.
 */

import { escapeHtml } from '../utils/format.js';

class EhLoader extends HTMLElement {
  connectedCallback() {
    const variant = this.getAttribute('variant') || 'grid';
    if (variant === 'detail') {
      this.innerHTML = `
        <div class="detail-grid">
          <div class="skeleton-card shimmer" style="height: 440px;"></div>
          <div class="skeleton-card shimmer" style="height: 310px;"></div>
        </div>
      `;
      return;
    }

    if (variant === 'list') {
      this.innerHTML = `
        <div class="tickets-list">
          <div class="skeleton-card shimmer" style="height: 112px;"></div>
          <div class="skeleton-card shimmer" style="height: 112px;"></div>
          <div class="skeleton-card shimmer" style="height: 112px;"></div>
        </div>
      `;
      return;
    }

    const count = Number(this.getAttribute('count') || 6);
    this.innerHTML = `
      <div class="skeleton-grid" aria-busy="true" aria-label="Memuat data">
        ${Array.from({ length: count })
          .map(() => `<div class="skeleton-card shimmer"></div>`)
          .join('')}
      </div>
    `;
  }
}

if (!customElements.get('eh-loader')) {
  customElements.define('eh-loader', EhLoader);
}

/**
 * Buat elemen DOM untuk pesan gagal memuat data + tombol coba lagi.
 */
export function createErrorState({ title = 'Gagal Memuat Data', message = '', onRetry = null }) {
  const el = document.createElement('div');
  el.className = 'state-box';
  el.innerHTML = `
    <div class="state-icon error">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <circle cx="12" cy="12" r="10"/>
        <line x1="12" x2="12" y1="8" y2="12"/>
        <line x1="12" x2="12.01" y1="16" y2="16"/>
      </svg>
    </div>
    <h3 class="state-title">${escapeHtml(title)}</h3>
    <p class="state-desc">${escapeHtml(message)}</p>
    ${onRetry ? `<button type="button" class="btn btn-primary" data-retry>Coba Muat Ulang</button>` : ''}
  `;
  if (onRetry) {
    el.querySelector('[data-retry]')?.addEventListener('click', onRetry);
  }
  return el;
}

/**
 * Buat elemen DOM untuk kondisi data kosong.
 */
export function createEmptyState({
  title = 'Belum Ada Data',
  message = '',
  actionLabel = '',
  onAction = null,
}) {
  const el = document.createElement('div');
  el.className = 'state-box';
  el.innerHTML = `
    <div class="state-icon">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
        <rect width="18" height="18" x="3" y="4" rx="2"/>
        <line x1="16" x2="16" y1="2" y2="6"/>
        <line x1="8" x2="8" y1="2" y2="6"/>
        <line x1="3" x2="21" y1="10" y2="10"/>
      </svg>
    </div>
    <h3 class="state-title">${escapeHtml(title)}</h3>
    <p class="state-desc">${escapeHtml(message)}</p>
    ${
      actionLabel && onAction
        ? `<button type="button" class="btn btn-secondary" data-action>${escapeHtml(actionLabel)}</button>`
        : ''
    }
  `;
  if (actionLabel && onAction) {
    el.querySelector('[data-action]')?.addEventListener('click', onAction);
  }
  return el;
}
