# Progress & Acuan Antar Task — All Interior Ops

Dokumen ini mencatat hasil setiap fase/task, file acuan bersama, keputusan teknis, dan hasil verifikasi agar task berikutnya selalu merujuk ke logic yang sudah ada tanpa duplikasi.

---

## Fase 0 — Fondasi Repo, Database & Docker (Selesai dengan Catatan DB/Docker)

### Yang Dibuat
- **Aturan & Memori Repo:** `AGENTS.md`, `CLAUDE.md` (`@AGENTS.md`), `PROGRESS.md`.
- **Konfigurasi Next.js & Package:** `package.json` (`all-interior-ops`, scripts `db:generate`, `db:migrate`, `db:seed`), `next.config.ts` (`output: 'standalone'`, `serverExternalPackages: ['sharp']`), `src/app/layout.tsx` (font `Inter`, `lang="id"`), `src/app/page.tsx`.
- **Shared Foundation (`src/lib/`):**
  - `src/lib/env.ts` — `getEnv()` validasi Zod *fail-fast* (`DATABASE_URL`, `SESSION_SECRET` min 32 char, `COOKIE_SECURE`, `UPLOAD_DIR`, `NODE_ENV`), tanpa fallback dummy.
  - `src/lib/db.ts` — `getDb()` singleton `PrismaClient` yang memanggil `getEnv()`.
  - `src/lib/constants.ts` — seluruh enum kanonik & label Bahasa Indonesia (`USER_ROLES`, `PROJECT_STATUSES`, `WORK_SHIFTS`, `PROJECT_MEMBER_ROLES`, `PERMIT_TYPES`, `PERMIT_STATUSES`, `TASK_STATUSES`, `KANBAN_COLUMNS`, `TASK_ORIGINS`, `SUPPLY_BY_OPTIONS`, `DELIVERY_STATUSES`, `DELIVERY_ITEM_CONDITIONS`, `GATE_PASS_STATUSES`, `STOCK_MOVEMENT_SCOPES`, `STOCK_MOVEMENT_TYPES`, `ATTACHMENT_ENTITY_TYPES`, `ATTACHMENT_STAGES`, batas upload 5 MB, prefix `SJ-AI`).
  - `src/lib/formatters.ts` — `formatDateId`, `formatShortDateId`, `formatDateTimeId`, `formatPct`, `formatQty`, `formatDeliveryCode` (`SJ-AI-YYYYMM-XXXX`), `formatOpeningCountdown` (`H-X` / `Hari H` / `H+X`), `sanitizeExcelCell`.
  - `src/lib/calculations.ts` — `calculateIsOverdue`, `calculateTaskEffectiveWeight`, `calculateProjectProgressSummary`, `buildSCurveSeries` (minggu kosong aktual = `null`), `resolveNextTaskStatus`, `canDragTaskToStatus`.
- **Database & Seed:**
  - `prisma/schema.prisma` — skema relasional lengkap 18 model + enum sesuai `master-blueprint-pm-ops.md`.
  - `prisma/migrations/0001_init/migration.sql` + `migration_lock.toml` — migrasi awal PostgreSQL termasuk `CHECK (central_stock_qty >= 0)` pada `materials` dan `CHECK (site_stock_qty >= 0)` pada `project_materials`.
  - `prisma/seed.ts` — seed minimal khusus bootstrap akun `OWNER` awal dari env (`OWNER_NAME`, `OWNER_EMAIL`, `OWNER_PASSWORD`), validasi Zod *fail-fast*.
- **Healthcheck & Containerization:**
  - `src/app/api/health/route.ts` — `GET /api/health` cek koneksi DB via `SELECT 1`, kembalikan `200 OK` jika terhubung atau `503` jika gagal (tanpa fallback palsu).
  - `Dockerfile` (multi-stage `node:20-bookworm-slim`, `standalone`, non-root user `nextjs`, `/data/uploads`).
  - `docker-compose.yml` (`postgres:16-alpine` + `app`, volume terpisah `pgdata` & `uploads_data`, healthcheck).
  - `.env.example` & `README.md`.

### Acuan untuk Fase Berikutnya (Fase 1)
- Gunakan `getEnv()` dari `src/lib/env.ts` dan `getDb()` dari `src/lib/db.ts`.
- Gunakan `USER_ROLES` dan konstanta dari `src/lib/constants.ts`.
- Tabel `users` dan `sessions` sudah tersedia di `prisma/schema.prisma` untuk implementasi session cookie opaque token (`COOKIE_SECURE` dari `getEnv().COOKIE_SECURE`).

---

## Fase 1 — Autentikasi, Session DB & RBAC (Selesai, 0 Error)

### Yang Dibuat
- **Auth & RBAC Server (`src/lib/auth.ts`, `src/proxy.ts`):**
  - Cookie opaque `aio_session` (`HttpOnly`, `SameSite=Lax`, `Secure` via `COOKIE_SECURE`) dengan token di-hash HMAC-SHA256 di tabel `sessions`.
  - Helper: `createSession`, `revokeCurrentSession`, `revokeAllUserSessions`, `getSession`, `requireAuth`, `requireRole`, `requireProjectAccess`, `requirePageAuth`, `requirePageRole`, `resolvePostLoginRedirect`, `AuthError`.
  - `src/proxy.ts` (Next.js 16 Proxy) untuk redirect cepat `307 -> /login` pada route terproteksi saat cookie belum ada.
