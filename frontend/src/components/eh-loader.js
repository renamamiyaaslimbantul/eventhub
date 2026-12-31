/**
 * <eh-loader> & State Helpers — komponen loading skeleton dan tampilan error/kosong elegan.
 */

import { escapeHtml } from '../utils/format.js';

class EhLoader extends HTMLElement {
  connectedCallback() {
    const variant = this.getAttribute('variant') || 'grid';
    if (variant === 'detail') {
      this.innerHTML = `
        <div class="detail-grid" aria-busy="true" aria-label="Memuat detail event">
          <div class="skeleton-surface">
            <div class="skeleton-poster shimmer" style="aspect-ratio: 16/9;"></div>
            <div class="skeleton-pad">
              <div class="skeleton-line shimmer" style="width: 28%; height: 22px;"></div>
              <div class="skeleton-line shimmer" style="width: 82%; height: 32px; margin-top: 14px;"></div>
              <div class="skeleton-line shimmer" style="width: 100%; height: 60px; margin-top: 20px;"></div>
              <div class="skeleton-line shimmer" style="width: 92%; height: 14px; margin-top: 24px;"></div>
              <div class="skeleton-line shimmer" style="width: 86%; height: 14px; margin-top: 10px;"></div>
              <div class="skeleton-line shimmer" style="width: 68%; height: 14px; margin-top: 10px;"></div>
            </div>
          </div>
          <div class="skeleton-surface skeleton-pad">
            <div class="skeleton-line shimmer" style="width: 55%; height: 14px;"></div>
            <div class="skeleton-line shimmer" style="width: 100%; height: 48px; margin-top: 18px;"></div>
            <div class="skeleton-line shimmer" style="width: 100%; height: 48px; margin-top: 14px;"></div>
            <div class="skeleton-line shimmer" style="width: 100%; height: 42px; margin-top: 22px;"></div>
            <div class="skeleton-line shimmer" style="width: 100%; height: 38px; margin-top: 12px;"></div>
          </div>
        </div>
      `;
      return;
    }

    if (variant === 'list') {
      this.innerHTML = `
        <div class="tickets-list" aria-busy="true" aria-label="Memuat daftar">
          ${Array.from({ length: 3 })
            .map(
              () => `
            <div class="skeleton-surface skeleton-list-row">
              <div class="skeleton-line shimmer" style="width: 62px; height: 64px; flex-shrink: 0;"></div>
              <div style="flex: 1;">
                <div class="skeleton-line shimmer" style="width: 26%; height: 18px;"></div>
                <div class="skeleton-line shimmer" style="width: 64%; height: 22px; margin-top: 10px;"></div>
                <div class="skeleton-line shimmer" style="width: 48%; height: 13px; margin-top: 10px;"></div>
              </div>
              <div class="skeleton-line shimmer" style="width: 96px; height: 34px; flex-shrink: 0;"></div>
            </div>
          `
            )
            .join('')}
        </div>
      `;
      return;
    }

    const count = Number(this.getAttribute('count') || 6);
    this.innerHTML = `
      <div class="skeleton-grid" aria-busy="true" aria-label="Memuat daftar event">
        ${Array.from({ length: count })
          .map(
            () => `
          <div class="skeleton-card">
            <div class="skeleton-poster shimmer"></div>
            <div class="skeleton-card-body">
              <div class="skeleton-line shimmer" style="width: 86%; height: 20px;"></div>
              <div class="skeleton-line shimmer" style="width: 60%; height: 20px; margin-top: 8px;"></div>
              <div class="skeleton-line shimmer" style="width: 54%; height: 13px; margin-top: 16px;"></div>
              <div class="skeleton-line shimmer" style="width: 72%; height: 13px; margin-top: 8px;"></div>
              <div class="skeleton-line shimmer" style="width: 100%; height: 6px; margin-top: 22px;"></div>
            </div>
            <div class="skeleton-card-foot">
              <div class="skeleton-line shimmer" style="width: 42%; height: 14px;"></div>
              <div class="skeleton-line shimmer" style="width: 24%; height: 14px;"></div>
            </div>
          </div>
        `
          )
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
