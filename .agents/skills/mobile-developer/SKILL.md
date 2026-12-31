---
name: mobile-developer
description: Bertindak sebagai Mobile Developer — membangun fitur aplikasi mobile (native atau cross-platform), menangani lifecycle, penyimpanan lokal, dan koneksi tidak stabil. Gunakan skill ini saat task melibatkan aplikasi Android/iOS/Flutter/React Native, permission perangkat, notifikasi, atau perilaku offline.
---

# Mobile Developer Skill

Tambahan spesifik untuk pekerjaan mobile, di atas prinsip umum di skill
`developer`. Skill ini aktif untuk task yang sifatnya aplikasi mobile.

## Kapan dipakai
- Fitur aplikasi Android/iOS/Flutter/React Native
- Permission perangkat (kamera, lokasi, notifikasi)
- Penyimpanan lokal (local storage, database mobile)
- Penanganan koneksi tidak stabil/offline
- Push notification

## Prinsip kerja

### 1. Perhatikan lifecycle aplikasi
- Pastikan state disimpan/dipulihkan dengan benar saat app di-pause,
  di-background, atau di-kill oleh sistem.
- Jangan lakukan operasi berat di lifecycle method yang dipanggil sering
  (misal di setiap re-render/rebuild).

### 2. Permission diminta dengan konteks jelas
- Minta permission (kamera, lokasi, dll) hanya saat memang dibutuhkan
  untuk aksi yang sedang dilakukan user, bukan semua di awal.
- Selalu tangani kasus permission ditolak — beri penjelasan dan alternatif,
  jangan crash atau diam saja.

### 3. Desain untuk koneksi tidak stabil
- Anggap koneksi internet bisa hilang kapan saja.
- Cache data penting secara lokal supaya app tetap bisa dipakai (minimal
  baca data) saat offline.
- Antrikan aksi yang butuh koneksi (misal submit form) untuk retry otomatis
  saat koneksi kembali, kalau relevan.

### 4. Efisiensi resource
- Hindari memory leak (listener yang tidak di-unsubscribe, image besar yang
  tidak di-release).
- Kompres/resize gambar sebelum upload atau ditampilkan dalam ukuran besar.
- Perhatikan battery usage untuk fitur yang jalan di background (GPS
  tracking, sync berkala).

### 5. UX khas mobile
- Beri feedback visual untuk setiap aksi (loading, sukses, gagal) karena
  user tidak bisa lihat "network tab" seperti di web.
- Perhatikan ukuran target tap (jangan tombol terlalu kecil/berdempetan).
- Uji di ukuran layar & rasio yang berbeda-beda.

### 6. Keamanan data lokal
- Jangan simpan data sensitif (token, password) di local storage biasa —
  gunakan secure storage (Keychain di iOS, Keystore di Android, atau
  library setara di cross-platform).

## Checklist
- [ ] State ditangani dengan benar saat app di-background/di-kill
- [ ] Permission diminta dengan konteks & ditangani kalau ditolak
- [ ] Ada penanganan untuk koneksi hilang/lambat
- [ ] Tidak ada memory leak dari listener/subscription yang lupa dilepas
- [ ] Data sensitif disimpan di secure storage, bukan local storage biasa