- **Validators & Server Actions:**
  - `src/lib/validators/auth.ts` (`loginSchema`) & `src/lib/validators/users.ts` (`createUserSchema`, `updateUserSchema`, `resetUserPasswordSchema`, `toggleUserStatusSchema`).
  - `src/app/actions/auth.ts` (`loginAction`, `logoutAction`) & `src/app/actions/users.ts` (`createUserAction`, `updateUserAction`, `toggleUserStatusAction`, `resetUserPasswordAction` — dengan revoke session otomatis saat nonaktif/ubah role/reset password + `audit_logs`).
- **UI & Halaman:**
  - `src/app/page.tsx` (redirect berdasarkan session & role), `src/app/login/page.tsx` + `src/components/auth/LoginForm.tsx`, `src/app/forbidden/page.tsx`.
  - `src/components/layout/AppShell.tsx` (Sidebar Desktop `OWNER`/`WAREHOUSE`, Mobile Header, Bottom Nav `SUPERVISOR` pada proyek aktif).
  - `src/app/settings/page.tsx` + `loading.tsx` + `src/components/settings/UserManagementPanel.tsx` (khusus `OWNER`).
  - `src/app/dashboard/page.tsx` + `loading.tsx`, `src/app/catalog/page.tsx`, `src/app/projects/[projectId]/page.tsx`.

### Acuan untuk Fase Berikutnya (Fase 2)
- Semua Server Action & API Route terproteksi wajib memanggil `requireAuth()`, `requireRole(...)`, dan `requireProjectAccess(session, projectId)` dari `src/lib/auth.ts`.
- Semua halaman baru gunakan `AppShell` dari `src/components/layout/AppShell.tsx` serta pola 4 state (`Loading`, `Empty`, `Error`, `Data`).

---

## Fase 2 — Master Data: Material, Tukang, & Proyek (Selesai, 0 Error)

### Yang Dibuat
- **Helpers & Validators:**
  - `src/lib/action-utils.ts` (`ActionResult<T>`, `handleActionError`).
  - `src/lib/weeks.ts` (`generateProjectWeeks` — membentuk `W1..Wn` dari rentang tanggal proyek).
  - `src/lib/validators/projects.ts`, `src/lib/validators/materials.ts`, `src/lib/validators/workers.ts`.
- **Server Actions (`src/app/actions/`):**
  - `projects.ts` (`createProjectAction`, `updateProjectAction`, `upsertProjectMemberAction`, `removeProjectMemberAction`, `deleteProjectAction` dengan konfirmasi nama proyek).
  - `materials.ts` (`createMaterialAction`, `updateMaterialAction`, `toggleMaterialStatusAction` dengan validasi SKU unik).
  - `workers.ts` (`createWorkerAction`, `updateWorkerAction`, `toggleWorkerStatusAction` terisolasi `projectId`).
- **Shared Components & Halaman:**
  - `src/components/projects/ProjectForm.tsx` (`mode="create" | "edit"`), `src/components/projects/ProjectTabs.tsx`, `src/components/projects/ProjectListClient.tsx`, `src/components/projects/ProjectSettingsPanel.tsx`.
  - `src/components/catalog/MaterialCatalogPanel.tsx`.
  - Halaman: `/dashboard` (search & filter status + CTA Buat Proyek), `/projects/new`, `/projects/[projectId]` (Overview + ringkasan minggu `W1..Wn`), `/projects/[projectId]/settings`, `/catalog` + `loading.tsx`.
- **Tema UI:** Architectural Slate & Warm Brass (`#09090B` / `#18181B` / `#F59E0B`).

### Acuan untuk Fase Berikutnya (Fase 3)
- Gunakan `ActionResult` & `handleActionError` dari `src/lib/action-utils.ts`.
- Perluas `ProjectTabs` di `src/components/projects/ProjectTabs.tsx` saat menambah tab `Material & Kirim` (`/projects/[projectId]/materials`) di Fase 3.
- Katalog material (`materials`) dan tukang (`workers`) sudah siap direferensikan oleh modul Surat Jalan & Tugas.

### Hasil Verifikasi Fase 2
- `npx tsc --noEmit`, `npm run lint`, `npm run build`: **Lulus (0 error)**.
- `docker compose up -d --build app`: **Lulus**, container `all-interior-ops-app` berjalan (`healthy`) di `http://localhost:3000`.
- Uji `GET /api/health` -> `200`; akses unauthenticated `/dashboard`, `/projects/new`, `/catalog`, `/settings` -> `307 -> /login`.
- Uji `generateProjectWeeks` (`W1,W2,W3`) dan validasi Zod (`endDate < startDate` ditolak, `minStock < 0` ditolak): **Lulus**.
- **Catatan:** Uji UI interaktif browser Fase 2 sempat dibatalkan saat berjalan, sehingga verifikasi Fase 2 dijamin melalui build produksi, Docker runtime, endpoint check, dan unit check validator/generator.

