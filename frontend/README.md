# EventHub — Frontend UI (Milestone 3)

Aplikasi Single-Page Application (SPA) modular menggunakan **Vite**, **Web Components (Custom Elements)**, dan **Fetch API (`async/await`)** tanpa reload halaman.

## Desain & Fitur Utama
- **Tema Visual:** Layout terinspirasi **Loket.com** dengan palet **Midnight Navy** (`#091022` / `#142038`) & aksen **Sunset Orange** (`#F97316`).
- **Komponen UI Kustom (`src/components/`):**
  - `<eh-navbar>` — Sticky navbar dengan live debounced search & menu dinamis sesuai role (`Guest`, `Participant`, `Admin`).
  - `<eh-event-card>` — Kartu event poster `16:9`, badge kategori/status, progress bar kuota kursi, dan fallback ilustrasi otomatis.
  - `<eh-auth-modal>` — Modal Login & Register terintegrasi JWT + validasi error per field (`422`).
  - `<eh-event-form-modal>` — Modal Create & Edit Event untuk Admin.
  - `<eh-participants-modal>` — Modal daftar peserta per event + ubah status kehadiran (`registered` / `attended` / `canceled`).
  - `<eh-confirm-modal>` — Modal konfirmasi hapus event / batalkan pendaftaran.
  - `<eh-loader>` & `<eh-toast>` — Skeleton shimmer loading, error retry state, dan toast notifikasi.
- **Layer Asinkron (`src/services/`):**
  - `api.js` (`fetch` + `async/await` + Bearer JWT + penanganan `401`/`422`/network error), `authStore.js`, `authService.js`, `eventService.js`, `registrationService.js`.
- **Halaman SPA (`src/pages/`):**
  - `#/` — Beranda Katalog Event (Hero showcase, statistik, filter kategori & live search).
  - `#/events/:id` — Detail Event 2 kolom dengan *Sticky Registration Box*.
  - `#/my-events` — Halaman *Event Saya* milik Participant (filter status & batalkan pendaftaran).
  - `#/admin` — *Creator Dashboard* Admin (statistik, CRUD event, kelola peserta & kehadiran).

## Menjalankan Secara Lokal

1. Pastikan server Backend API berjalan di `http://localhost:8080`:
   ```bash
   cd ../backend
   composer serve
   ```
2. Jalankan server pengembangan Vite di terminal kedua:
   ```bash
   cd frontend
   npm install
   cp .env.example .env
   npm run dev
   ```
3. Buka `http://localhost:5173` di browser.
