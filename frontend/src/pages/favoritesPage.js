/**
 * Halaman Event Favorit (#/favorites) — daftar event yang disimpan di browser.
 */

import { eventService } from '../services/eventService.js';
import { getFavoriteIds } from '../services/favoritesStore.js';
import { createEmptyState, createErrorState } from '../components/eh-loader.js';

export function mountFavoritesPage(container) {
  let events = [];

  container.innerHTML = `
    <div class="container">
      <div class="page-top">
        <div>
          <div class="page-eyebrow">Koleksi Tersimpan</div>
          <h1 class="page-title">Event Favorit</h1>
          <p class="page-subtitle">Daftar acara pilihan yang kamu simpan untuk ditinjau kembali kapan saja.</p>
        </div>
        <a href="#/" class="btn btn-secondary">Jelajahi Event</a>
      </div>
      <div id="favorites-body">
        <eh-loader variant="grid" count="3"></eh-loader>
      </div>
    </div>
  `;

  const bodyEl = container.querySelector('#favorites-body');

  function renderFavorites() {
    if (!bodyEl) return;

    const favoriteIds = new Set(getFavoriteIds());
    const favorites = events.filter((event) => favoriteIds.has(String(event.id)));

    if (favorites.length === 0) {
      bodyEl.innerHTML = '';
      bodyEl.appendChild(
        createEmptyState({
          title: 'Belum Ada Event Favorit',
          message: 'Tekan ikon hati pada kartu event untuk menyimpannya di sini.',
          actionLabel: 'Jelajahi Event',
          onAction: () => {
            window.location.hash = '#/';
          },
        })
      );
      return;
    }

    const summary = document.createElement('div');
    summary.className = 'page-sub-bar';
    summary.innerHTML = `<span>Menampilkan <strong>${favorites.length}</strong> event tersimpan</span>`;

    const grid = document.createElement('div');
    grid.className = 'events-grid';
    favorites.forEach((event) => {
      const card = document.createElement('eh-event-card');
      card.data = { event };
      grid.appendChild(card);
    });

    bodyEl.innerHTML = '';
    bodyEl.appendChild(summary);
    bodyEl.appendChild(grid);
  }

  async function loadEvents() {
    if (!bodyEl) return;
    bodyEl.innerHTML = `<eh-loader variant="grid" count="3"></eh-loader>`;

    try {
      events = await eventService.getAll();
      renderFavorites();
    } catch (err) {
      bodyEl.innerHTML = '';
      bodyEl.appendChild(
        createErrorState({
          title: 'Gagal Memuat Event Favorit',
          message: err?.message || 'Terjadi kesalahan saat mengambil daftar event.',
          onRetry: loadEvents,
        })
      );
    }
  }

  const onFavoritesChange = () => renderFavorites();
  window.addEventListener('eh:favorites-change', onFavoritesChange);
  window.addEventListener('storage', onFavoritesChange);
  loadEvents();

  return () => {
    window.removeEventListener('eh:favorites-change', onFavoritesChange);
    window.removeEventListener('storage', onFavoritesChange);
  };
}
