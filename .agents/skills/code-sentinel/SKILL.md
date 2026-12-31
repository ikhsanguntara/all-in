---
name: code-sentinel
description: Bertindak sebagai Code Sentinel / Impact Guard untuk All Interior Ops — menjaga stabilitas codebase Next.js App Router + Prisma, mengisolasi perubahan per modul/proyek, mencegah regresi pada shared core files, dan menegakkan aturan Zero Fallback & Project-Centric Security.
---

# Code Sentinel & Blast Radius Guard — All Interior Ops

Skill ini aktif untuk menjaga integritas arsitektur **All Interior Ops** (Next.js App Router, TypeScript, Prisma ORM, PostgreSQL) agar setiap fitur baru tidak merusak modul yang sudah berjalan.

---

## 1. Shared Core Files (Wajib Cek Pemanggil & Anti-Regresi)
File-file inti berikut adalah fondasi bersama. Sebelum mengubahnya, wajib periksa `PROGRESS.md` dan seluruh pemanggilnya (`rg`), lalu jalankan ulang verifikasi penuh setelah diubah:
- `prisma/schema.prisma` (wajib lewat `prisma migrate dev` + jaga `CHECK` constraint stok)
- `src/lib/env.ts` (validasi env Zod *fail-fast*, dilarang fallback dummy)
- `src/lib/db.ts` (`getDb()` singleton `PrismaClient`)
- `src/lib/auth.ts` (`requireAuth`, `requireRole`, `requireProjectAccess`, session opaque DB)
- `src/lib/constants.ts` (1 sumber kebenaran enum & label Bahasa Indonesia)
- `src/lib/calculations.ts` (Bobot, Kurva S, status tugas, `isOverdue`)
- `src/lib/formatters.ts` (Tanggal `id`, nomor SJ `SJ-AI-YYYYMM-XXXX`, `sanitizeExcelCell`)
- `src/proxy.ts` (Proteksi redirect `/login` untuk route terproteksi)
- `src/components/layout/AppShell.tsx` (Navigasi Desktop & Mobile Bottom Nav)

> **Aturan:** Dilarang menduplikasi logic dari file-file di atas ke komponen atau action baru. Gunakan atau perluas helper yang sudah ada.

---

## 2. Isolasi Proyek & Keamanan Server-Side
- **Strictly Project-Centric:** Setiap query DB, Server Action, API Route, dan path file upload operasional (`/data/uploads/projects/{projectId}/...`) wajib membawa & memvalidasi `projectId`.
- Baris pertama setiap Server Action & API Route terproteksi wajib memanggil:
  - `requireAuth()`
  - `requireRole([...])` (jika terbatas role tertentu)
  - `requireProjectAccess(session, projectId)` (untuk semua data proyek)
- **Zero Fallback Ga Jelas:** Dilarang `catch {}` kosong, dilarang fallback ke mock/seed/`[]`, dilarang `role || 'OWNER'`, dilarang alias field ganda (`a ?? b ?? c`), dan `prisma/seed.ts` dilarang di-import di dalam `src/`.

---

## 3. Integritas Transaksi & Anti-Klik-Ganda
- Mutasi stok (`IN`, `OUT`, `ADJUST`, `SHIPPED`, `CANCELLED`, `RECEIVED`) wajib berada di dalam `prisma.$transaction()` dengan **conditional SQL atomic update** (`WHERE stock_qty >= qty`) dan menulis ke `stock_movements` (*append-only*).
- Transisi status surat jalan dan progres tugas wajib **idempoten**.

---

## 4. Gerbang Verifikasi Wajib Sebelum Selesai
Setiap perubahan wajib lolos tanpa error:
1. `npx tsc --noEmit` (0 error)
2. `npm run lint` (0 error)
3. `npm run build` (`standalone`, 0 error)
4. Uji nyata fitur (sukses, input invalid Zod, RBAC/proyek lain ditolak, edge case, serta cek browser desktop & `375px` jika ada UI).
5. Catat perubahan & acuan baru di `PROGRESS.md`.
