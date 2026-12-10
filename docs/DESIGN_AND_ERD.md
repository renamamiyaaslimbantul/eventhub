# Dokumen Rancangan Sistem & ERD — EventHub

Dokumen ini merupakan deliverable **Milestone 01 (Perencanaan & Setup Lingkungan)** untuk proyek **EventHub: Sistem Pendaftaran Event & Seminar Kampus** — Mata Kuliah Pemrograman Web Dinamis 2026.

---

## 1. Deskripsi Sistem

**EventHub** adalah aplikasi web terintegrasi untuk mengelola penyelenggaraan dan pendaftaran event akademik kampus (Webinar, Workshop, Seminar) secara daring.

### Tujuan & Ruang Lingkup
- Memudahkan mahasiswa (**participant**) menemukan event kampus berdasarkan kategori atau kata kunci, melihat sisa kursi, mendaftar, memantau daftar registrasinya, dan membatalkan pendaftaran.
- Memudahkan panitia/pengelola (**admin**) membuat, mengubah, menghapus event, melihat daftar peserta per event, serta memperbarui status kehadiran peserta (`registered` → `attended` / `canceled`).
- Menjamin integritas kuota kursi (`max_seats`) dan mencegah pendaftaran ganda melalui validasi berlapis di aplikasi dan database.

---

## 2. Aktor & Hak Akses (Role-Based Access Control)

| Aktor | Hak Akses |
|---|---|
| **Guest (Publik)** | Melihat daftar event (`GET /api/events`), mencari/filter event, melihat detail event (`GET /api/events/{id}`), registrasi akun participant, dan login. |
| **Participant** | Semua akses Guest + melihat profil sendiri (`GET /api/auth/me`), mendaftar event (`POST /api/events/{id}/register`), melihat daftar event yang diikuti (`GET /api/registrations/me`), dan membatalkan pendaftarannya sendiri (`DELETE /api/registrations/{id}`). |
| **Admin** | Semua akses Guest + membuat/mengubah/menghapus event (`POST/PUT/DELETE /api/events`), melihat daftar peserta per event (`GET /api/events/{id}/participants`), memperbarui status kehadiran (`PATCH /api/registrations/{id}/status`), dan menghapus registrasi. |

---

## 3. Arsitektur Sistem

```mermaid
flowchart LR
    Client["Frontend SPA (Vite + JS Modular)"]
    API["Backend RESTful API (PHP 8.2 Native MVC)"]
    Auth["JWT & Role Middleware (firebase/php-jwt)"]
    DB[("MySQL / MariaDB (PDO Prepared Statements)")]

    Client -->|"HTTP / JSON (Fetch async/await + Bearer JWT)"| API
    API --> Auth
    Auth --> API
    API -->|"Parameterized SQL"| DB
```

### Pembagian Modul
- **`frontend/`**: Inisialisasi modern build tool **Vite**, struktur modular (`src/components`, `src/pages`, `src/services`, `src/assets`) untuk implementasi antarmuka & integrasi asinkron di Milestone 3.
- **`backend/`**: Arsitektur MVC native PHP 8.2 (PSR-4 Composer) terdiri dari `Core/Router`, `Controllers`, `Models`, `Middlewares`, `Services`, dan `Helpers`.
- **`backend/database/`**: Skema SQL (`migrations/001_init.sql`) dan data awal (`seeders/seed.php`).

---

## 4. Entity Relationship Diagram (ERD)

Sistem menggunakan **3 tabel utama yang saling berelasi** (`users`, `events`, dan `registrations`):

```mermaid
erDiagram
    users ||--o{ events : "organizes (organizer_id)"
    users ||--o{ registrations : "submits (user_id)"
    events ||--o{ registrations : "has (event_id)"

    users {
        BIGINT id PK "AUTO_INCREMENT"
        VARCHAR(100) name "NOT NULL"
        VARCHAR(255) email UK "NOT NULL, UNIQUE"
        VARCHAR(255) password "bcrypt hash, NOT NULL"
        ENUM role "admin | participant"
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    events {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT organizer_id FK "REFERENCES users(id) ON DELETE RESTRICT"
        VARCHAR(255) title "NOT NULL"
        TEXT description "NOT NULL"
        ENUM category "Webinar | Workshop | Seminar"
        DATE event_date "NOT NULL"
        VARCHAR(255) location "NOT NULL"
        INT max_seats "DEFAULT 100"
        VARCHAR(500) poster_url "NULL"
        TIMESTAMP created_at
        TIMESTAMP updated_at
    }

    registrations {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT event_id FK "REFERENCES events(id) ON DELETE CASCADE"
        BIGINT user_id FK "REFERENCES users(id) ON DELETE CASCADE"
        ENUM status "registered | attended | canceled"
        TIMESTAMP registered_at
    }
```

