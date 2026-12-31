/**
 * <eh-navbar> — Sticky Navbar ala Loket.com dengan live search & navigasi berbasis role.
 */

import { authStore } from '../services/authStore.js';
import { authService } from '../services/authService.js';
import { getFavoriteIds } from '../services/favoritesStore.js';
import { escapeHtml, getInitials } from '../utils/format.js';
import { openAuthModal } from './eh-auth-modal.js';
import { showToast } from './eh-toast.js';

let currentSearch = '';

export function getNavbarSearch() {
  return currentSearch;
}

export function setNavbarSearch(val, { silent = false } = {}) {
  currentSearch = val;
  window.dispatchEvent(new CustomEvent('eh:sync-search-input', { detail: val }));
  if (!silent) {
    window.dispatchEvent(new CustomEvent('eh:search-change', { detail: val }));
  }
}

class EhNavbar extends HTMLElement {
  connectedCallback() {
    this.debounceTimer = null;
    this.buildShell();
    this.renderActions();

    this.unsubAuth = authStore.subscribe(() => this.renderActions());
    this.onHash = () => this.renderActions();
    this.onFavorites = () => this.renderActions();
    this.onSyncInput = (e) => {
      const input = this.querySelector('#nav-search-input');
      const clearBtn = this.querySelector('#nav-search-clear');
      if (input && input.value !== e.detail) {
        input.value = e.detail;
      }
      if (clearBtn) {
        clearBtn.style.display = e.detail ? 'grid' : 'none';
      }
    };

    window.addEventListener('hashchange', this.onHash);
    window.addEventListener('eh:favorites-change', this.onFavorites);
    window.addEventListener('storage', this.onFavorites);
    window.addEventListener('eh:sync-search-input', this.onSyncInput);
  }

  disconnectedCallback() {
    if (this.unsubAuth) this.unsubAuth();
    window.removeEventListener('hashchange', this.onHash);
    window.removeEventListener('eh:favorites-change', this.onFavorites);
    window.removeEventListener('storage', this.onFavorites);
    window.removeEventListener('eh:sync-search-input', this.onSyncInput);
  }

  buildShell() {
    this.innerHTML = `
      <header class="navbar-wrap">
        <div class="container navbar-inner">
          <a href="#/" class="brand-link" aria-label="Beranda EventHub">
            <span class="brand-logo" aria-hidden="true">
              <svg viewBox="0 0 36 36" fill="none">
                <rect width="36" height="36" rx="9" fill="#172F28"/>
                <rect x="5.5" y="5.5" width="25" height="25" rx="5" stroke="#B69A69" stroke-opacity="0.65" stroke-width="1.2"/>
                <path d="M12 12.5h12M12 18h9.5M12 23.5h12M12 12.5v11" stroke="#F6F3EC" stroke-width="2" stroke-linecap="square"/>
                <circle cx="24" cy="18" r="1.75" fill="#B69A69"/>
              </svg>
            </span>
            <span class="brand-wordmark">
              <span class="brand-name">EventHub</span>
              <span class="brand-tagline">Campus Curations</span>
            </span>
          </a>

          <div class="nav-search">
            <svg class="nav-search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>
            </svg>
            <input
              id="nav-search-input"
              type="search"
              placeholder="Cari seminar, workshop, atau lokasi kampus..."
              autocomplete="off"
              value="${escapeHtml(currentSearch)}"
            />
            <button
              id="nav-search-clear"
              type="button"
              class="nav-search-clear"
              aria-label="Bersihkan pencarian"
              style="display: ${currentSearch ? 'grid' : 'none'};"
            >&times;</button>
          </div>

          <nav class="nav-actions" id="nav-actions"></nav>
        </div>
      </header>
    `;

    const input = this.querySelector('#nav-search-input');
    const clearBtn = this.querySelector('#nav-search-clear');

    input?.addEventListener('input', () => {
      const val = input.value.trim();
      currentSearch = val;
      if (clearBtn) clearBtn.style.display = input.value ? 'grid' : 'none';

      clearTimeout(this.debounceTimer);
      this.debounceTimer = setTimeout(() => {
        const hash = window.location.hash || '#/';
        if (hash !== '#/' && hash !== '#') {
          window.location.hash = '#/';
        } else {
          window.dispatchEvent(new CustomEvent('eh:search-change', { detail: val }));
        }
      }, 280);
    });

    clearBtn?.addEventListener('click', () => {
      if (!input) return;
      input.value = '';
      currentSearch = '';
      clearBtn.style.display = 'none';
      window.dispatchEvent(new CustomEvent('eh:search-change', { detail: '' }));
      input.focus();
    });
  }

