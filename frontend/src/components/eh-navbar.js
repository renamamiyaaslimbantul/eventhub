/**
 * <eh-navbar> — Sticky Navbar ala Loket.com dengan live search & navigasi berbasis role.
 */

import { authStore } from '../services/authStore.js';
import { authService } from '../services/authService.js';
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
    window.addEventListener('eh:sync-search-input', this.onSyncInput);
  }

  disconnectedCallback() {
    if (this.unsubAuth) this.unsubAuth();
    window.removeEventListener('hashchange', this.onHash);
    window.removeEventListener('eh:sync-search-input', this.onSyncInput);
  }

  buildShell() {
    this.innerHTML = `
      <header class="navbar-wrap">
        <div class="container navbar-inner">
          <a href="#/" class="brand-link" aria-label="Beranda EventHub">
            <span class="brand-logo">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2">
                <path d="M2 9a3 3 0 0 1 0 6v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a3 3 0 0 1 0-6V7a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/>
                <path d="M13 5v2"/><path d="M13 17v2"/><path d="M13 11v2"/>
              </svg>
            </span>
            <span>Event<span class="brand-accent">Hub</span></span>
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

    let html = `
      <a href="#/" class="nav-link ${isCatalog ? 'active' : ''}">Jelajah</a>
      <a href="#/favorites" class="nav-link ${isFavorites ? 'active' : ''}">Favorit</a>
    `;

    if (isParticipant) {
      html += `
        <a href="#/my-events" class="nav-link ${isMyEvents ? 'active' : ''}">Event Saya</a>
      `;
    }

    if (isAdmin) {
      html += `
        <a href="#/admin" class="nav-link ${isAdminRoute ? 'active' : ''}">Kelola Event</a>
      `;
    }

    if (!isAuthenticated) {
      html += `
        <button type="button" class="btn btn-ghost btn-sm" data-login>Masuk</button>
        <button type="button" class="btn btn-primary btn-sm" data-register>Daftar</button>
      `;
    } else {
      html += `
        <div class="user-pill" title="${escapeHtml(user.email)}">
          <span class="user-avatar">${escapeHtml(getInitials(user.name))}</span>
          <span class="user-meta">
            <span class="user-name">${escapeHtml(user.name)}</span>
            <span class="user-role">${escapeHtml(user.role)}</span>
          </span>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" data-logout>Keluar</button>
      `;
    }

    actionsEl.innerHTML = html;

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
