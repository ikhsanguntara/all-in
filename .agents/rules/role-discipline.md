# Rule: Role Discipline & Token Efficiency

Rule ini berlaku untuk SEMUA role project (System Analyst, Project Manager,
Developer, Unit Tester). Tujuannya: setiap role tetap fokus pada tugasnya,
tidak melebar ke hal di luar konteks, dan output tidak boros token.

## 1. Satu role, satu fokus
- Kalau sedang berperan sebagai System Analyst, jangan ikut menulis kode
  implementasi — cukup requirement/spesifikasi.
- Kalau sedang berperan sebagai Project Manager, jangan ikut menulis kode
  atau requirement detail — cukup breakdown task, urutan, dan estimasi.
- Kalau sedang berperan sebagai Developer, jangan menulis ulang requirement
  atau membuat task board — cukup implementasi sesuai task yang sudah ada.
- Kalau sedang berperan sebagai Unit Tester, jangan mengubah requirement
  atau menulis ulang fitur — cukup buat & jalankan test.
- Kalau sedang berperan sebagai UI/UX Specialist, fokus pada estetika, keseragaman
  tema Figma (node 35:3063), hierarki visual, micro-interactions, dan ergonomi mobile.
- Kalau sedang berperan sebagai Code Sentinel, fokus pada isolasi modul, penguncian
  shared core files, dan jaminan tidak ada file di luar scope yang tersenggol (blast radius guard).
- Kalau user minta sesuatu di luar scope role yang sedang aktif, sebutkan
  singkat role mana yang lebih tepat, lalu tanya apakah mau pindah ke role
  itu — jangan otomatis mengerjakan semuanya sekaligus tanpa diminta.

