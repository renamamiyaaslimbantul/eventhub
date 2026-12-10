/**
 * EventHub Frontend Entry Point (Milestone 3)
 * SPA tanpa reload halaman dengan Web Components modular & Fetch API async/await.
 */

import './style.css';

// Register semua Custom UI Web Components
import './components/eh-toast.js';
import './components/eh-loader.js';
import './components/eh-event-card.js';
import './components/eh-auth-modal.js';
import './components/eh-confirm-modal.js';
import './components/eh-event-form-modal.js';
import './components/eh-participants-modal.js';
import './components/eh-navbar.js';

import { authService } from './services/authService.js';
import { authStore } from './services/authStore.js';
import { createEmptyState } from './components/eh-loader.js';
import { mountCatalogPage } from './pages/catalogPage.js';
import { mountEventDetailPage } from './pages/eventDetailPage.js';
import { mountMyEventsPage } from './pages/myEventsPage.js';
import { mountFavoritesPage } from './pages/favoritesPage.js';
import { mountAdminPage } from './pages/adminPage.js';

const appContainer = document.querySelector('#app');
let activeCleanup = null;

function resolveRoute() {
  if (!appContainer) return;

  if (typeof activeCleanup === 'function') {
    activeCleanup();
    activeCleanup = null;
  }

  const rawHash = window.location.hash || '#/';
  const path = rawHash.replace(/^#/, '') || '/';
  window.scrollTo({ top: 0, behavior: 'instant' in window ? 'instant' : 'auto' });

  if (path === '/' || path === '') {
    activeCleanup = mountCatalogPage(appContainer);
    return;
  }

  const eventMatch = path.match(/^\/events\/(\d+)$/);
  if (eventMatch) {
    activeCleanup = mountEventDetailPage(appContainer, Number(eventMatch[1]));
    return;
  }

  if (path === '/my-events') {
    activeCleanup = mountMyEventsPage(appContainer);
    return;
  }

  if (path === '/favorites') {
    activeCleanup = mountFavoritesPage(appContainer);
    return;
  }

  if (path === '/admin') {
    activeCleanup = mountAdminPage(appContainer);
    return;
  }

  appContainer.innerHTML = `<div class="container" id="not-found-box"></div>`;
  appContainer.querySelector('#not-found-box')?.appendChild(
    createEmptyState({
      title: 'Halaman Tidak Ditemukan (404)',
      message: 'Tautan yang kamu buka tidak tersedia di aplikasi EventHub.',
      actionLabel: 'Kembali ke Beranda',
      onAction: () => {
        window.location.hash = '#/';
      },
    })
  );
}

window.addEventListener('hashchange', resolveRoute);

// Sinkronisasi sesi JWT di background apabila user sudah punya token tersimpan
if (authStore.getState().token) {
  authService.fetchProfile().catch(() => {
    // Jika 401, apiRequest otomatis membersihkan sesi; jika offline, tetap tampilkan UI
  });
}

resolveRoute();