---

## Fase 3 – Fase 6 — Gudang, Surat Jalan Atomik, Upload Foto `sharp`, Tugas (Tabel/Gantt/Kanban), Tracker/Kurva S, Galeri, Mobile Supervisor, & Export Excel (Selesai, 0 Error)

### Yang Dibuat
- **Fase 3 (Upload Aman, Stok & Surat Jalan Atomik):**
  - `src/app/api/uploads/route.ts` (`POST /api/uploads` — validasi `entityId` milik `projectId`, batas 5 MB, verifikasi magic bytes `sharp().metadata()`, auto-rotate EXIF, resize max `1600px`, WebP, UUID, simpan `/data/uploads/projects/{projectId}/...`) & `src/app/api/files/[id]/route.ts` (`GET /api/files/[id]` — cek session + `requireProjectAccess` + cegah path traversal + `X-Content-Type-Options: nosniff`).
  - `src/components/shared/PhotoUploader.tsx` (kamera HP `capture="environment"` + preview + stage).
  - `src/lib/validators/deliveries.ts` & `src/app/actions/deliveries.ts` (`adjustCentralStockAction`, `adjustProjectStockAction`, `createDeliveryAction`, `markDeliveryReadyAction`, `shipDeliveryAction` dengan conditional SQL `WHERE central_stock_qty >= qty` & idempoten, `cancelDeliveryAction` retur otomatis jika `SHIPPED`, `receiveDeliveryAction` wajib foto `RECEIPT` per item barang + tambah `siteStockQty`).
  - `src/components/materials/ProjectMaterialsPanel.tsx` & `src/app/projects/[projectId]/materials/page.tsx` (side-by-side foto `DISPATCH` vs `RECEIPT`, form terima barang, riwayat mutasi).
- **Fase 4 & 5 (Tugas, Gantt, Kanban, Kurva S, Galeri, Permit, Shift, Import BOQ, Mobile Bottom Nav):**
  - `src/components/shared/SCurveChart.tsx` (`recharts`, `compact` & penuh, `connectNulls={false}` untuk minggu kosong) & `src/components/shared/ItemDetailDrawer.tsx` (update progres + `PhotoUploader` + Review Owner).
  - `src/lib/validators/tasks.ts`, `src/app/actions/tasks.ts`, `src/app/actions/permits.ts`.
  - `src/components/tasks/ProjectTasksPanel.tsx` & `src/app/projects/[projectId]/tasks/page.tsx` (Tabel BOQ | Gantt read-only | Kanban 5 kolom `@dnd-kit/core`).
  - `src/app/api/imports/boq/route.ts`, `src/components/tasks/ProjectImportPanel.tsx`, `src/app/projects/[projectId]/import/page.tsx` (download template, parse `.xlsx`, normalisasi bobot ke 100%, batch commit).
  - `src/components/tracker/ProjectTrackerPanel.tsx` & `src/app/projects/[projectId]/tracker/page.tsx` (Kurva S, Analisis Deviasi kategori, Rekap Shift Harian/Malam, Riwayat Progres).
  - `src/components/photos/ProjectPhotosPanel.tsx` & `src/app/projects/[projectId]/photos/page.tsx` (Galeri terpadu + filter stage + toggle `isClientVisible`).
  - `src/components/projects/ProjectTabs.tsx` (6 tab proyek) & `src/components/layout/AppShell.tsx` (Mobile Bottom Nav `SUPERVISOR` -> `Tugas | Terima | Galeri | Proyek`).
- **Fase 6 (Dashboard KPI, Overview Lengkap, Export Excel Aman, Backup NAS):**
  - `src/app/api/exports/stock/route.ts`, `src/app/api/exports/deliveries/route.ts`, `src/app/api/exports/projects/[projectId]/schedule/route.ts`, `src/app/api/exports/projects/[projectId]/template/route.ts` (`exceljs` + `sanitizeExcelCell`).
  - `src/components/projects/ProjectPermitsSection.tsx`, `src/app/projects/[projectId]/page.tsx` (Overview lengkap), `src/app/dashboard/page.tsx` (KPI global `OWNER`/`WAREHOUSE`), `scripts/backup.sh`.

### Hasil Verifikasi Fase 3–6
- `npx tsc --noEmit`, `npm run lint`, `npm run build`: **Lulus (0 error)**.
- `docker compose up -d --build app`: **Lulus**, seluruh 21 route aplikasi terbangun & container berjalan (`healthy`) di `http://localhost:3000`.
- Uji API & Proteksi Route pada container hidup: `GET /api/health` -> `200`; `/api/exports/stock`, `/api/exports/deliveries`, `POST /api/uploads` tanpa login -> `401`; `/projects/abc/{tasks,materials,tracker,photos}` tanpa login -> `307 -> /login`.
- Uji Unit Logic (`calculations.ts` & `formatters.ts`): `buildSCurveSeries` minggu depan = `null`, `canDragTaskToStatus(25, 'BACKLOG') = false`, `resolveNextTaskStatus(100%) = 'REVIEW'`, `sanitizeExcelCell('=CMD()') = "'=CMD()"`, `formatDeliveryCode` = `SJ-AI-202612-0007`.

