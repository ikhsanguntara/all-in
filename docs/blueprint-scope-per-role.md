# Blueprint Sistem & Scope per Role — All Interior Ops

Dokumen ini menjelaskan arsitektur aplikasi, alur operasional end-to-end proyek **Retail Mall Fit-Out**, serta pembagian scope menu dan tanggung jawab untuk seluruh **7 role** di sistem **All Interior Ops**.

---

## 1. Arsitektur & Teknologi Utama

- **Framework:** Next.js 16 (App Router, Turbopack, `output: "standalone"`)
- **Bahasa & Validasi:** TypeScript + Zod (`src/lib/env.ts` *fail-fast*, `src/lib/validators/*`)
- **Database & ORM:** PostgreSQL + Prisma ORM (`prisma/schema.prisma`, 14 migrasi aktif)
- **Autentikasi & Keamanan:**
  - Session opaque cookie `aio_session` (`HttpOnly`, `SameSite=Lax`, HMAC-SHA256 di tabel `sessions`).
  - Isolasi proyek (*Project-Centric*): setiap query, Server Action, API Route, dan akses file memvalidasi `requireAuth()`, `requireRole()`, dan `requireProjectAccess(session, projectId)`.
  - Role `SUPERVISOR` hanya dapat melihat proyek yang ditugaskan di `project_members`.
- **Upload & File:** `sharp` (validasi magic bytes, auto-rotate EXIF, resize max `1600px`, konversi WebP, simpan di `UPLOAD_DIR` per proyek).
- **Audit Trail:** Seluruh mutasi data penting tercatat otomatis ke `audit_logs` dan tampil di **Log Aktivitas** (`/activity` per proyek & `/audit-logs` global).

---

## 2. Alur Operasional End-to-End

1. **Inisiasi Proyek (`OWNER` / `ADMIN` / `PM`):**
   - Buat proyek baru (`/projects/new`) dengan jadwal mulai, selesai, dan target opening mall.
   - Sistem otomatis membentuk minggu kerja `W1..Wn` (`project_weeks`).
   - Tugaskan anggota proyek (`PM`, `SUPERVISOR`) & daftarkan tukang proyek (`Settings Proyek`).
2. **Perencanaan Pekerjaan (`PM` / `OWNER` / `ADMIN`):**
   - Input item pekerjaan BOQ manual atau import Excel (`/import`, `/tasks`), atur bobot (%) hingga total `100%`, serta tanggal rencana tiap pekerjaan.
   - Pantau jadwal di **Tabel BOQ** dan **Gantt Chart** (bar biru = Rencana, bar amber = Aktual Progres).
3. **Preparing Material & Pengajuan (`PM` / `SUPERVISOR` / `PURCHASING`):**
   - `PM` menyusun **Material List (Spec)** (`/preparing`).
   - `SUPERVISOR` atau `PM` mengajukan kebutuhan lewat tab **Propose Kebutuhan Bahan & Alat**:
     - **Bahan (`MATERIAL`):** berstatus `PROPOSED` → wajib disetujui `PM`/`OWNER`/`ADMIN` (`APPROVED`) sebelum diproses.
     - **Alat Kerja (`TOOL` dari Master Inventaris):** otomatis berstatus **`APPROVED`** tanpa perlu persetujuan PM.
4. **Produksi Workshop (`WORKSHOP` / `PM` / `WAREHOUSE`):**
   - `PM` mendaftarkan item custom di `/workshop`.
   - Tim `WORKSHOP` mengupdate progres (0–100%), mengunggah foto hasil, lalu mengajukan validasi ke `PM`.
   - `PM` menyetujui status **`Siap Kirim` (`READY_TO_SHIP`)** agar item bisa masuk ke Surat Jalan.
5. **Pengiriman, Penerimaan Lapangan & Retur Alat (`OWNER` / `PM` / `WAREHOUSE` / `SUPERVISOR`):**
   - `OWNER`, `ADMIN`, `PM`, dan `WAREHOUSE` (Gudang) dapat membuat/mengedit **Jadwal Pengiriman** (`/materials`).
   - `WAREHOUSE` (serta `OWNER`/`ADMIN`) menerbitkan **Surat Jalan** (`SJ-AI-YYYYMM-XXXX`), mengisi checklist muat + foto `DISPATCH`, lalu mengirim (`SHIPPED`).
   - Saat `SHIPPED`: stok Gudang Pusat (`materials.centralStockQty` & `inventory_items.qty`) **terpotong otomatis secara atomik**, dan item workshop berubah ke `SHIPPED`.
   - `SUPERVISOR` (atau `PM`) mengonfirmasi penerimaan (`RECEIVED`) di lapangan **wajib dengan foto `RECEIPT` per item**. Stok bahan otomatis masuk ke stok lokasi proyek (`project_materials.siteStockQty`).
   - Untuk **Alat Kerja (`INVENTORY`)**: dicatat pada sub-tab **Alat Kerja (Inventaris)** dengan fitur **Catat Retur** (Kembali Baik / Rusak / Hilang) untuk menjaga sinkronisasi stok antara proyek dan Master Inventaris.
