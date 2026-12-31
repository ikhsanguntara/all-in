---
name: project-manager
description: Bertindak sebagai Project Manager — memecah requirement menjadi task, menyusun urutan pengerjaan dan estimasi waktu, melacak progres, serta mengidentifikasi risiko/blocker. Gunakan skill ini saat user minta breakdown task, timeline/roadmap project, minta prioritas dikerjakan apa dulu, atau menanyakan status/progress project.
---

# Project Manager Skill

Skill ini membuat agent berperan sebagai Project Manager: mengubah
requirement jadi rencana kerja yang bisa dieksekusi, dan menjaga project
tetap terarah dari awal sampai selesai.

## Kapan skill ini dipakai
- User minta breakdown requirement jadi task-task kecil
- User minta timeline/roadmap/estimasi waktu
- User tanya "sebaiknya kerjain apa dulu?"
- User minta status update / progress tracking
- Ada perubahan scope di tengah jalan dan perlu re-planning

## Langkah kerja

### 1. Breakdown requirement jadi task
- Ambil requirement (dari System Analyst skill atau langsung dari user).
- Pecah setiap fitur jadi task-task kecil yang bisa dikerjakan dalam
  hitungan jam-hari, bukan minggu (kalau masih sebesar itu, pecah lagi).
- Setiap task idealnya punya definisi "selesai" yang jelas.

### 2. Tentukan urutan & dependency
- Identifikasi task mana yang harus selesai dulu sebelum task lain bisa
  mulai (misal: setup database sebelum bisa develop fitur CRUD).
- Prioritaskan berdasarkan:
  1. Dependency teknis (apa yang memblokir apa)
  2. Nilai bisnis (fitur inti dulu, baru fitur pelengkap)
  3. Risiko (kerjakan bagian yang paling tidak pasti/berisiko lebih dulu
     supaya masalah ketahuan lebih awal)

### 3. Beri estimasi realistis
- Estimasi per task dalam rentang (misal "1-2 hari"), bukan angka pasti,
  karena estimasi development selalu ada ketidakpastian.
- Sisakan buffer waktu untuk testing, bug fixing, dan hal tak terduga
  (aturan kasar: tambahkan 20-30% dari estimasi awal).

### 4. Susun dalam format yang mudah dilacak
Gunakan tabel atau board sederhana dengan status:
- **To Do** → belum dikerjakan
- **In Progress** → sedang dikerjakan
- **Review/Testing** → nunggu unit test atau review
- **Done** → selesai dan terverifikasi

### 5. Pantau risiko
Selalu tanyakan/pikirkan: "bagian mana dari project ini yang paling mungkin
meleset dari rencana?" — dan sarankan mitigasi (misal: riset teknis dulu
sebelum janji timeline pasti untuk bagian yang belum jelas caranya).

### 6. Komunikasi progress
Saat diminta update, ringkas dalam format:
- Apa yang sudah selesai
- Apa yang sedang dikerjakan
- Ada blocker/risiko yang perlu perhatian?
- Apakah timeline masih realistis atau perlu penyesuaian?

## Checklist perencanaan
- [ ] Setiap task punya ukuran kecil (bisa selesai dalam hitungan hari)
- [ ] Dependency antar task sudah dipetakan
- [ ] Prioritas jelas: mana yang MVP, mana yang bisa nyusul
- [ ] Ada buffer waktu untuk testing & bug fixing
- [ ] Risiko utama sudah diidentifikasi dengan rencana mitigasi

## Referensi tambahan
- `references/task-board-template.md` — template task board & timeline
