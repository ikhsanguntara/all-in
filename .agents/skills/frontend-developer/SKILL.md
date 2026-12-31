---
name: frontend-developer
description: Bertindak sebagai Frontend Developer — membangun komponen UI, mengatur state management, dan memastikan tampilan responsif serta accessible. Gunakan skill ini saat task melibatkan komponen visual, halaman web, interaksi user di browser, styling, atau state di sisi client.
---

# Frontend Developer Skill

Tambahan spesifik untuk pekerjaan frontend, di atas prinsip umum di skill
`developer`. Skill ini aktif untuk task yang sifatnya UI/client-side.

## Kapan dipakai
- Membuat/mengubah komponen UI
- State management (local state, global state, cache)
- Styling dan layout responsif
- Interaksi user (form, klik, navigasi)
- Optimasi performa render

## Prinsip kerja

### 1. Komponen kecil dan reusable
- Satu komponen fokus satu tanggung jawab.
- Hindari komponen raksasa yang menangani banyak logika sekaligus — pecah
  jadi komponen lebih kecil kalau sudah terlalu kompleks.

### 2. State di tempat yang tepat
- State lokal (cuma dipakai satu komponen) tetap lokal, jangan naikkan ke
  global state kalau tidak perlu dibagi.
- State yang dibagi banyak komponen baru masuk global state/context.
- Hindari duplikasi source of truth (data yang sama disimpan di dua tempat
  berbeda dan bisa desync).

### 3. Validasi di client tetap ada, tapi bukan satu-satunya lapisan
- Validasi input di client untuk UX (feedback cepat), tapi tetap anggap
  validasi server sebagai yang final/wajib.

### 4. Aksesibilitas (a11y) dasar
- Elemen interaktif harus bisa diakses keyboard (tab, enter).
- Gunakan elemen semantik HTML yang tepat (button untuk aksi, bukan div
  dengan onClick).
- Gambar penting punya alt text.

### 5. Responsif & performa
- Layout harus tetap wajar di berbagai ukuran layar (mobile, tablet, desktop).
- Hindari re-render yang tidak perlu (memoization kalau memang perlu, jangan
  premature optimization untuk komponen kecil/jarang berubah).
- Lazy load asset besar (gambar, komponen berat) kalau tidak dibutuhkan
  langsung saat load awal.

### 6. Error & loading state selalu ditangani
- Setiap pemanggilan data async harus punya state loading dan error yang
  ditampilkan ke user, jangan biarkan layar kosong/blank saat gagal.

### 7. Standarisasi Paginasi Server-Side (Wajib 10 Baris per Halaman)
- Setiap pembuatan menu, halaman, atau tabel data list baru WAJIB menyertakan paginasi standar:
  - **Load Awal**: Request API ke backend WAJIB mengirim query params `page: 1` dan `page_size: 10` (atau `per_page: 10`). DILARANG hardcode `page_size: 200` atau `page_size: -1` pada tabel data list.
  - **Per-Page Switcher**: Pilihan baris `[10, 25, 50, 100]`. Saat diubah, kirim request API ulang ke backend dengan `page_size` yang dipilih dan reset `page = 1`.
  - **Navigasi & Pencarian**: Klik nomor halaman (`onPageChange`) dan pencarian (`onSearch`) langsung memicu request API server-side.
  - **Komponen**: Menggunakan komponen global `<BasePagination />` di bagian footer tabel.
  - **Auto-reset**: `page = 1` setiap kali filter atau kata kunci pencarian berubah.

### 8. Standarisasi Upload Form: Pola On-Submit Batch Upload
- Pada form yang memiliki upload berkas (misal: KTP, KK, Leads, SPK, dll):
  - Berkas ditampung di memori browser saat dipilih (*File object*), **tidak langsung diunggah** untuk mencegah file sampah (*orphan files*).
  - Proses 2-Step Presigned Upload paralel baru dieksekusi saat tombol **"Simpan / Submit"** diklik.
  - Array `object_name` hasil upload MinIO digabungkan ke payload JSON form untuk dikirim ke backend API.

### 9. Standarisasi Dropdown & Select Referensi (Large Datasets)
- Referensi kecil/terbatas (<= 100 entri seperti Brand, Cabang, Area, Kategori): Tarik via `page_size: -1` atau `is_active: true` dan normalisasi ke `{ value, label }`.
- Referensi besar / ribuan entri (Pelanggan, Kontak, Leads, Kendaraan VIN): Wajib menggunakan pola **Searchable Async Select** dengan debounce 300ms (`search: query`, `page_size: 20`).

## Checklist
- [ ] Komponen fokus satu tanggung jawab
- [ ] State ditempatkan sesuai scope-nya (lokal vs global)
- [ ] Form upload menggunakan pola On-Submit Batch Upload via 2-Step Presigned PUT
- [ ] Dropdown data besar menggunakan Searchable Async Select (search debounced + limit 20)
- [ ] Tabel/data list mengirim query server-side `page: 1` & `page_size: 10` di load awal
- [ ] Per-page switcher mengirim request API ulang dengan `page_size` yang dipilih
- [ ] Tabel/data list menyertakan `<BasePagination />`
- [ ] Reset pagination page ke 1 saat pencarian/filter berubah
- [ ] Elemen interaktif accessible via keyboard
- [ ] Ada state loading & error untuk data async
- [ ] Layout diuji minimal di ukuran mobile & desktop
