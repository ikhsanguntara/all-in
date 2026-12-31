# Project Rules — All Interior Ops (Retail Mall Fit-Out)

## 1. Wajib Verifikasi Nyata & Bebas Error (No "Done" Without Proof)
- **Dilarang menyatakan task selesai** sebelum fitur dites secara nyata (bukan hanya dibaca atau diasumsikan).
- Setiap selesai mengerjakan 1 task/fitur, wajib jalankan & verifikasi:
  1. `npx tsc --noEmit` (TypeScript — wajib 0 error)
  2. `npm run lint` (ESLint — wajib 0 error)
  3. `npm run build` (build produksi Next.js `standalone` — wajib lulus)
  4. **Uji fitur secara real** sesuai skenario task:
     - Backend/DB: uji Server Action / API Route dengan skenario **sukses**, **input invalid (Zod)**, **akses ditolak (tanpa login / role salah / proyek lain)**, dan **edge case** (mis. stok tidak cukup, klik ganda, tanpa foto bukti).
     - UI: uji render di browser (desktop & viewport mobile `375px` untuk flow `SUPERVISOR`), cek tidak ada console error / hydration error / 404 / tombol mati.
- Jika masih ada error atau bagian yang **belum bisa dites** (mis. Docker/DB sedang mati), **wajib dilaporkan jujur** — jangan bilang "sudah aman/selesai".

## 2. Wajib Referensi Task Sebelumnya & Logic yang Sudah Ada
- **Sebelum menulis kode baru**, wajib periksa terlebih dahulu:
  - `prisma/schema.prisma` (skema aktif)
  - `lib/constants.ts`, `lib/formatters.ts`, `lib/calculations.ts`, `lib/auth.ts`, `lib/validators/*`
  - Shared components (`ItemDetailDrawer`, `ProjectForm`, `SCurveChart`, `PhotoUploader`, dll.)
  - Catatan progres/keputusan dari task sebelumnya (`PROGRESS.md` atau `CHANGELOG.md`).
- **Dilarang menduplikasi logic/komponen/enum** yang sudah dibuat di task sebelumnya. Gunakan atau perluas yang sudah ada.
- **Anti-regresi:** setiap perubahan pada logic bersama (`calculations.ts`, `auth.ts`, `schema.prisma`) wajib mengecek ulang semua pemanggilnya & menjalankan ulang tes fitur terdampak.
- Setiap selesai 1 task, wajib catat ringkas di **`PROGRESS.md`**: apa yang dibuat, file/logic mana yang jadi acuan untuk task berikutnya, dan hasil verifikasinya.

## 3. Format Wajib Laporan ke User di Akhir Setiap Task
Setiap menyelesaikan task, laporkan dengan format ini:
- **Status:** `SELESAI (0 Error)` / `TERHAMBAT (Ada Error)`
- **Referensi Logic Sebelumnya:** file/helper/komponen lama yang dipakai ulang atau diperluas
- **Perubahan Utama:** daftar singkat file yang dibuat/diubah
- **Bukti Tes Real:** perintah yang dijalankan & hasilnya + skenario yang diuji (sukses, error, RBAC, edge case)
- **Catatan / Sisa Error:** harus tertulis `Tidak ada error` (atau jelaskan error yang tersisa secara transparan)
- **Siap untuk Task Selanjutnya:** apa saja yang bisa langsung dirujuk oleh task berikutnya

## 4. Isolasi Proyek & Keamanan Server-Side (Non-Negotiable)
- **Strictly Project-Centric:** setiap query DB, Server Action, API Route, dan upload/akses file operasional **wajib membawa & memvalidasi `projectId`**.
- **Baris pertama** setiap Server Action & API Route terproteksi wajib memanggil `requireAuth()` / `requireRole([...])` / `requireProjectAccess(session, projectId)`.
- **Dilarang** membuat bypass login demo, hardcoded password/secret, atau fallback role ke `OWNER`.
- **Dilarang** percaya data dari client untuk `role`, `userId`, `stockQty`, `progressPct` terhitung, atau `file.type`.