### Hasil Verifikasi Fase 1
- `npx tsc --noEmit`, `npm run lint`, `npm run build`: **Lulus (0 error)**.
- `docker compose up -d --build app`: **Lulus**, container `all-interior-ops-app` berjalan (`healthy`).
- Uji unauthenticated (`/`, `/dashboard`, `/settings`, `/catalog`, `/projects/abc`): semuanya `307 -> /login`; `GET /api/health`: `200 OK`.
- Uji Browser E2E (`http://localhost:3000`):
  - Login invalid (`wrongpass123`) menampilkan `"Email atau password salah."`.
  - Login `OWNER` (`owner@allinterior.local`) masuk `/dashboard`, buka `/settings`, membuat akun `WAREHOUSE` (`gudang.test@allinterior.local`).
  - Login `WAREHOUSE` masuk `/dashboard`, menu `Settings` tidak tampil, akses langsung `/settings` di-redirect ke `/forbidden` (`Akses Ditolak (403)`).
  - Viewport mobile `375x812` bersih tanpa console error / horizontal overflow.
  - `OWNER` menonaktifkan `Gudang Test` -> status `Nonaktif` & `0 sesi` (seluruh sesi dicabut).

### Hasil Verifikasi Fase 0
- `npx prisma validate` & `npx prisma generate`: **Lulus (0 error)**.
- `npx tsc --noEmit`: **Lulus (0 error)**.
- `npm run lint`: **Lulus (0 error)**.
- `npm run build`: **Lulus (0 error)**, menghasilkan `.next/standalone` dan route `/`, `/_not-found`, `/api/health`.
- `npx tsx prisma/seed.ts` (tanpa env): **Teruji fail-fast**, menolak eksekusi dengan error Zod jelas.
- `GET /api/health` pada `.next/standalone/server.js` (tanpa env/DB): **Teruji fail-fast**, mengembalikan `HTTP 503` (`database: "disconnected"`).
- `docker compose up -d --build`: **Lulus**, container `all-interior-ops-db` (`postgres:16-alpine`) & `all-interior-ops-app` (`node:20-bookworm-slim` non-root) berjalan dan `healthy`.
- `docker compose exec -T app npx prisma migrate deploy`: **Lulus**, migrasi `0001_init` (beserta `CHECK` constraint stok) sukses diterapkan.
- `docker compose exec -T app npm run db:seed`: **Lulus**, akun `OWNER` awal (`owner@allinterior.local`) terbuat.
- `GET http://localhost:3000/api/health`: **Lulus (`200 OK`)**, mengembalikan `{"status":"ok","database":"connected"}`.

### Master Parameter (`param_groups` & `params`)
- **Skema & Migrasi:** `prisma/schema.prisma` (`ParamGroup`, `Param` dengan unique `(groupId, code)` & index `[groupId, isActive, sortOrder]`), migrasi `prisma/migrations/0005_param_master/migration.sql`.
- **Validasi, Query & Server Actions:** `src/lib/validators/params.ts`, `src/lib/params.ts` (`getActiveParamsByGroup`), `src/app/actions/params.ts` (`createParamGroupAction`, `updateParamGroupAction`, `toggleParamGroupStatusAction`, `createParamAction`, `updateParamAction`, `toggleParamStatusAction` — guarded `requireAuth()` + `requireRole(session, ADMIN_ROLES)` + `audit_logs`).
- **UI Modal & Integrasi Dropdown:**
  - `src/components/params/ParamMasterPanel.tsx`, `src/app/params/page.tsx`, `src/app/params/loading.tsx`, menu `Master Parameter` di `src/components/layout/AppShell.tsx`, dan guard `/params/:path*` di `src/proxy.ts`.
  - Dropdown dinamis via `getActiveParamsByGroup`: `UNIT_SATUAN` (`MaterialCatalogPanel`, `WorkshopPanel`), `KATEGORI_PROYEK` & `TIPE_PROYEK` (`ProjectForm`), `KEAHLIAN_TUKANG` (`ProjectSettingsPanel`).
- **Verifikasi:** `npx prisma generate`, `npx tsc --noEmit`, `npm run lint` (0 error), `npm run build` (27 routes), `docker compose up -d --build app`, `npx prisma migrate deploy` (`0005_param_master`), seed 4 grup awal (`KATEGORI_PROYEK`: 5, `KEAHLIAN_TUKANG`: 8, `TIPE_PROYEK`: 3, `UNIT_SATUAN`: 13), `GET /api/health` (`200`), `GET /params` unauthenticated (`307 -> /login`), `GET /params` authenticated (`200`).

