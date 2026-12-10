# EventHub 

**Event & Seminar Registration Hub**
Proyek mata kuliah **Pemrograman Web Dinamis 2026**

## Tentang Proyek

EventHub membantu mahasiswa dan panitia kampus mengelola pendaftaran event akademik
(webinar, workshop, seminar) dalam satu tempat:

- Mahasiswa (participant) bisa melihat daftar event, mencari & memfilter event,
  mendaftar, dan membatalkan pendaftarannya sendiri.
- Admin mengelola event (buat, ubah, hapus), melihat daftar peserta, dan memperbarui
  status kehadiran (`registered` → `attended` / `canceled`).
- Kuota kursi (`max_seats`) dijaga agar tidak ada yang mendaftar melebihi kapasitas,
  dan satu user tidak bisa mendaftar event yang sama dua kali.

## Anggota Kelompok

| Peran | Nama | NIM |
|---|---|---|
| Ketua / Backend Developer | Bagas Putra Ratmanta | 2400018225 |
| Anggota | Muhammad Abyan | 2400018198 |
| Anggota | Delwyn Putra Darrenakhira | 2400018233 |
| Anggota | Apriliansyah Mahardika | 2400018238 |

## Teknologi

- **Backend**: PHP 8.2+ (native MVC, Composer + PSR-4), PDO + prepared statements,
  MySQL/MariaDB, JWT (`firebase/php-jwt` v7)
- **Frontend**: Vite, Vanilla ES Modules + Web Components (Custom Elements), Fetch API `async/await`
- **Database**: MySQL 8.x / MariaDB 10.6+ (kompatibel PostgreSQL)

## Struktur Proyek

```
eventhub/
├── backend/                  # API server (Milestone 2 — SELESAI)
│   ├── public/               # Front controller & entry point
│   ├── src/
│   │   ├── Controllers/      # Auth, Event, Registration
│   │   ├── Models/           # PDO queries: User, Event, Registration
│   │   ├── Middlewares/      # JWT, Role, CORS
│   │   ├── Services/         # JWT service
│   │   ├── Helpers/          # Sanitizer, Validator, Response
│   │   ├── Core/             # Router
│   │   └── config/           # app, database, jwt, cors
│   ├── database/
│   │   ├── migrations/       # Skema 3 tabel + FK + index
│   │   └── seeders/          # Data awal (password bcrypt)
│   ├── postman/              # Collection 36 request (positif + negatif 4xx/5xx)
│   ├── tests/                # smoke_test.php, jwt_check.php
│   └── README.md             # Dokumentasi lengkap backend
├── docs/
│   └── DESIGN_AND_ERD.md     # Dokumen rancangan sistem & ERD (Milestone 1)
├── frontend/                 # SPA Frontend UI & Async API (Milestone 3 — SELESAI)
│   ├── src/
│   │   ├── components/       # Custom Web Components (Navbar, Card, Modals, Toast, Loader)
│   │   ├── pages/            # Catalog, Event Detail, My Events, Admin Dashboard
│   │   ├── services/         # Fetch async/await client, AuthStore, CRUD services
│   │   └── utils/            # Sanitasi HTML, format tanggal ID, kalkulasi kuota
│   └── README.md             # Dokumentasi frontend
└── README.md
```

## Pencapaian per Milestone

### Milestone 1 — Perencanaan & Setup Lingkungan ✅
- Identitas kelompok, pembagian peran, dan struktur folder Git standar industri.
- Dokumen rancangan sistem & ERD 3 tabel berelasi (`users`, `events`, `registrations`)
  di [docs/DESIGN_AND_ERD.md](docs/DESIGN_AND_ERD.md).
- Inisialisasi build tool modern **Vite** di folder `frontend/`.

### Milestone 2 — Backend API & Keamanan Sisi Server ✅
- **13 endpoint RESTful** penuh (auth, events CRUD, registrations + `GET /api/registrations/me`) —
  status code 200/201/400/401/403/404/422/500 konsisten.
- **Autentikasi JWT** (`firebase/php-jwt`): register (role publik terkunci ke `participant`),
  login, `GET /me`, middleware verifikasi token + pemisahan hak akses admin/participant.
- **Keamanan**:
  - 100% PDO prepared statements + parameter binding (anti SQL injection).
  - Sanitasi input `trim`/`strip_tags`/`htmlspecialchars` (anti XSS).
  - Password bcrypt; hash password tidak pernah dikembalikan ke client.
  - Kuota & anti-duplikasi dijaga 3 lapis: cek aplikasi + `UNIQUE(user_id, event_id)`
    + catch `PDOException` untuk race condition, termasuk re-registrasi pasca-cancel.
  - CORS terkonfigurasi, header keamanan & forwarding `Authorization` via `.htaccess`.
- **Standar response JSON** konsisten: `{success, message, data, errors}`.
- **Postman collection** 36 request (positif 2xx & negatif 4xx/5xx) siap impor.
- **Database**: skema 3 tabel berelasi + FK + index, seeder idempotent.

### Milestone 3 — Frontend UI & Asynchronous ✅
- **Komponen UI Kustom** berbasis native **Web Components** (`<eh-navbar>`, `<eh-event-card>`,
  `<eh-auth-modal>`, `<eh-event-form-modal>`, `<eh-participants-modal>`, `<eh-confirm-modal>`,
  `<eh-loader>`, `<eh-toast>`).
- **SPA tanpa reload halaman** terintegrasi penuh dengan Backend via `fetch` (`async/await`) + JWT:
  - Katalog event dengan live search & filter kategori (`Webinar`, `Workshop`, `Seminar`).
  - Halaman detail event 2 kolom dengan indikator kuota real-time & pendaftaran instan.
  - Halaman *Event Saya* untuk participant (filter status & batalkan pendaftaran).
  - *Creator Dashboard* untuk admin (statistik, Create/Update/Delete event, daftar peserta & ubah status kehadiran).
- **Penanganan Loading & Error elegan**: skeleton shimmer, button spinner, retry saat koneksi terputus,
  serta pesan validasi per field (`422`).

## Quick Start (Frontend — Vite)

Prasyarat: Node.js 20+ & npm.

```bash
cd frontend
npm install
cp .env.example .env        # atur VITE_API_BASE_URL
npm run dev                 # http://localhost:5173
```

## Quick Start (Backend)

Prasyarat: PHP 8.2+, Composer, MySQL/MariaDB.

```bash
cd backend
composer install
cp .env.example .env        # atur DB & generate JWT_SECRET

mysql -u root -p < database/migrations/001_init.sql
php database/seeders/seed.php

composer serve              # http://localhost:8080
```

**Akun seed:**

| Role | Email | Password |
|---|---|---|
| admin | admin@eventhub.ac.id | admin123 |
| participant | abyan@student.ac.id | participant123 |

Import `backend/postman/EventHub_Milestone2_Postman.json` ke Postman/Insomnia untuk
menjalankan seluruh skenario pengujian (login → ambil token → CRUD event → daftar
event → list peserta → update status → batalkan pendaftaran, plus semua kasus error).

Panduan lengkap: [docs/DESIGN_AND_ERD.md](docs/DESIGN_AND_ERD.md) dan [backend/README.md](backend/README.md).