  renderActions() {
    const actionsEl = this.querySelector('#nav-actions');
    if (!actionsEl) return;

    const { isAuthenticated, isAdmin, isParticipant, user } = authStore.getState();
    const hash = window.location.hash || '#/';
    const isCatalog = hash === '#/' || hash === '#' || hash.startsWith('#/events/');
    const isMyEvents = hash.startsWith('#/my-events');
    const isFavorites = hash.startsWith('#/favorites');
    const isAdminRoute = hash.startsWith('#/admin');

    const favCount = getFavoriteIds().length;

    let linksHtml = `
      <a href="#/" class="nav-link ${isCatalog ? 'active' : ''}">Jelajah</a>
      <a href="#/favorites" class="nav-link ${isFavorites ? 'active' : ''}">
        <span>Favorit</span>
        ${favCount > 0 ? `<span class="nav-count" aria-label="${favCount} event favorit">${favCount}</span>` : ''}
      </a>
    `;

    if (isParticipant) {
      linksHtml += `
        <a href="#/my-events" class="nav-link ${isMyEvents ? 'active' : ''}">Event Saya</a>
      `;
    }

    if (isAdmin) {
      linksHtml += `
        <a href="#/admin" class="nav-link ${isAdminRoute ? 'active' : ''}">Kelola Event</a>
      `;
    }

    let authHtml = '';
    if (!isAuthenticated) {
      authHtml = `
        <button type="button" class="btn btn-ghost btn-sm" data-login>Masuk</button>
        <button type="button" class="btn btn-primary btn-sm" data-register>Daftar</button>
      `;
    } else {
      authHtml = `
        <div class="user-pill" title="${escapeHtml(user.email)}">
          <span class="user-avatar">${escapeHtml(getInitials(user.name))}</span>
          <span class="user-meta">
            <span class="user-name">${escapeHtml(user.name)}</span>
            <span class="user-role">${escapeHtml(user.role)}</span>
          </span>
        </div>
        <button type="button" class="btn btn-ghost btn-sm btn-logout-icon" data-logout title="Keluar dari akun">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true">
            <path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/>
            <polyline points="16 17 21 12 16 7"/>
            <line x1="21" x2="9" y1="12" y2="12"/>
          </svg>
          <span>Keluar</span>
        </button>
      `;
    }

    actionsEl.innerHTML = `
      <div class="nav-links-group">${linksHtml}</div>
      <span class="nav-divider" aria-hidden="true"></span>
      <div class="nav-auth-group">${authHtml}</div>
    `;

    actionsEl.querySelector('[data-login]')?.addEventListener('click', () => openAuthModal('login'));
    actionsEl
      .querySelector('[data-register]')
      ?.addEventListener('click', () => openAuthModal('register'));
    actionsEl.querySelector('[data-logout]')?.addEventListener('click', () => {
      authService.logout();
      showToast('Kamu telah keluar dari sesi.', 'info');
      const current = window.location.hash || '#/';
      if (current.startsWith('#/admin') || current.startsWith('#/my-events')) {
        window.location.hash = '#/';
      }
    });
  }
}

if (!customElements.get('eh-navbar')) {
  customElements.define('eh-navbar', EhNavbar);
}