### Jadwal Pengiriman, Checklist Muat Hari-H & Cetak Surat Jalan
- **Skema & Migrasi:** `prisma/schema.prisma` (`DeliveryItemSource`: `WORKSHOP | MATERIAL | CUSTOM`, `DeliveryDispatchStatus`: `PLANNED | LOADED | NOT_LOADED`, field `workshopItemId`, `itemCode`, `itemName`, `itemUnit`, `loadedQty`, `dispatchStatus`, `dispatchNote`), migrasi `prisma/migrations/0006_delivery_schedule_items/migration.sql`.
- **Validator, Actions & Export:** `src/lib/validators/deliveries.ts` (`createDeliverySchema` 3 sumber, `shipDeliverySchema`, `createFollowUpDeliverySchema`), `src/app/actions/deliveries.ts` (checklist muat atomik, kunci item workshop yang belum `READY_TO_SHIP`, status item `NOT_LOADED` tetap di daftar belum terkirim, `createFollowUpDeliveryAction`), `src/app/api/exports/deliveries/route.ts`.
- **UI & Print View:** `src/app/projects/[projectId]/materials/page.tsx`, `src/components/materials/ProjectMaterialsPanel.tsx` (banner item workshop belum terkirim, modal buat jadwal 3 sumber, modal Checklist Muat Hari-H, tombol 1-klik Buat Jadwal Susulan), `src/app/projects/[projectId]/materials/deliveries/[deliveryId]/print/page.tsx` & `src/components/materials/PrintDeliveryButton.tsx`.
- **Verifikasi:** `npx prisma generate`, `npx tsc --noEmit`, `npm run lint` (0 error), `npm run build` (28 routes), `docker compose up -d --build app`, `npx prisma migrate deploy` (`0006_delivery_schedule_items`), uji live `/api/health` (`200`), `/projects/[id]/materials` (`200`), `/projects/[id]/materials/deliveries/[deliveryId]/print` (`200`).

---

### Flow 1 — Project Masuk, Status PM & Data Eksisting Unit MEP Dinamis (Selesai, 0 Error)
- **Skema & Migrasi:**
  - `prisma/schema.prisma`: tambah `TENDER`, `HOLD`, `CANCELLED` pada `ProjectStatus`, serta model `ProjectExistingItem` (`project_existing_items`: `projectId`, `itemType`, `value`, `note`, `sortOrder`).
  - `prisma/migrations/0007_project_flow1_mep_status/migration.sql` (status PM + seed `NEW_STORE` di `TIPE_PROYEK`).
  - `prisma/migrations/0008_project_existing_items/migration.sql` (tabel `project_existing_items` + seed `ParamGroup` `DATA_EKSISTING_MEP`: `Smoke Detector`, `Sprinkler`, `AC - FCU`, `AC - AHU`, `Daya Eksisting`).
- **Konstanta, Validator & Actions:** `src/lib/constants.ts` (`PROJECT_STATUSES`, `PROJECT_STATUS_LABELS`), `src/lib/validators/projects.ts` (`projectExistingItemSchema`, `existingItems`), `src/app/actions/projects.ts` (`createProjectAction` & `updateProjectAction` dengan sinkronisasi `projectExistingItem` dalam transaksi).
- **UI:** `src/components/projects/ProjectForm.tsx` (section dinamis **Data Eksisting Unit (MEP)** tambah/hapus per item dengan jenis dari Master Parameter `DATA_EKSISTING_MEP`), `src/app/projects/new/page.tsx`, `src/app/projects/[projectId]/settings/page.tsx`, `src/app/projects/[projectId]/page.tsx` (kartu ringkasan `existingItems` & badge `projectType`), `src/app/dashboard/page.tsx`, `src/components/projects/ProjectListClient.tsx` (badge & pencarian `projectType`).
- **Verifikasi:** `npx tsc --noEmit`, `npm run lint`, `npm run build` (0 error); `docker compose up -d --build app` + `npx prisma migrate deploy` (`0007` & `0008`); uji Zod (`ZOD_MEP_ITEMS_OK`), `GET /api/health` (`200`), `GET /projects/new` unauth (`307`), dan cek DB `DATA_EKSISTING_MEP`.

---

### Flow 2 / Step 2 — Master Inventaris Alat Kerja & Integrasi DO (Selesai, 0 Error)
- **Skema & Migrasi:**
  - `prisma/schema.prisma`: enum `InventoryCondition` (`GOOD`, `DAMAGED`, `MAINTENANCE`, `LOST`), model `InventoryItem` (`inventory_items`), tambah `INVENTORY` ke `DeliveryItemSource` dan `inventoryItemId` pada `DeliveryItem`.
  - `prisma/migrations/0009_inventory_items/migration.sql`: tabel `inventory_items` (`CHECK (qty >= 0)`), relasi `delivery_items.inventory_item_id`, dan seed `ParamGroup` `KATEGORI_INVENTARIS` (5 kategori awal).
