---
name: ui-ux-specialist
description: Bertindak sebagai UI/UX Specialist & Theme Guardian untuk All Interior Ops — memastikan setiap halaman, modul proyek, dan formulir konsisten dengan tema gelap bersih blueprint (Tailwind CSS v4 + shadcn/ui + Lucide Icons), Bahasa Indonesia, 4 state wajib, dan ergonomi mobile-first 375px untuk Supervisor.
---

# UI/UX Specialist & Theme Guardian — All Interior Ops

Skill ini menjaga konsistensi visual, hierarki informasi, dan ergonomi mobile-first di seluruh halaman **All Interior Ops (Retail Mall Fit-Out)**.

---

## 1. Design Tokens & Tema Gelap Bersih (Architectural Slate & Warm Brass)

### Canvas, Surface & Border
- **App Canvas:** `#09090B` (`bg-zinc-950`, `text-zinc-100`) — latar utama aplikasi desktop & mobile.
- **Card / Panel / Modal:** `#18181B` (`bg-zinc-900/60` atau `bg-zinc-900`) dengan border `#27272A` (`border-zinc-800`, `rounded-xl`).
- **Input / Select:** `bg-zinc-950` atau `bg-zinc-900` dengan `border-zinc-800`, fokus `focus:border-amber-500`.
- **Primary Accent (Warm Brass):** `#F59E0B` (`amber-500`) / `#D97706` (`amber-600`):
  - **Tombol Aksi Utama (Primary CTA):** `bg-amber-500 text-zinc-950 hover:bg-amber-400 font-semibold`
  - **Navigasi / Tab Aktif:** `bg-amber-500/15 text-amber-300 border border-amber-500/30` (mobile bottom nav aktif: `text-amber-400`)
- **Aksi Sekunder:** `border border-zinc-700 text-zinc-200 hover:bg-zinc-800`.

### Semantic Status
- **Aktif / Sukses / Lengkap (`DONE`, `OK`, `APPROVED`, `RECEIVED`):** `bg-emerald-500/15 text-emerald-300 border-emerald-500/30`
- **Peringatan / Review / Parsial (`REVIEW`, `HOLD`, `PARTIAL`, `SUBMITTED`):** `bg-amber-500/15 text-amber-300 border-amber-500/30`
- **Bahaya / Terlambat / Error / Rusak (`DELAYED`, `DAMAGED`, `ISSUE`, `EXPIRED`):** `bg-red-500/15 text-red-400 border-red-500/30`
- **Netral / Terencana (`PLANNED`, `BACKLOG`, `TODO`, `REQUESTED`):** `bg-zinc-800 text-zinc-300`

### Layout Desktop & Topbar Breadcrumb
- **Sidebar Kiri:** Collapsible (`w-64` ↔ `w-[72px]`), `sticky top-0 h-screen`.
- **Topbar Sticky (`h-16`):** Wajib ada di atas area utama kanan dengan **Breadcrumb** dinamis (`Proyek > Nama Proyek > Halaman Aktif`) serta info user/role.
- **Konten Utama Full-Width:** Gunakan `w-full flex-1 p-4 sm:p-6` (**tanpa** `max-w-6xl mx-auto`) agar tabel BOQ, Gantt Chart, dan Kanban memanfaatkan lebar layar penuh di monitor besar.

### Tipografi & Ikon
- Font tunggal: `Inter` via `next/font/google` (`--font-inter`).
- Ikon: **Lucide Icons** (`lucide-react`) ukuran konsisten (`h-4 w-4` di tombol/nav, `h-5 w-5` di header, `h-8 w-8` di empty state).
- Bahasa UI: **100% Bahasa Indonesia** yang ringkas, jelas, dan operasional.

---

## 2. 4 State Wajib di Setiap Halaman & View
1. **Loading:** Gunakan `loading.tsx` atau skeleton `animate-pulse` (`bg-zinc-800` / `bg-zinc-900/50`) — jangan blank screen.
2. **Empty:** Border putus-putus (`border-dashed border-zinc-800`), ikon, pesan jelas, dan CTA jika role berhak.
3. **Error:** Banner/kotak `border-red-500/30 bg-red-500/10` dengan pesan Bahasa Indonesia + tombol **Coba Lagi** (dilarang menampilkan data palsu/mock).
4. **Data:** Tabel responsif / kartu bersih dengan hierarki judul → metadata (`mallName`, `unitCode`, tanggal) → status badge → aksi.

---

## 3. Ergonomi Mobile-First (`SUPERVISOR` @ `375px`)
- Navigasi utama di HP menggunakan **Bottom Navigation** tetap (`Tugas | Terima | Galeri | Proyek`) dengan padding bawah cukup (`pb-20`) agar konten tidak tertutup bar.
- Target sentuh tombol & input minimal `py-2.5` (`>= 40px` tinggi) agar nyaman ditekan di *loading dock* & unit mall.
- Tombol *submit* wajib menampilkan state `disabled` + spinner saat proses agar mencegah klik ganda pada koneksi lemah.
- Tidak boleh ada *horizontal overflow* di viewport `375px`.

---

## 4. Anti-Duplikasi Shared Components
Selalu gunakan dan perluas 4 komponen bersama (jangan membuat varian duplikat):
- `ProjectForm` (`create` | `edit`)
- `ItemDetailDrawer`
- `SCurveChart` (`compact` | penuh)
- `PhotoUploader` (kamera HP `capture="environment"` + preview + pilihan `stage`)
