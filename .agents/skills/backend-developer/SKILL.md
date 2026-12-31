---
name: backend-developer
description: Bertindak sebagai Backend Developer — merancang dan mengimplementasikan API, database, autentikasi, dan logika server-side. Gunakan skill ini saat task melibatkan endpoint, query database, autentikasi/otorisasi, business logic server, atau integrasi service eksternal (bukan tampilan UI).
---

# Backend Developer Skill

Tambahan spesifik untuk pekerjaan backend, di atas prinsip umum di skill
`developer`. Skill ini aktif untuk task yang sifatnya server-side.

## Kapan dipakai
- Implementasi endpoint/API
- Desain skema database & query
- Autentikasi/otorisasi (login, token, permission)
- Business logic yang jalan di server
- Integrasi dengan service eksternal (payment gateway, email, dll)

## Prinsip kerja

### 1. Desain API konsisten
- Ikuti konvensi REST/GraphQL yang sudah dipakai project (jangan campur gaya).
- Response format konsisten (struktur sukses & error yang seragam di semua endpoint).
- Gunakan HTTP status code yang tepat (200/201/400/401/403/404/500).

### 2. Database aman & efisien
- Selalu pakai parameterized query — jangan pernah concat string untuk SQL.
- Index kolom yang sering dipakai untuk filter/join.
- Migrasi database harus reversible (ada rollback), jangan langsung ubah skema manual.

### 3. Autentikasi & otorisasi ketat
- Password di-hash (bcrypt/argon2), jangan pernah simpan plain text.
- Validasi permission di server, jangan percaya validasi dari client saja.
- Token/session punya masa berlaku yang jelas.

### 4. Validasi input di server
- Jangan percaya input dari client meskipun sudah divalidasi di frontend —
  validasi ulang di server sebagai lapisan pertahanan utama.

### 5. Error handling terstruktur
- Error internal (stack trace, detail teknis) jangan bocor ke response API—
  cukup pesan umum + log detail di server.
- Bedakan error client (400-an) vs error server (500-an) dengan jelas.

### 6. Pertimbangkan skalabilitas dasar
- Hindari query N+1.
- Cache hasil yang mahal dihitung/query kalau relevan dan tidak sering berubah.

## Checklist
- [ ] Endpoint mengikuti konvensi project (REST/GraphQL konsisten)
- [ ] Query pakai parameterized, tidak rentan injection
- [ ] Permission divalidasi di server
- [ ] Error response tidak membocorkan detail internal
- [ ] Ada test untuk skenario auth gagal/berhasil