- **Konstanta, Validator & Actions:** `src/lib/constants.ts` (`INVENTORY_CONDITIONS`, `INVENTORY_CONDITION_LABELS`, `DELIVERY_ITEM_SOURCES` + `INVENTORY`), `src/lib/validators/inventory.ts`, `src/lib/validators/deliveries.ts`, `src/app/actions/inventory.ts` (`createInventoryItemAction`, `updateInventoryItemAction`, `toggleInventoryItemStatusAction` guarded `WAREHOUSE_ROLES`), `src/app/actions/deliveries.ts` (resolusi item `INVENTORY`).
- **UI & Navigasi:** `src/app/inventory/page.tsx`, `src/app/inventory/loading.tsx`, `src/components/inventory/InventoryPanel.tsx` (list item, qty, kondisi barang, filter kondisi barang, tambah/edit/nonaktif), `src/components/layout/AppShell.tsx`, `src/proxy.ts`, serta integrasi tombol `+ Alat Inventaris` pada `src/app/projects/[projectId]/materials/page.tsx` & `src/components/materials/ProjectMaterialsPanel.tsx`.
- **Verifikasi:** `npx tsc --noEmit`, `npm run lint`, `npm run build` (0 error, 29 routes); `docker compose up -d --build app` + `npx prisma migrate deploy` (`0009_inventory_items`); uji Zod (`ZOD_INVENTORY_OK`), `GET /api/health` (`200`), `GET /inventory` unauth (`307`), dan cek DB `KATEGORI_INVENTARIS`.

---

### Flow 3 / Step 3 — Preparing Material (Material List PM & Propose SPV) (Selesai, 0 Error)
- **Skema & Migrasi:**
  - `prisma/schema.prisma`: enum `MaterialOrderStatus`, `MaterialRequestType`, `MaterialRequestStatus`, model `ProjectMaterialSpec` (`project_material_specs`) dan `ProjectMaterialRequest` (`project_material_requests`).
  - `prisma/migrations/0010_preparing_material/migration.sql`: tabel `project_material_specs`, `project_material_requests`, dan seed `ParamGroup` `KATEGORI_KEBUTUHAN_MATERIAL` (`Partisi`, `Plafond`, `MEP / Kabel`, `Finishing`, `Alat Kerja`).
- **Konstanta, Validator, Actions & Excel:** `src/lib/constants.ts`, `src/lib/validators/preparing.ts`, `src/app/actions/preparing.ts` (`createMaterialSpecAction`, `updateMaterialSpecStatusAction`, `deleteMaterialSpecAction`, `copyMaterialSpecsAction`, `createMaterialRequestAction`, `updateMaterialRequestStatusAction`, `deleteMaterialRequestAction`), `src/app/api/exports/projects/[projectId]/preparing-template/route.ts`, `src/app/api/imports/preparing/route.ts`.
- **UI & Navigasi:** `src/components/materials/PreparingMaterialPanel.tsx`, `src/app/projects/[projectId]/preparing/page.tsx`, `src/components/projects/ProjectTabs.tsx`, `src/components/layout/AppShell.tsx` (tab & menu **Preparing Material** + pelacakan qty & status DO per item).
- **Verifikasi:** `npx tsc --noEmit`, `npm run lint`, `npm run build` (0 error, 32 routes); `docker compose up -d --build app` + `npx prisma migrate deploy` (`0010_preparing_material`); uji Zod (`ZOD_PREPARING_OK`), `GET /api/health` (`200`), `GET /projects/abc/preparing` unauth (`307`), `POST /api/imports/preparing` unauth (`401`), dan cek DB `KATEGORI_KEBUTUHAN_MATERIAL`.

---

### Flow 4 / Step 4 — Copy Item Production Tracker / Workshop (Selesai, 0 Error)
- **Validator & Action:** `src/lib/validators/workshop.ts` (`copyWorkshopItemsSchema`), `src/app/actions/workshop.ts` (`copyWorkshopItemsAction` — guarded `MANAGER_ROLES` + `requireProjectAccess` pada proyek tujuan & sumber + reset status `SHOP_DRAWING` & `progressPct: 0` + `audit_logs`).
- **UI:** `src/app/projects/[projectId]/workshop/page.tsx` & `src/components/workshop/WorkshopPanel.tsx` (dropdown pilih proyek referensi & tombol **Copy dari Proyek**).
- **Verifikasi:** `npx tsc --noEmit`, `npm run lint`, `npm run build` (0 error, 32 routes); uji Zod (`ZOD_WORKSHOP_COPY_OK`).

---

### Flow 5 / Step 5 — Daftar Khusus Supply by Owner (SBO) (Selesai, 0 Error)
- **Skema & Migrasi:** `prisma/schema.prisma` (tambah `SBO_ITEM` pada `AttachmentEntityType`, model `ProjectSboItem` / `project_sbo_items`), migrasi `prisma/migrations/0011_project_sbo_items/migration.sql`.
- **Konstanta, Validator, Actions & Upload:** `src/lib/constants.ts`, `src/lib/validators/sbo.ts`, `src/app/actions/sbo.ts` (`createSboItemAction`, `updateSboItemAction`, `deleteSboItemAction`), `src/app/api/uploads/route.ts` (verifikasi `SBO_ITEM` milik `projectId`).
- **UI:** `src/components/materials/SboPanel.tsx` & `src/app/projects/[projectId]/materials/page.tsx` (input material SBO oleh PM, No. DO Client, kondisi barang `OK`/`DAMAGED`/`PARTIAL`, dan upload foto bukti DO dari client via `PhotoUploader`).
- **Verifikasi:** `npx tsc --noEmit`, `npm run lint`, `npm run build` (0 error, 32 routes); `docker compose up -d --build app` + `npx prisma migrate deploy` (`0011_project_sbo_items`); uji Zod (`ZOD_SBO_OK`), `GET /api/health` (`200`), `GET /projects/abc/materials` unauth (`307`), dan cek skema tabel `project_sbo_items`.

