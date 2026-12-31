/**
 * <eh-event-form-modal> — Modal Create & Update Event untuk Admin (POST / PUT /api/events).
 */

import { eventService } from '../services/eventService.js';
import { decodeHtmlEntities, escapeHtml } from '../utils/format.js';
import { showToast } from './eh-toast.js';

export function openEventFormModal({ event = null, onSaved = null } = {}) {
  window.dispatchEvent(
    new CustomEvent('eh:open-event-form', {
      detail: { event, onSaved },
    })
  );
}

function getDefaultTomorrowDate() {
  const d = new Date();
  d.setDate(d.getDate() + 7);
  const yyyy = d.getFullYear();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${yyyy}-${mm}-${dd}`;
}

class EhEventFormModal extends HTMLElement {
  constructor() {
    super();
    this.isOpen = false;
    this.editingEvent = null;
    this.onSaved = null;
    this.loading = false;
    this.generalError = '';
    this.fieldErrors = {};
    this.values = {};
  }

  connectedCallback() {
    this.onOpen = (e) => {
      const ev = e.detail?.event || null;
      this.editingEvent = ev;
      this.onSaved = e.detail?.onSaved || null;
      this.loading = false;
      this.generalError = '';
      this.fieldErrors = {};
      this.values = ev
        ? {
            title: decodeHtmlEntities(ev.title),
            category: ev.category || 'Webinar',
            event_date: ev.event_date || getDefaultTomorrowDate(),
            max_seats: String(ev.max_seats ?? 100),
            location: decodeHtmlEntities(ev.location),
            poster_url: ev.poster_url || '',
            description: decodeHtmlEntities(ev.description),
          }
        : {
            title: '',
            category: 'Workshop',
            event_date: getDefaultTomorrowDate(),
            max_seats: '100',
            location: '',
            poster_url: '',
            description: '',
          };
      this.isOpen = true;
      this.render();
    };

    this.onKey = (e) => {
      if (this.isOpen && e.key === 'Escape' && !this.loading) {
        this.close();
      }
    };

    window.addEventListener('eh:open-event-form', this.onOpen);
    window.addEventListener('keydown', this.onKey);
  }

  disconnectedCallback() {
    window.removeEventListener('eh:open-event-form', this.onOpen);
    window.removeEventListener('keydown', this.onKey);
  }

  close() {
    this.isOpen = false;
    this.loading = false;
    this.innerHTML = '';
  }

  render() {
    if (!this.isOpen) {
      this.innerHTML = '';
      return;
    }

    const isEdit = Boolean(this.editingEvent);
    const v = this.values;
    const fe = this.fieldErrors;

    this.innerHTML = `
      <div class="modal-backdrop" data-backdrop>
        <div class="modal-panel modal-lg" role="dialog" aria-modal="true">
          <div class="modal-header">
            <div>
              <h2 class="modal-title">${isEdit ? 'Edit Event Kampus' : 'Buat Event Kampus Baru'}</h2>
              <p class="modal-subtitle">
                ${
                  isEdit
                    ? 'Perbarui detail informasi, jadwal, atau kapasitas kursi acara.'
                    : 'Lengkapi detail acara agar segera tampil di katalog EventHub.'
                }
              </p>
            </div>
            <button type="button" class="modal-close" data-close aria-label="Tutup">&times;</button>
          </div>

          <form id="event-crud-form" novalidate>
            <div class="modal-body">
              ${
                this.generalError
                  ? `<div class="alert-box alert-error">${escapeHtml(this.generalError)}</div>`
                  : ''
              }

              <div class="form-grid">
                <div class="form-group">
                  <label class="form-label" for="ev-title">Judul Event *</label>
                  <input
                    id="ev-title"
                    name="title"
                    type="text"
                    class="form-control ${fe.title ? 'is-invalid' : ''}"
                    placeholder="Contoh: Workshop Modern Web Development 2026"
                    value="${escapeHtml(v.title)}"
                    required
                  />
                  ${fe.title ? `<span class="field-error">${escapeHtml(fe.title)}</span>` : ''}
                </div>

                <div class="form-row-2">
                  <div class="form-group">
                    <label class="form-label" for="ev-category">Kategori *</label>
                    <select
                      id="ev-category"
                      name="category"
                      class="form-control ${fe.category ? 'is-invalid' : ''}"
                    >
                      ${['Webinar', 'Workshop', 'Seminar']
                        .map(
                          (cat) =>
                            `<option value="${cat}" ${v.category === cat ? 'selected' : ''}>${cat}</option>`
                        )
                        .join('')}
                    </select>
                    ${fe.category ? `<span class="field-error">${escapeHtml(fe.category)}</span>` : ''}
                  </div>

                  <div class="form-group">
                    <label class="form-label" for="ev-date">Tanggal Pelaksanaan *</label>
                    <input
                      id="ev-date"
                      name="event_date"
                      type="date"
                      class="form-control ${fe.event_date ? 'is-invalid' : ''}"
                      value="${escapeHtml(v.event_date)}"
                      required
                    />
                    ${
                      fe.event_date
                        ? `<span class="field-error">${escapeHtml(fe.event_date)}</span>`
                        : ''
                    }
                  </div>
                </div>

                <div class="form-row-2">
                  <div class="form-group">
                    <label class="form-label" for="ev-location">Lokasi / Platform *</label>
                    <input
                      id="ev-location"
                      name="location"
                      type="text"
                      class="form-control ${fe.location ? 'is-invalid' : ''}"
                      placeholder="Contoh: Auditorium Kampus 4 / Zoom Meeting"
                      value="${escapeHtml(v.location)}"
                      required
                    />
                    ${fe.location ? `<span class="field-error">${escapeHtml(fe.location)}</span>` : ''}
                  </div>

                  <div class="form-group">
                    <label class="form-label" for="ev-seats">Kuota Kursi (max_seats) *</label>
                    <input
                      id="ev-seats"
                      name="max_seats"
                      type="number"
                      min="1"
                      class="form-control ${fe.max_seats ? 'is-invalid' : ''}"
                      value="${escapeHtml(v.max_seats)}"
                      required
                    />
                    ${
                      fe.max_seats
                        ? `<span class="field-error">${escapeHtml(fe.max_seats)}</span>`
                        : ''
                    }
                  </div>
                </div>

                <div class="form-group">
                  <label class="form-label" for="ev-poster">URL Gambar Poster (Opsional)</label>
                  <input
                    id="ev-poster"
                    name="poster_url"
                    type="url"
                    class="form-control ${fe.poster_url ? 'is-invalid' : ''}"
                    placeholder="https://images.unsplash.com/..."
                    value="${escapeHtml(v.poster_url)}"
                  />
                  <span class="form-hint">Kosongkan untuk memakai cover editorial otomatis sesuai kategori.</span>
                  ${
                    fe.poster_url
                      ? `<span class="field-error">${escapeHtml(fe.poster_url)}</span>`
                      : ''
                  }
                </div>

                <div class="form-group">
                  <label class="form-label" for="ev-desc">Deskripsi Lengkap *</label>
                  <textarea
                    id="ev-desc"
                    name="description"
                    rows="4"
                    class="form-control ${fe.description ? 'is-invalid' : ''}"
                    placeholder="Jelaskan materi, pembicara, dan manfaat mengikuti acara ini (min. 10 karakter)..."
                    required
                  >${escapeHtml(v.description)}</textarea>
                  ${
                    fe.description
                      ? `<span class="field-error">${escapeHtml(fe.description)}</span>`
                      : ''
                  }
                </div>
              </div>
            </div>

            <div class="modal-footer">
              <button type="button" class="btn btn-ghost" data-close ${this.loading ? 'disabled' : ''}>
                Batal
              </button>
              <button type="submit" class="btn btn-primary" ${this.loading ? 'disabled' : ''}>
                ${
                  this.loading
                    ? '<span class="spinner"></span> Menyimpan...'
                    : isEdit
                      ? 'Simpan Perubahan'
                      : 'Publikasikan Event'
                }
              </button>
            </div>
          </form>
        </div>
      </div>
    `;

    this.querySelectorAll('[data-close]').forEach((btn) =>
      btn.addEventListener('click', () => !this.loading && this.close())
    );
    this.querySelector('[data-backdrop]')?.addEventListener('click', (e) => {
      if (e.target.hasAttribute('data-backdrop') && !this.loading) this.close();
    });

    const form = this.querySelector('#event-crud-form');
    form?.addEventListener('submit', async (e) => {
      e.preventDefault();
      if (this.loading) return;

      const fd = new FormData(form);
      this.values = {
        title: String(fd.get('title') || '').trim(),
        category: String(fd.get('category') || 'Webinar'),
        event_date: String(fd.get('event_date') || '').trim(),
        max_seats: String(fd.get('max_seats') || '').trim(),
        location: String(fd.get('location') || '').trim(),
        poster_url: String(fd.get('poster_url') || '').trim(),
        description: String(fd.get('description') || '').trim(),
      };

      const payload = {
        title: this.values.title,
        category: this.values.category,
        event_date: this.values.event_date,
        max_seats: this.values.max_seats === '' ? '' : Number(this.values.max_seats),
        location: this.values.location,
        poster_url: this.values.poster_url || null,
        description: this.values.description,
      };

      this.loading = true;
      this.generalError = '';
      this.fieldErrors = {};
      this.render();

      try {
        const saved = isEdit
          ? await eventService.update(this.editingEvent.id, payload)
          : await eventService.create(payload);

        const cb = this.onSaved;
        this.close();
        showToast(
          isEdit ? 'Perubahan event berhasil disimpan.' : 'Event baru berhasil dipublikasikan!',
          'success'
        );
        if (typeof cb === 'function') cb(saved);
      } catch (err) {
        this.loading = false;
        this.fieldErrors = err?.errors || {};
        this.generalError = err?.message || 'Gagal menyimpan data event.';
        this.render();
      }
    });
  }
}

if (!customElements.get('eh-event-form-modal')) {
  customElements.define('eh-event-form-modal', EhEventFormModal);
}