## 5. Zero Fallback Ga Jelas / Fail-Fast (Wajib!)
- **No Silent Fallback:** dilarang `catch` yang menelan error lalu mengembalikan `seedData`, mock array, `[]`, `null`, atau nilai palsu supaya UI kelihatan normal. Dilarang `catch {}` kosong — error wajib di-log di server dan dikembalikan sebagai error terstruktur ke UI (dengan pesan Bahasa Indonesia & tombol *Coba Lagi*).
- **No Auth / Role Fallback:** dilarang `role || 'OWNER'`, `user || demoUser`, atau bypass login. Session tidak valid = langsung tolak (`401`/`403` atau redirect `/login`).
- **No Env / Config Fallback Dummy:** dilarang `process.env.X || 'demo-key'`. Validasi semua env wajib lewat Zod saat startup (`lib/env.ts`) — kalau ada env kurang, app harus langsung **gagal jelas (*fail-fast*)**.
- **No Legacy Field Alias / Fallback:** dilarang menulis pola seperti `item.weight ?? item.bobot ?? item.bobot_pekerjaan`. Gunakan **1 nama field kanonik** sesuai `schema.prisma` & Zod.
- **No Fake Default untuk Data Kosong:** jangan ganti nilai yang memang belum ada menjadi `0` atau teks karangan jika artinya berbeda (contoh: Kurva S minggu depan tanpa data aktual wajib `null`, bukan `0`).
- **Seed Data Hanya via CLI:** `prisma/seed.ts` **dilarang** pernah di-import dari file di dalam `src/`.

## 6. Transaksi Database, Stok & Integritas Data
- Semua mutasi stok (`IN`, `OUT`, `ADJUST`, `SHIPPED`, `CANCELLED`, `RECEIVED`) wajib di dalam `prisma.$transaction()` dengan **conditional SQL atomic update** (`WHERE stock_qty >= qty`) & wajib menulis ke `stock_movements` (*append-only*).
- Pastikan transisi status **idempoten** (klik ganda tidak boleh memotong/menambah stok 2x).
- **Setiap perubahan `schema.prisma`** wajib melalui `prisma migrate dev` (bukan cuma `db push` di produksi), dan sertakan perubahan `seed.ts` jika relevan.

## 7. Upload Foto, File & Export Aman
- Upload foto (`/api/uploads`): validasi batas **5 MB**, verifikasi magic bytes asli lewat **`sharp(buffer).metadata()`** (JPEG/PNG/WebP), auto-rotate EXIF, resize max `1600px`, kompres ke `webp`, rename UUID, simpan di `/data/uploads/projects/{projectId}/...`.
- Akses file (`/api/files/[id]`): cek session + role + `project_members` untuk `attachment.projectId`, cegah *path traversal*, kirim header `X-Content-Type-Options: nosniff`.
- Export Excel (`/api/exports/...`): pakai `exceljs` + **sanitasi cell** (prefix `'` untuk teks berawalan `=`, `+`, `-`, `@`, `\t`, `\r`).

## 8. Next.js, UI, & Konsistensi Kode
- Baca dokumentasi versi Next.js terpasang (`node_modules/next/dist/docs/`) sebelum menulis API/konvensi baru jika ragu soal *breaking changes*.
- Gunakan `output: 'standalone'` dan `serverExternalPackages: ['sharp']` agar kompatibel dengan Docker / NAS (`node:20-bookworm-slim`).
- Gunakan `zod` untuk validasi seluruh input form & Server Action; kembalikan pesan error bahasa Indonesia yang jelas.
- Setiap halaman/view wajib menangani **4 state**: `Loading`, `Empty` (dengan CTA jelas), `Error` (dengan tombol coba lagi), dan `Data`.
- Semua label UI, pesan error, dan konfirmasi ke pengguna menggunakan **Bahasa Indonesia** yang ringkas dan jelas; pastikan tampilan `SUPERVISOR` nyaman dipakai di viewport HP (`375px`).

## 9. Disiplin Scope & Repo
- Kerjakan **1 vertical slice / 1 task per iterasi** — jangan bikin banyak halaman mock sekaligus.
- Dilarang menambah dependency baru tanpa alasan jelas & tanpa memastikan kompatibel dengan build Docker.
- Jangan meninggalkan *dead code*, file orphan, `console.log` debug, atau tombol tanpa handler.
- Jika perubahan menyangkut **delete permanen, migrasi destruktif, atau reset DB**, wajib minta konfirmasi user dulu.