---

### Penyesuaian Format Excel Material Specification PT. ALL INTERIOR (Selesai, 0 Error)
- **Skema & Migrasi:** `prisma/schema.prisma` (`ProjectMaterialSpec` + `brand`, `code`, `locationArea`, `supplier`, `pic`, `price`, `sampleStatus`), migrasi `prisma/migrations/0012_material_spec_excel_fields/migration.sql`.
- **Import & Template Excel:** `src/app/api/imports/preparing/route.ts` (auto-detect baris header `Description` & `Category` pada sheet `Material Specification`, parsing angka bertanda `*`/koma, serta fallback ke template 6 kolom), `src/app/api/exports/projects/[projectId]/preparing-template/route.ts`.
- **Validator, Actions & UI:** `src/lib/validators/preparing.ts`, `src/app/actions/preparing.ts` (`createMaterialSpecAction` & `copyMaterialSpecsAction`), `src/app/projects/[projectId]/preparing/page.tsx`, `src/components/materials/PreparingMaterialPanel.tsx` (tabel lengkap + pencarian & filter `Category`).
- **Verifikasi:** `npx tsc --noEmit`, `npm run lint`, `npm run build` (0 error, 32 routes); `docker compose up -d --build app` + `npx prisma migrate deploy` (`0012_material_spec_excel_fields`); uji Zod (`ZOD_MATERIAL_SPEC_EXCEL_OK`), `GET /api/health` (`200`), dan cek skema `project_material_specs`.

---

### Ekstraksi & Simpan Gambar Material List dari Excel (Selesai, 0 Error)
- **Skema & Migrasi:** `prisma/schema.prisma` (tambah `MATERIAL_SPEC` pada `AttachmentEntityType`), migrasi `prisma/migrations/0013_material_spec_images/migration.sql`.
- **Shared Helper & API:** `src/lib/image-storage.ts` (`processAndSaveWebpImage` dengan `sharp` -> auto-rotate, resize max 1600px, WebP, UUID, path-safe), `src/app/api/uploads/route.ts` (support `MATERIAL_SPEC`), `src/app/api/imports/preparing/route.ts` (ekstrak gambar tertanam per baris `sheet.getImages()` & simpan sebagai `Attachment` `MATERIAL_SPEC` `SAMPLE`).
- **UI:** `src/app/projects/[projectId]/preparing/page.tsx` & `src/components/materials/PreparingMaterialPanel.tsx` (kolom **Gambar** dengan pratinjau thumbnail `/api/files/[id]` + tombol `+ Foto` untuk PM).
- **Verifikasi:** `npx tsc --noEmit`, `npm run lint`, `npm run build` (0 error, 32 routes); `docker compose up -d --build app` + `npx prisma migrate deploy` (`0013_material_spec_images`); uji ekstrak gambar Excel -> WebP (`EXCEL_IMAGE_EXTRACT_OK`), `GET /api/health` (`200`), dan cek enum `AttachmentEntityType` di PostgreSQL.

---

### Shared Pagination, Image Preview Modal & Perapihan Tabel (Selesai, 0 Error)
- **Shared Components:** `src/components/shared/Pagination.tsx` (`Pagination` + `paginateItems`, opsi `10/25/50/100` per halaman), `src/components/shared/ImagePreviewModal.tsx` (pratinjau foto besar dalam `Modal` `3xl`).
- **Perapihan Tabel & Integrasi:**
  - `src/components/materials/PreparingMaterialPanel.tsx`: `table-fixed` dengan 7 kolom proporsional (`Foto`, `Item & Spesifikasi`, `Location / Area`, `Supplier & PIC`, `Qty & Harga`, `Sample & Order`, `Aksi`), klik foto membuka `ImagePreviewModal`, plus `Pagination`.
  - `src/components/inventory/InventoryPanel.tsx`, `src/components/catalog/MaterialCatalogPanel.tsx`, `src/components/workshop/WorkshopPanel.tsx`: integrasi `Pagination`.
- **Verifikasi:** `npx tsc --noEmit`, `npm run lint`, `npm run build` (0 error, 32 routes); `docker compose up -d --build app`; uji `paginateItems` (`PAGINATION_HELPER_OK`) & `GET /api/health` (`200`).

---

