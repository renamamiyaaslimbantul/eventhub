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

class EhEventCard extends HTMLElement {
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
          <span class="card-arrow">Detail &rarr;</span>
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
    const goDetail = () => {
      window.location.hash = `#/events/${ev.id}`;
    };

    card?.addEventListener('click', goDetail);
    card?.addEventListener('keydown', (e) => {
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
