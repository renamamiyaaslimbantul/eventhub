/**
 * <eh-event-card> — Komponen kartu event ala Loket.com dengan poster 16:9 & indikator kuota.
 */

import {
  escapeHtml,
  formatDateID,
  getCategoryVisual,
  getInitials,
  getQuotaMeta,
  isPastDate,
} from '../utils/format.js';
import { isFavorite, toggleFavorite } from '../services/favoritesStore.js';
import { showToast } from './eh-toast.js';
import { shareEvent } from '../utils/share.js';

class EhEventCard extends HTMLElement {
  connectedCallback() {
    window.addEventListener('eh:favorites-change', this.updateFavoriteButton);
    window.addEventListener('storage', this.updateFavoriteButton);
    this.updateFavoriteButton();
  }

  disconnectedCallback() {
    window.removeEventListener('eh:favorites-change', this.updateFavoriteButton);
    window.removeEventListener('storage', this.updateFavoriteButton);
  }

  updateFavoriteButton = () => {
    if (!this._event) return;
    const button = this.querySelector('[data-favorite]');
    if (!button) return;

    const active = isFavorite(this._event.id);
    button.classList.toggle('active', active);
    button.setAttribute('aria-pressed', String(active));
    button.setAttribute(
      'aria-label',
      active ? 'Hapus dari event favorit' : 'Tambahkan ke event favorit'
    );
    button.title = active ? 'Hapus dari favorit' : 'Tambahkan ke favorit';
  };

  set data({ event, registrationStatus = null }) {
    this._event = event;
    this._regStatus = registrationStatus;
    this.render();
  }

  render() {
    const ev = this._event;
    if (!ev) return;

    const visual = getCategoryVisual(ev.category);
    const quota = getQuotaMeta(ev.registered_count, ev.max_seats);
    const past = isPastDate(ev.event_date);

    let statusBadge = '';
    if (this._regStatus === 'registered') {
      statusBadge = `<span class="badge badge-registered">✓ Terdaftar</span>`;
    } else if (this._regStatus === 'attended') {
      statusBadge = `<span class="badge badge-success">✓ Hadir</span>`;
    } else if (past) {
      statusBadge = `<span class="badge badge-neutral">Selesai</span>`;
    } else if (quota.isFull) {
      statusBadge = `<span class="badge badge-danger">Penuh</span>`;
    } else if (quota.isAlmostFull) {
      statusBadge = `<span class="badge badge-warning">Segera Habis</span>`;
    }

    const fallbackHtml = `
      <div class="card-poster-fallback" style="background: ${visual.gradient};">
        ${visual.patternSvg || ''}
        <div class="fallback-icon">${visual.iconSvg}</div>
        <span class="fallback-sub">${escapeHtml(visual.subtitle)}</span>
      </div>
    `;

    this.innerHTML = `
      <article class="event-card" tabindex="0" role="link" aria-label="${escapeHtml(ev.title)}">
        <div class="card-poster">
          ${
            ev.poster_url
              ? `<img src="${escapeHtml(ev.poster_url)}" alt="${escapeHtml(ev.title)}" loading="lazy" />`
              : fallbackHtml
          }
          <div class="card-badges">
            <span class="badge ${visual.tagClass}">${escapeHtml(ev.category)}</span>
            ${statusBadge}
          </div>
          <div class="card-poster-actions">
            <button
              type="button"
              class="share-button"
              data-share
              aria-label="Bagikan event ${escapeHtml(ev.title)}"
              title="Bagikan event"
            >
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="18" cy="5" r="3"/>
                <circle cx="6" cy="12" r="3"/>
                <circle cx="18" cy="19" r="3"/>
                <line x1="8.59" x2="15.42" y1="13.51" y2="17.49"/>
                <line x1="15.41" x2="8.59" y1="6.51" y2="10.49"/>
              </svg>
            </button>
            <button type="button" class="favorite-button" data-favorite aria-pressed="false">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8l1.1 1.1L12 21l7.8-7.5 1.1-1.1a5.5 5.5 0 0 0-.1-7.8Z"/>
              </svg>
            </button>
          </div>
        </div>

        <div class="card-body">
          <h3 class="card-title">${escapeHtml(ev.title)}</h3>

          <div class="card-meta-list">
            <div class="card-meta-item">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect width="18" height="18" x="3" y="4" rx="2"/>
                <line x1="16" x2="16" y1="2" y2="6"/>
                <line x1="8" x2="8" y1="2" y2="6"/>
                <line x1="3" x2="21" y1="10" y2="10"/>
              </svg>
              <span>${escapeHtml(formatDateID(ev.event_date))}</span>
            </div>
            <div class="card-meta-item">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/>
                <circle cx="12" cy="10" r="3"/>
              </svg>
              <span>${escapeHtml(ev.location)}</span>
            </div>
          </div>

          <div class="quota-box">
            <div class="quota-labels">
              <span class="quota-status ${quota.isFull ? 'full' : ''}">${escapeHtml(quota.statusLabel)}</span>
              <span class="quota-count">${quota.registered}/${quota.max} terisi</span>
            </div>
            <div class="quota-track">
              <div class="quota-fill ${quota.isFull ? 'full' : ''}" style="width: ${quota.percent}%;"></div>
            </div>
          </div>
        </div>

        <div class="card-footer">
          <div class="organizer-chip">
            <span class="organizer-avatar">${escapeHtml(getInitials(ev.organizer_name || 'Panitia'))}</span>
            <span class="organizer-name">${escapeHtml(ev.organizer_name || 'Panitia Kampus')}</span>
          </div>
          <span class="card-arrow">
            Lihat Detail
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true">
              <path d="M5 12h14"/><path d="m12 5 7 7-7 7"/>
            </svg>
          </span>
        </div>
      </article>
    `;

    const img = this.querySelector('.card-poster img');
    if (img) {
      img.addEventListener('error', () => {
        img.insertAdjacentHTML('afterend', fallbackHtml);
        img.remove();
      });
    }

    const card = this.querySelector('.event-card');
    const shareButton = this.querySelector('[data-share]');
    shareButton?.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      shareEvent(ev);
    });

    const favoriteButton = this.querySelector('[data-favorite]');
    favoriteButton?.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
      try {
        const active = toggleFavorite(ev.id);
        showToast(
          active ? 'Event ditambahkan ke favorit.' : 'Event dihapus dari favorit.',
          'success'
        );
      } catch (err) {
        showToast(err?.message || 'Gagal memperbarui event favorit.', 'error');
      }
    });

    const goDetail = () => {
      window.location.hash = `#/events/${ev.id}`;
    };

    card?.addEventListener('click', goDetail);
    card?.addEventListener('keydown', (e) => {
      if (e.target.closest('button')) return;
      if (e.key === 'Enter' || e.key === ' ') {
        e.preventDefault();
        goDetail();
      }
    });
  }
}

if (!customElements.get('eh-event-card')) {
  customElements.define('eh-event-card', EhEventCard);
}