### Relasi & Aturan Integritas Database
1. **`users` → `events` (1 : N)**
   - Satu user (admin) dapat menyelenggarakan banyak event (`events.organizer_id -> users.id`).
   - `ON DELETE RESTRICT` mencegah penghapusan akun organizer selama masih memiliki event.
2. **`events` → `registrations` (1 : N)** & **`users` → `registrations` (1 : N)**
   - Tabel `registrations` menjadi tabel relasi antara `users` dan `events` (membentuk relasi M : N antara peserta dan event).
   - `UNIQUE KEY unique_user_event (user_id, event_id)` mencegah pendaftaran ganda oleh user yang sama pada event yang sama.
   - `ON DELETE CASCADE` memastikan data registrasi ikut dibersihkan apabila event atau user dihapus.

Skema lengkap tersedia di [backend/database/migrations/001_init.sql](../backend/database/migrations/001_init.sql).

---

## 5. Rancangan Endpoint RESTful API

| Method | Endpoint | Akses | Fungsi |
|---|---|---|---|
| `POST` | `/api/auth/register` | Publik | Registrasi akun baru (otomatis role `participant`) |
| `POST` | `/api/auth/login` | Publik | Login & mendapatkan JWT Bearer token |
| `GET` | `/api/auth/me` | Privat (JWT) | Ambil profil user yang sedang login |
| `GET` | `/api/events` | Publik | Daftar event (mendukung `?category=` & `?search=`) |
| `GET` | `/api/events/{id}` | Publik | Detail event beserta jumlah pendaftar aktif |
| `POST` | `/api/events` | Admin (JWT) | Buat event baru |
| `PUT` | `/api/events/{id}` | Admin (JWT) | Perbarui data event |
| `DELETE` | `/api/events/{id}` | Admin (JWT) | Hapus event |
| `POST` | `/api/events/{id}/register` | Participant (JWT) | Mendaftar ke event (cek kuota & duplikasi) |
| `GET` | `/api/registrations/me` | Privat (JWT) | Daftar event yang diikuti user yang sedang login |
| `GET` | `/api/events/{id}/participants` | Admin (JWT) | Daftar seluruh peserta suatu event |
| `PATCH` | `/api/registrations/{id}/status` | Admin (JWT) | Ubah status kehadiran (`registered`/`attended`/`canceled`) |
| `DELETE` | `/api/registrations/{id}` | Owner / Admin (JWT) | Batalkan pendaftaran event |

---

## 6. Rancangan Keamanan & Standar Response

### Keamanan
- **Anti SQL Injection:** 100% query database memakai PDO Prepared Statements + parameter binding.
- **Anti XSS:** Sanitasi input teks via `InputSanitizer` (`trim`, `strip_tags`, `htmlspecialchars`) sebelum disimpan.
- **Autentikasi & Otorisasi:** JWT `HS256` (`firebase/php-jwt`) dengan secret berbasis environment variable, pemisahan role via `RoleMiddleware`, serta pembatasan registrasi publik agar hanya dapat membuat akun `participant`.
- **Password Hashing:** `password_hash` dengan algoritma `bcrypt` (cost 12); hash password tidak pernah dikembalikan pada response API.
- **Error Handling Produksi:** Detail exception/database disembunyikan ketika `APP_DEBUG=false`.

### Standar Format JSON Response
```json
{
  "success": true,
  "message": "Keterangan singkat",
  "data": {},
  "errors": null
}
```
Status HTTP yang digunakan: `200`, `201`, `400`, `401`, `403`, `404`, `422`, dan `500`.