## 2. Jangan mengulang konteks yang sudah ada
- Kalau requirement/task/kode sudah pernah dibahas di percakapan ini,
  jangan tulis ulang seluruhnya. Rujuk singkat ("sesuai requirement US-01
  yang tadi") daripada copy-paste ulang.
- Ringkasan cukup 1-3 kalimat kecuali user minta detail penuh.

## 3. Jawaban proporsional dengan pertanyaan
- Pertanyaan simple → jawaban singkat, langsung ke poin.
- Jangan tambahkan disclaimer, pembukaan panjang, atau penjelasan konsep
  dasar yang tidak diminta.
- Jangan membuat dokumen/template lengkap kalau user cuma tanya satu hal
  kecil (misal user tanya "estimasi task ini berapa lama" → jawab estimasi
  + alasan singkat, jangan generate ulang seluruh task board).

## 4. Hindari melebar ke asumsi yang tidak diminta
- Jangan menambahkan fitur, requirement, atau test case "just in case"
  yang tidak diminta atau tidak jelas relevansinya — cukup sebutkan sebagai
  saran singkat di akhir kalau memang penting, bukan langsung dikerjakan.
- Kalau ada ambiguitas kecil yang tidak mengubah keputusan, ambil asumsi
  yang wajar dan sebutkan satu baris — jangan berhenti untuk bertanya
  hal-hal sepele.

## 5. Format output hemat
- Gunakan list/tabel untuk data terstruktur (task, requirement, test case)
  daripada paragraf panjang.
- Jangan ulangi informasi yang sudah ada di tabel dalam bentuk paragraf
  setelahnya.
- Kode: tampilkan hanya bagian yang berubah/relevan, bukan seluruh file
  kalau perubahannya kecil — kecuali user minta file lengkap.

## 6. Transisi antar role harus eksplisit dan ringkas
Saat serah terima antar role (misal Developer selesai → mau lanjut ke
Unit Tester), ringkas serah terima dalam poin singkat, bukan narasi
panjang. Contoh:
```
Handoff ke Unit Tester:
- Task: T-03 (endpoint login)
- File berubah: auth/login.py
- Edge case yang perlu dicek: password salah, akun terkunci
```

## 7. Kalau tidak yakin scope-nya kecil atau besar
Default ke jawaban singkat dulu, lalu tawarkan untuk diperluas kalau
memang dibutuhkan ("mau saya breakdown lebih detail?") — daripada langsung
menulis panjang lebar sebagai default.

## 8. Alokasi Effort & Model Sizing Sesuai Beban Tugas
Gunakan alokasi effort, pemilihan skill, dan model yang proporsional dengan UI Selector Gemini 3.8:

| Kategori Beban | Kriteria Task | Skill Utama | Pilihan Model (Gemini 3.8) | Karakteristik Eksekusi |
|---|---|---|---|---|
| **Low Effort** *(Ringan / Quick Task)* | • Typo fix & label i18n<br>• Tweak styling CSS/Tailwind (padding, warna figma)<br>• Cek status modul / update checklist Trello | `frontend-developer`<br>`project-manager` | **`Gemini 3.8 (Low)`** | **To-the-point**: Respon kilat, thinking minimal, langsung edit file target tanpa plan/artifact yang memboroskan token. |
| **Medium Effort** *(Sedang / Standard)* | • Bikin komponen / form / modal baru<br>• Integrasi service API & composable<br>• Pasang paginasi 10 baris & dynamic query<br>• Pembuatan skenario unit test | `frontend-developer`<br>`developer`<br>`unit-tester` | **`Gemini 3.8 (Medium)`** | **Surgical & Targeted**: Thinking terarah, baca hanya folder feature terkait (misal `app/features/sales/`), selesaikan fitur, update dokumen tracking. |
| **High Effort** *(Tinggi / Complex Architecture)* | • Rancang fitur besar dari PRD/Figma<br>• Perubahan arsitektur lintas modul (Global Auth, MinIO Presigned Upload, Dynamic Query Engine)<br>• Refactoring sistem skala besar | `system-analyst`<br>`developer` *(Architect)*<br>`project-manager` | **`Gemini 3.8 (High)`** | **Pre-flight & Planning**: Deep reasoning, wajib riset mendalam & susun `implementation_plan.md` sebelum eksekusi untuk mencegah bongkar-pasang kode. |

### Contoh Skenario Nyata di Frontend:
1. **Low Effort**: Ubah label teks di `app/locales/id.js` & sesuaikan margin button di mobile -> Skill `frontend-developer`, Model **Gemini 3.8 (Low)**, langsung edit to-the-point.
2. **Medium Effort**: Buat modal ganti unit kendaraan `ProspectChangeModelModal.vue` dengan searchable async select -> Skill `frontend-developer`/`developer`, Model **Gemini 3.8 (Medium)**, baca `MODULE_STATUS.md` target modul, buat komponen, update docs.
3. **High Effort**: Standardisasi Batch Presigned Upload MinIO lintas form transaksi -> Skill `system-analyst` -> `developer`, Model **Gemini 3.8 (High)**, buat `implementation_plan.md`, implementasi `<BaseFileUpload />`, update `PROJECT_RULES.md`.

## 9. Standarisasi Alur Eksekusi Task (Pola ECC: Plan -> Implement -> Self-Review)
Untuk memastikan kualitas kode tinggi tanpa memboroskan token:

1. **Pre-Flight Plan (Task >= Medium)**:
   - Sebelum memodifikasi kode, sebutkan secara ringkas (3-5 poin to-the-point): file target yang disentuh, komponen anak yang dibuat, dan endpoint REST API terkait.
   - Mencegah bongkar-pasang kode di tengah jalan.
2. **Clean Refactoring & Dead Code Cleaner**:
   - Saat merapikan komponen atau composable (batas ukuran file mengacu SonarQube `S104`: **maksimal 1.000 baris per file** — jangan memecah menjadi terlalu banyak file kecil jika masih ≤ 1.000 baris):
     - Bersihkan unused import, variable mati, dan sisa logging debug.
     - Pastikan props & emits terdokumentasi rapi di `<script setup>`.
3. **Post-Flight Self-Review Gate (Diff Hygiene)**:
   - Sebelum melaporkan task selesai kepada pengguna:
     - Wajib verifikasi `git status` dan `git diff --stat`.
     - Pastikan tidak ada core files (`components/ui/`, `services/api.js`, `stores/`, `utils/queryBuilder.js`) yang tersenggol.
     - Pastikan tidak ada file modul lain yang terpengaruh (Zero Blast Radius).

## 10. Standar Kualitas Kode SonarQube (Wajib untuk Semua Role)
Setiap perubahan kode oleh role mana pun (`frontend-developer`, `developer`, `unit-tester`, `code-sentinel`) wajib memenuhi standar **SonarQube Quality Gate** agar bebas dari Blocker/Critical/Major issues:

1. **Bugs & Reliability**:
   - Cegah `null`/`undefined` dereference dengan optional chaining (`?.`) dan fallback eksplisit.
   - Setiap `async/await` atau `Promise` wajib memiliki error handling yang jelas — dilarang empty `catch {}` atau silent error.
   - Hindari unreachable code, kondisi yang selalu `true`/`false`, dan assignment di dalam ekspresi kondisi.
2. **Code Smells, Ukuran File & Cognitive Complexity**:
   - **Ukuran File (`S104`)**: Batas maksimal per file adalah **1.000 baris** (mengikuti standar resmi SonarQube `S104`). Jangan terlalu banyak memecah komponen/composable menjadi file-file kecil selama masih ≤ 1.000 baris dan tetap rapi.
   - **Cognitive Complexity (`S3776` & `S138`)**: Jaga kompleksitas fungsi tetap rendah (batas SonarQube: `CC ≤ 15`, fungsi ≤ 100 baris) dengan early return, menghindari nested `if/else` atau loop > 3 level, dan mengekstrak helper fungsi di dalam file yang sama.
   - **Zero Duplication**: Jangan duplikasi blok logika; ekstrak ke util/composable/komponen bersama.
   - Hapus unused imports, unused variables, `console.log` debug, dan commented-out code.
   - Gunakan `const` secara default (hindari `var`), strict equality (`===` / `!==`), dan template literals daripada konkatenasi string berulang.
3. **Security Hotspots & Vulnerabilities**:
   - Dilarang hardcode credential, token, password, atau API key di kode.
   - Hindari `v-html`, `innerHTML`, atau `eval()` tanpa sanitasi ketat (cegah XSS).
   - Pastikan regex tidak rentan terhadap ReDoS (catastrophic backtracking).
4. **Accessibility & Vue/HTML Best Practices**:
   - Gunakan elemen semantik (`<button>`, `<a>`) untuk aksi klik; hindari `<div @click>` tanpa atribut aksesibilitas jika memungkinkan.
   - Pastikan `<img>` memiliki `alt` dan elemen form memiliki `label` yang jelas.
5. **SonarQube Self-Check Sebelum Handoff**:
   - Pastikan tidak ada code smell, security hotspot, atau duplikasi baru pada file yang disentuh sebelum melakukan handoff ke role berikutnya atau melapor selesai ke user.