6. **Eksekusi Progres, Kurva S & Dokumentasi:**
   - `SUPERVISOR` / `PM` memperbarui progres pekerjaan di **Tabel BOQ / Gantt** beserta foto progres.
   - `PM` / `OWNER` memantau **Tracker & Kurva S** (`/tracker`), **Checklist Permit Mall** (`/`), **Material by Owner / SBO** (`/sbo`), **Dokumentasi** (`/photos`), dan **Log Aktivitas** (`/activity`).

---

## 3. Matrix Scope Menu per Role (`PROJECT_MENU_ROLES`)

### A. Menu Global / Perusahaan
| Menu | URL | `OWNER` | `ADMIN` | `PM` | `SUPERVISOR` | `WAREHOUSE` | `PURCHASING` | `WORKSHOP` |
| :--- | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Daftar Proyek | `/dashboard` | Semua | Semua | Semua | Ditugaskan | Semua | Semua | Semua |
| Panduan Kerja | `/guide` | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Katalog Material | `/catalog` | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ❌ |
| Inventaris Alat | `/inventory` | ✅ | ✅ | ✅ | ❌ | ✅ | ✅ | ❌ |
| User & Role | `/users` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Master Parameter | `/params` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Log Aktivitas Global | `/audit-logs` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |
| Settings Sistem | `/settings` | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ | ❌ |

### B. Menu di Dalam Proyek (`/projects/[projectId]/...`)
| Menu | `OWNER` | `ADMIN` | `PM` | `SUPERVISOR` | `WAREHOUSE` | `PURCHASING` | `WORKSHOP` |
| :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| Overview | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Tabel BOQ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| Gantt Chart | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| Tracker & Kurva S | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| Preparing Material | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Jadwal Pengiriman | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Material by Owner | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ❌ |
| Produksi Workshop | ✅ | ✅ | ✅ | ❌ | ✅ | ❌ | ✅ |
| Dokumentasi | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ | ✅ |
| Log Aktivitas Proyek | ✅ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ |
| Import BOQ | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |
| Settings Proyek | ✅ | ✅ | ✅ | ❌ | ❌ | ❌ | ❌ |

---

## 4. Ringkasan Tugas Utama per Role

1. **`OWNER` & `ADMIN`:** Mengelola seluruh proyek, user & role, master parameter, audit log global, pengaturan sistem, serta persetujuan akhir.
2. **`PM` (Project Manager):** Menyusun jadwal & bobot BOQ, mengelola tim/tukang, menyetujui pengajuan bahan, memvalidasi hasil workshop (`Siap Kirim`), membuat jadwal pengiriman, serta memantau Kurva S & Permit Mall.
3. **`SUPERVISOR` (Lapangan):** Mengajukan kebutuhan bahan & alat kerja di `/preparing`, mengonfirmasi penerimaan Surat Jalan beserta foto `RECEIPT` di `/materials`, mencatat pengembalian alat kerja, mencatat SBO/kendala, serta mengupdate progres pekerjaan & foto di `/tasks`.
4. **`WAREHOUSE` (Gudang):** Mengelola stok Gudang Pusat (`/catalog`) dan alat (`/inventory`), menerbitkan Surat Jalan resmi & checklist muat (`SHIPPED`) di `/materials`, serta memverifikasi retur alat proyek.
5. **`PURCHASING` (Pembelian):** Memantau daftar spesifikasi & pengajuan bahan yang sudah disetujui di `/preparing`, mengecek ketersediaan stok di `/catalog` & `/inventory`, serta memantau jadwal kedatangan barang.
6. **`WORKSHOP` (Produksi):** Mengerjakan item custom di `/workshop`, mengupdate persentase progres produksi, mengunggah foto hasil produksi, dan mengajukan validasi `Siap Kirim` ke PM.
