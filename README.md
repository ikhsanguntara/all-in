# All Interior Ops

Aplikasi web internal manajemen proyek **Retail Mall Fit-Out**, gudang material, surat jalan, dan dokumentasi progres lapangan.

## Persiapan Environment

Salin `.env.example` menjadi `.env` dan isi seluruh nilai yang dibutuhkan (termasuk `SESSION_SECRET` minimal 32 karakter dan kredensial `OWNER_*` untuk seed awal):

```bash
cp .env.example .env
```

## Menjalankan Secara Lokal

1. Pastikan PostgreSQL 16 berjalan dan `DATABASE_URL` di `.env` valid.
2. Jalankan migrasi dan generate Prisma Client:
   ```bash
   npx prisma migrate deploy
   npx prisma generate
   ```
3. Bootstrap akun `OWNER` awal (hanya membuat 1 akun `OWNER` dari env):
   ```bash
   npm run db:seed
   ```
4. Jalankan server development:
   ```bash
   npm run dev
   ```
5. Cek endpoint kesehatan: `GET http://localhost:3000/api/health`.

## Menjalankan dengan Docker / NAS

```bash
docker compose up -d --build
```

Untuk menjalankan migrasi dan seed awal di container:

```bash
docker compose exec app npx prisma migrate deploy
docker compose exec app npm run db:seed
```