### Master Template Time Schedule Standar & Kolom No di Semua Tabel (Selesai, 0 Error)
- **Master Schedule:** `src/lib/standard-schedule.ts` (`STANDARD_SCHEDULE_ITEMS` 44 item sesuai PDF *TIME SCHEDULE STANDAR* PT. ALL INTERIOR: `PREPARATION WORKS`, `INTERIOR & SHOPFRONT WORKS`, `BUILT-IN FURNITURE`, `LOOSE FURNITURE`, `MEP WORKS`, `CLOSING & OPENING`, beserta `buildStandardScheduleForProject`).
- **Template & Import:** `src/app/api/exports/projects/[projectId]/template/route.ts` (pre-fill 44 item standar), `src/app/api/imports/boq/route.ts` (mendukung template resmi & export MS Project `Mon 16/11/26` + `Predecessors`), `src/app/projects/[projectId]/import/page.tsx`, `src/components/tasks/ProjectImportPanel.tsx` (tombol 1-klik **Muat Time Schedule Standar** + `Pagination` + kolom `No`).
- **Kolom `No` di Semua Tabel:** `PreparingMaterialPanel.tsx`, `InventoryPanel.tsx`, `MaterialCatalogPanel.tsx`, `WorkshopPanel.tsx`, `ProjectMaterialsPanel.tsx`, `ProjectTasksPanel.tsx`, `ProjectTrackerPanel.tsx`, `UserManagementPanel.tsx`.
- **Verifikasi:** `npx tsc --noEmit`, `npm run lint`, `npm run build` (0 error, 32 routes); `docker compose up -d --build app`; uji `buildStandardScheduleForProject` (`STANDARD_SCHEDULE_OK`) & `GET /api/health` (`200`).

---

### Upload Langsung PDF Time Schedule MS Project (Selesai, 0 Error)
- **Dependency & Konfigurasi:** `package.json` (`pdf-parse@1.1.1`), `next.config.ts` (`serverExternalPackages: ['sharp', 'pdf-parse']`), `src/types/pdf-parse.d.ts`.
- **Parser & UI:** `src/app/api/imports/boq/route.ts` (deteksi `.pdf`, ekstrak teks via `pdf-parse`, tangani baris judul yang terbungkus ke baris berikutnya, kelompokkan kategori `WORKS`/`FURNITURE`/`CLOSING & OPENING`, simpan `Predecessor` & durasi), `src/components/tasks/ProjectImportPanel.tsx` (`accept=".xlsx,.pdf"`).
- **Verifikasi:** `npx tsc --noEmit`, `npm run lint`, `npm run build` (0 error, 32 routes); `docker compose up -d --build app`; uji parser PDF (`PDF_SCHEDULE_PARSER_OK`) & `GET /api/health` (`200`).


---

### Menu Reset Password Mandiri Setelah Login (Selesai, 0 Error)
- **Validator & Server Action:** `src/lib/validators/auth.ts` (`changeOwnPasswordSchema` — validasi password saat ini, minimal 8 karakter, konfirmasi cocok, serta tidak sama dengan password lama) dan `src/app/actions/auth.ts` (`changeOwnPasswordAction` dengan `requireAuth()`, verifikasi `bcrypt.compare`, update `passwordHash` dalam `db.$transaction`, serta catat `AuditLog` `SELF_RESET_PASSWORD`).
- **UI & Navigasi:** `src/components/auth/ChangePasswordModal.tsx` (modal berbasis `Modal` dengan toggle lihat/sembunyikan password, error inline, & feedback sukses) dan `src/components/layout/AppShell.tsx` (tombol **Ganti Password** di footer sidebar & topbar untuk semua role di desktop maupun mobile `375px`).
- **Verifikasi:** `npx tsc --noEmit`, `npm run lint` (0 error), `npm run build` (0 error, 35 routes); `docker compose up -d --build app`; uji end-to-end di browser `http://localhost:3000` (login Supervisor, uji error password saat ini salah, uji sukses ubah password, logout & login dengan password baru, kembalikan ke `AllInterior2026!`, dan cek viewport mobile `375px` tanpa overflow).


---

### Perbaikan Mode Mobile (Slide-Over Sidebar Drawer) & Audit UI/UX `375px` (Selesai, 0 Error)
- **Komponen:** `src/components/layout/AppShell.tsx` — menambahkan tombol hamburger (`Menu` icon, `md:hidden`) pada topbar untuk semua role serta *slide-over* sidebar drawer (`fixed inset-0 z-50 md:hidden`) yang menampilkan seluruh `mainLinks`, `Menu Proyek`, `Perusahaan`, profil user, **Ganti Password**, dan **Keluar**, dengan penutupan via tombol `X`, backdrop, atau `Escape`.
- **Verifikasi:** `npx tsc --noEmit`, `npm run lint` (0 error), `npm run build` (0 error); `docker compose up -d --build app`; uji browser mobile `375x812` untuk role `PM` & `SUPERVISOR` pada `/dashboard`, `Overview`, `Propose Kebutuhan` (+ modal `+ Ajukan Kebutuhan`), `Jadwal Pengiriman` (+ modal `+ Buat Jadwal Pengiriman`), `Material by Owner` (+ modal `+ Tambah Item SBO`), `Produksi Workshop`, `Dokumentasi`, dan `Log Aktivitas` — bebas horizontal overflow dan modal input tidak terpotong maupun tertutup bottom navigation.
