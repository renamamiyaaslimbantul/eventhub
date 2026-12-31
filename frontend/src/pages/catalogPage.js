/**
 * Halaman Beranda / Jelajah Event (#/) — Hero showcase, filter kategori, search real-time, & grid kartu.
 */

import { authStore } from '../services/authStore.js';
import { eventService } from '../services/eventService.js';
import { registrationService } from '../services/registrationService.js';
import { getNavbarSearch, setNavbarSearch } from '../components/eh-navbar.js';
import { openAuthModal } from '../components/eh-auth-modal.js';
import { createEmptyState, createErrorState } from '../components/eh-loader.js';
import { escapeHtml } from '../utils/format.js';

const CATEGORIES = [
  { label: 'Semua Event', value: '' },
  { label: 'Webinar', value: 'Webinar' },
  { label: 'Workshop', value: 'Workshop' },
  { label: 'Seminar', value: 'Seminar' },
];

export function mountCatalogPage(container) {
  let activeCategory = '';
  let abortController = null;

  container.innerHTML = `
    <section class="hero-section">
      <div class="container">
        <div class="hero-banner">
          <div class="hero-content">
            <div class="hero-eyebrow">Kurasi Acara Akademik &amp; Profesional</div>
            <h1 class="hero-title">
              Temukan &amp; Daftar <em>Seminar, Workshop, dan Webinar</em> Pilihan Kampus
            </h1>
            <p class="hero-desc">
              Ruang kurasi kegiatan pengembangan diri bagi mahasiswa dan akademisi.
              Pantau ketersediaan kursi secara langsung dan amankan tempatmu tanpa antre.
            </p>
            <div class="hero-cta-row" id="hero-cta-row"></div>
          </div>

          <aside class="hero-dossier" aria-label="Ringkasan statistik acara">
            <div class="hero-dossier-head">
              <span class="hero-dossier-kicker">Indeks Acara Aktif</span>
              <span class="hero-dossier-edition">Edisi 2026</span>
            </div>

            <div class="hero-stats" id="hero-stats">
              <div class="hero-stat-card">
                <div class="hero-stat-value" data-stat="events">-</div>
                <div class="hero-stat-label">Event Tersedia</div>
              </div>
              <div class="hero-stat-card">
                <div class="hero-stat-value accent" data-stat="seats">-</div>
                <div class="hero-stat-label">Kursi Tersisa</div>
              </div>
              <div class="hero-stat-card">
                <div class="hero-stat-value" data-stat="registered">-</div>
                <div class="hero-stat-label">Peserta Aktif</div>
              </div>
              <div class="hero-stat-card">
                <div class="hero-stat-value" data-stat="categories">3</div>
                <div class="hero-stat-label">Kategori Acara</div>
              </div>
            </div>

            <div class="hero-dossier-foot">
              <span class="hero-dossier-dot">Pendaftaran instan</span>
              <span>Kuota real-time</span>
            </div>
          </aside>
        </div>
      </div>
    </section>

    <section class="container catalog-section" id="catalog-anchor">
      <div class="section-head">
        <div>
          <div class="section-eyebrow">Agenda Mendatang</div>
          <h2 class="section-title">Katalog Event Terkurasi</h2>
        </div>
      </div>

      <div class="filter-bar">
        <div class="category-pills" id="category-pills"></div>
        <div class="filter-summary" id="filter-summary"></div>
      </div>
      <div id="catalog-results"></div>
    </section>
  `;

  const ctaRow = container.querySelector('#hero-cta-row');
  const pillsWrap = container.querySelector('#category-pills');
  const summaryEl = container.querySelector('#filter-summary');
  const resultsEl = container.querySelector('#catalog-results');

  function renderHeroCta() {
    if (!ctaRow) return;
    const { isAuthenticated, isAdmin, isParticipant } = authStore.getState();

    if (isAdmin) {
      ctaRow.innerHTML = `
        <a href="#/admin" class="btn btn-primary btn-lg">Kelola Event &amp; Peserta</a>
        <button type="button" class="btn btn-secondary btn-lg" data-scroll-events>Lihat Katalog</button>
      `;
    } else if (isParticipant) {
      ctaRow.innerHTML = `
        <a href="#/my-events" class="btn btn-primary btn-lg">Lihat Event Saya</a>
        <button type="button" class="btn btn-secondary btn-lg" data-scroll-events>Cari Acara Baru</button>
      `;
    } else {
      ctaRow.innerHTML = `
        <button type="button" class="btn btn-primary btn-lg" data-hero-register>Daftar Akun Mahasiswa</button>
        <button type="button" class="btn btn-secondary btn-lg" data-scroll-events>Lihat Semua Event</button>
      `;
    }

    ctaRow
      .querySelector('[data-hero-register]')
      ?.addEventListener('click', () => openAuthModal('register'));
    ctaRow.querySelector('[data-scroll-events]')?.addEventListener('click', () => {
      container.querySelector('#catalog-anchor')?.scrollIntoView({ behavior: 'smooth' });
    });
  }

  function renderPills() {
    if (!pillsWrap) return;
    pillsWrap.innerHTML = CATEGORIES.map(
      (cat) => `
        <button
          type="button"
          class="pill-btn ${activeCategory === cat.value ? 'active' : ''}"
          data-cat="${escapeHtml(cat.value)}"
        >
          ${escapeHtml(cat.label)}
        </button>
      `
    ).join('');

    pillsWrap.querySelectorAll('[data-cat]').forEach((btn) => {
      btn.addEventListener('click', () => {
        const next = btn.getAttribute('data-cat') || '';
        if (next === activeCategory) return;
        activeCategory = next;
        renderPills();
        loadEvents();
      });
    });
  }

  function updateStats(events) {
    const totalEvents = events.length;
    let totalSeatsLeft = 0;
    let totalRegistered = 0;

    events.forEach((ev) => {
      const reg = Math.max(0, Number(ev.registered_count) || 0);
      const max = Math.max(1, Number(ev.max_seats) || 1);
      totalRegistered += reg;
      totalSeatsLeft += Math.max(0, max - reg);
    });

    const setVal = (key, val) => {
      const el = container.querySelector(`[data-stat="${key}"]`);
      if (el) el.textContent = String(val);
    };

    setVal('events', totalEvents);
    setVal('seats', totalSeatsLeft);
    setVal('registered', totalRegistered);
  }

  async function loadEvents() {
    if (!resultsEl) return;
    if (abortController) abortController.abort();
    abortController = new AbortController();

    const search = getNavbarSearch();
    resultsEl.innerHTML = `<eh-loader variant="grid" count="6"></eh-loader>`;
    if (summaryEl) summaryEl.textContent = 'Memuat daftar event...';

    try {
      const { isParticipant } = authStore.getState();
      const [eventsRes, myRegsRes] = await Promise.allSettled([
        eventService.getAll({
          category: activeCategory,
          search,
          signal: abortController.signal,
        }),
        isParticipant ? registrationService.getMyRegistrations() : Promise.resolve([]),
      ]);

      if (eventsRes.status === 'rejected') {
        if (eventsRes.reason?.name === 'AbortError') return;
        throw eventsRes.reason;
      }

      const events = eventsRes.value;
      const myRegs = myRegsRes.status === 'fulfilled' ? myRegsRes.value : [];
      const regMap = new Map();
      myRegs.forEach((r) => {
        if (r.status !== 'canceled') {
          regMap.set(Number(r.event_id), r.status);
        }
      });

      if (!activeCategory && !search) {
        updateStats(events);
      }

      if (summaryEl) {
        const filterInfo = [];
        if (activeCategory) filterInfo.push(`Kategori: ${activeCategory}`);
        if (search) filterInfo.push(`Kata kunci: "${search}"`);

        summaryEl.innerHTML = `
          <span>Menampilkan <strong>${events.length}</strong> event${
            filterInfo.length ? ` (${escapeHtml(filterInfo.join(' • '))})` : ''
          }</span>
          ${
            activeCategory || search
              ? `<button type="button" class="btn btn-ghost btn-sm" id="reset-catalog-filter">Reset</button>`
              : ''
          }
        `;

        summaryEl.querySelector('#reset-catalog-filter')?.addEventListener('click', () => {
          activeCategory = '';
          setNavbarSearch('', { silent: true });
          renderPills();
          loadEvents();
        });
      }

      if (events.length === 0) {
        resultsEl.innerHTML = '';
        resultsEl.appendChild(
          createEmptyState({
            title: 'Tidak Ada Event yang Cocok',
            message:
              activeCategory || search
                ? 'Coba ubah filter kategori atau gunakan kata kunci pencarian lain.'
                : 'Saat ini belum ada event kampus yang dipublikasikan.',
            actionLabel: activeCategory || search ? 'Tampilkan Semua Event' : '',
            onAction:
              activeCategory || search
                ? () => {
                    activeCategory = '';
                    setNavbarSearch('', { silent: true });
                    renderPills();
                    loadEvents();
                  }
                : null,
          })
        );
        return;
      }

      const grid = document.createElement('div');
      grid.className = 'events-grid';
      events.forEach((ev) => {
        const card = document.createElement('eh-event-card');
        card.data = {
          event: ev,
          registrationStatus: regMap.get(Number(ev.id)) || null,
        };
        grid.appendChild(card);
      });

      resultsEl.innerHTML = '';
      resultsEl.appendChild(grid);
    } catch (err) {
      if (err?.name === 'AbortError') return;
      if (summaryEl) summaryEl.textContent = '';
      resultsEl.innerHTML = '';
      resultsEl.appendChild(
        createErrorState({
          title: 'Tidak Dapat Memuat Daftar Event',
          message: err?.message || 'Terjadi kesalahan saat menghubungi server.',
          onRetry: loadEvents,
        })
      );
    }
  }

  const onSearchChange = () => loadEvents();
  const unsubAuth = authStore.subscribe(() => {
    renderHeroCta();
    loadEvents();
  });

  window.addEventListener('eh:search-change', onSearchChange);

  renderHeroCta();
  renderPills();
  loadEvents();

  return () => {
    if (abortController) abortController.abort();
    window.removeEventListener('eh:search-change', onSearchChange);
    unsubAuth();
  };
}
