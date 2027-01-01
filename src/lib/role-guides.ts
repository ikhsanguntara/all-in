import type { UserRole } from "./constants";

export interface RoleGuideStep {
  title: string;
  description: string;
  menuLabel: string;
  href: string;
}

export interface RoleGuide {
  role: UserRole;
  title: string;
  tagline: string;
  scopeSummary: string;
  accessibleMenus: string[];
  dailySteps: RoleGuideStep[];
  importantRules: string[];
}

export const ROLE_GUIDES: Record<UserRole, RoleGuide> = {
  OWNER: {
    role: "OWNER",
    title: "Panduan Kerja Owner",
    tagline: "Kontrol penuh seluruh proyek, user, audit aktivitas, dan persetujuan.",
    scopeSummary:
      "Memiliki akses penuh ke seluruh proyek aktif, manajemen akun & role, master parameter, log aktivitas global, serta pengaturan sistem.",
    accessibleMenus: [
      "Proyek (/dashboard)",
      "Semua Menu Proyek (Overview, BOQ/Gantt, Tracker, Preparing, Pengiriman, SBO, Workshop, Dokumentasi, Log Aktivitas, Import, Settings)",
      "Katalog Material & Inventaris Alat",
      "User & Role, Master Parameter, Log Aktivitas Global, Settings",
    ],
    dailySteps: [
      {
        title: "1. Pantau Kesehatan Proyek & Kurva S",
        description:
          "Buka daftar proyek lalu cek Overview dan Tracker & Kurva S untuk melihat deviasi rencana vs aktual serta status izin mall.",
        menuLabel: "Buka Daftar Proyek",
        href: "/dashboard",
      },
      {
        title: "2. Kelola Akun Tim & Hak Akses",
        description:
          "Buat, aktifkan/nonaktifkan, atau reset password akun Admin, PM, Supervisor, Gudang, Purchasing, dan Workshop.",
        menuLabel: "Buka User & Role",
        href: "/users",
      },
      {
        title: "3. Audit Aktivitas Sistem",
        description:
          "Periksa siapa yang terakhir mengubah data di seluruh proyek dan modul melalui Log Aktivitas Global.",
        menuLabel: "Buka Log Aktivitas",
        href: "/audit-logs",
      },
    ],
    importantRules: [
      "Pastikan akun Supervisor sudah ditugaskan ke proyek di menu Settings Proyek agar proyeknya muncul saat mereka login.",
      "Gunakan Master Parameter (/params) untuk menambah kategori, satuan, atau spesialisasi tukang tanpa ubah kode.",
    ],
  },
  ADMIN: {
    role: "ADMIN",
    title: "Panduan Kerja Admin",
    tagline: "Administrasi proyek, data master, pengguna, dan audit operasional.",
    scopeSummary:
      "Memiliki hak kelola penuh seperti Owner untuk operasional harian: manajemen user, parameter, katalog, proyek, dan audit log.",
    accessibleMenus: [
      "Proyek (/dashboard) & Semua Menu Proyek",
      "Katalog Material & Inventaris Alat",
      "User & Role, Master Parameter, Log Aktivitas Global, Settings",
    ],
    dailySteps: [
      {
        title: "1. Siapkan Data Master & Parameter",
        description:
          "Pastikan Katalog Material, Inventaris Alat, dan Master Parameter sudah lengkap sebelum proyek dimulai.",
        menuLabel: "Buka Katalog Material",
        href: "/catalog",
      },
      {
        title: "2. Kelola User & Penugasan Proyek",
        description:
          "Buat akun tim di User & Role dan pastikan PM serta Supervisor ditugaskan pada proyek yang sesuai.",
        menuLabel: "Buka User & Role",
        href: "/users",
      },
      {
        title: "3. Pantau Log Aktivitas",
        description:
          "Cek histori perubahan data dan mutasi di Log Aktivitas Global bila ada ketidaksesuaian.",
        menuLabel: "Buka Log Aktivitas",
        href: "/audit-logs",
      },
    ],
    importantRules: [
      "Jangan hapus proyek aktif tanpa konfirmasi Owner karena seluruh data tugas & surat jalan terkait ikut terhapus.",
    ],
  },
  PM: {
    role: "PM",
    title: "Panduan Kerja Project Manager (PM)",
    tagline: "Perencanaan BOQ, jadwal pengiriman, validasi workshop, dan kontrol Kurva S.",
    scopeSummary:
      "Mengelola seluruh siklus proyek dari perencanaan BOQ, penugasan tukang/supervisor, persetujuan pengajuan bahan, validasi hasil workshop, hingga jadwal pengiriman.",
    accessibleMenus: [
      "Proyek (/dashboard)",
      "Semua Menu di Dalam Proyek (BOQ/Gantt, Tracker, Preparing, Pengiriman, SBO, Workshop, Dokumentasi, Log Aktivitas, Import BOQ, Settings Proyek)",
      "Katalog Material & Inventaris Alat",
    ],
    dailySteps: [
      {
        title: "1. Susun Jadwal & Bobot BOQ",
        description:
          "Di dalam proyek, buka Tabel BOQ / Import BOQ untuk mengisi item pekerjaan, tanggal rencana, dan pastikan total bobot = 100%.",
        menuLabel: "Pilih Proyek",
        href: "/dashboard",
      },
      {
        title: "2. Setujui Pengajuan Bahan & Buat Jadwal Kirim",
        description:
          "Cek tab Preparing Material untuk menyetujui pengajuan Bahan dari Supervisor (Alat Kerja otomatis disetujui), lalu buat Jadwal Pengiriman untuk diproses Gudang.",
        menuLabel: "Buka Proyek",
        href: "/dashboard",
      },
      {
        title: "3. Validasi Workshop & Pantau Kurva S",
        description:
          "Validasi item Workshop yang sudah 100% menjadi Siap Kirim agar bisa masuk Surat Jalan, lalu pantau Tracker & Kurva S.",
        menuLabel: "Cek Daftar Proyek",
        href: "/dashboard",
      },
    ],
    importantRules: [
      "Item Workshop harus berstatus Siap Kirim (READY_TO_SHIP) agar bisa diberangkatkan pada Surat Jalan.",
      "Pengajuan Alat Kerja (Inventaris) otomatis disetujui tanpa perlu approval PM; hanya pengajuan Bahan yang perlu persetujuan PM.",
    ],
  },
  SUPERVISOR: {
    role: "SUPERVISOR",
    title: "Panduan Kerja Supervisor Lapangan",
    tagline: "Ajukan bahan & alat, terima barang dengan foto, catat retur alat, dan update progres.",
    scopeSummary:
      "Bertanggung jawab atas eksekusi lapangan pada proyek yang ditugaskan: mengajukan kebutuhan bahan/alat, menerima barang di lokasi, mencatat retur alat, dan melaporkan progres + foto.",
    accessibleMenus: [
      "Proyek yang Ditugaskan (/dashboard)",
      "Overview, Gantt Chart (Update Progres & Foto)",
      "Material List (PM), Propose Kebutuhan (Ajukan Bahan & Alat Kerja)",
      "Jadwal Pengiriman (Terima Barang + Foto & Catat Retur Alat)",
      "Material by Owner, Dokumentasi, Log Aktivitas Proyek",
    ],
    dailySteps: [
      {
        title: "1. Ajukan Kebutuhan Bahan & Alat Kerja",
        description:
          "Masuk ke proyek → Preparing Material → tab Propose Kebutuhan → klik + Ajukan Kebutuhan. Pilih Bahan (butuh persetujuan PM) atau Alat Kerja (otomatis disetujui).",
        menuLabel: "Buka Proyek Anda",
        href: "/dashboard",
      },
      {
        title: "2. Konfirmasi Terima Barang di Lapangan",
        description:
          "Buka Jadwal Pengiriman → klik Terima & Foto pada Surat Jalan berstatus Dikirim. Wajib upload minimal 1 foto bukti terima per item sebelum klik Konfirmasi Diterima.",
        menuLabel: "Cek Pengiriman Proyek",
        href: "/dashboard",
      },
      {
        title: "3. Update Progres Pekerjaan & Foto",
        description:
          "Buka Gantt Chart → klik item pekerjaan → unggah foto progres (atau Sesudah/AFTER untuk 100%) dan simpan persentase progres.",
        menuLabel: "Update Progres Proyek",
        href: "/dashboard",
      },
      {
        title: "4. Catat Pengembalian Alat Kerja (Retur)",
        description:
          "Saat pekerjaan selesai, buka Jadwal Pengiriman → sub-tab Alat Kerja (Inventaris) → klik Catat Retur untuk melaporkan jumlah Kembali Baik, Rusak, atau Hilang.",
        menuLabel: "Lihat Proyek",
        href: "/dashboard",
      },
    ],
    importantRules: [
      "Proyek hanya muncul jika akun Anda sudah ditambahkan di Settings Proyek oleh Owner/Admin/PM.",
      "Penerimaan Surat Jalan (RECEIVED) wajib disertai foto bukti terima untuk setiap barang yang dibawa.",
    ],
  },
  WAREHOUSE: {
    role: "WAREHOUSE",
    title: "Panduan Kerja Gudang (Warehouse)",
    tagline: "Kelola stok pusat, inventaris alat, buat jadwal pengiriman & Surat Jalan, serta berangkatkan barang.",
    scopeSummary:
      "Mengelola stok material Gudang Pusat, daftar alat kerja Master Inventaris, membuat/mengedit jadwal pengiriman bersama Owner & PM, menerbitkan Surat Jalan resmi, dan mencatat pemuatan barang.",
    accessibleMenus: [
      "Proyek (/dashboard)",
      "Katalog Material (/catalog) & Inventaris Alat (/inventory)",
      "Overview, Preparing Material, Jadwal Pengiriman (Buat Jadwal & Surat Jalan), Material by Owner (lihat), Produksi Workshop, Dokumentasi",
    ],
    dailySteps: [
      {
        title: "1. Cek Stok Katalog & Alat Inventaris",
        description:
          "Pastikan stok material di Katalog Material dan ketersediaan alat kerja di Inventaris Alat selalu akurat sebelum pengiriman.",
        menuLabel: "Buka Katalog Material",
        href: "/catalog",
      },
      {
        title: "2. Buat Jadwal Pengiriman & Terbitkan Surat Jalan",
        description:
          "Buka proyek → Jadwal Pengiriman → Anda (bersama Owner & PM) dapat membuat jadwal pengiriman baru atau memilih jadwal Menunggu Gudang → klik Buat Surat Jalan untuk mengisi driver, plat nomor, dan status gate pass.",
        menuLabel: "Buka Daftar Proyek",
        href: "/dashboard",
      },
      {
        title: "3. Checklist Muat & Berangkatkan (SHIPPED)",
        description:
          "Saat hari pengiriman, klik Checklist Muat, centang barang yang benar-benar dibawa, lalu Konfirmasi Kirim. Stok pusat dan inventaris alat otomatis terpotong.",
        menuLabel: "Buka Inventaris Alat",
        href: "/inventory",
      },
    ],
    importantRules: [
      "Stok Katalog Material dan Inventaris Alat otomatis terpotong saat status berubah menjadi SHIPPED, dan otomatis kembali jika Surat Jalan dibatalkan.",
      "Alat kerja yang dikembalikan baik oleh proyek lewat Catat Retur otomatis menambah stok tersedia di Master Inventaris.",
    ],
  },
  PURCHASING: {
    role: "PURCHASING",
    title: "Panduan Kerja Purchasing",
    tagline: "Pantau kebutuhan material proyek yang disetujui, cek stok katalog, dan monitor kedatangan.",
    scopeSummary:
      "Memantau Material List dan pengajuan kebutuhan bahan yang sudah disetujui PM, mengecek stok di Katalog Material & Inventaris, serta memonitor jadwal pengiriman dan SBO.",
    accessibleMenus: [
      "Proyek (/dashboard)",
      "Katalog Material (/catalog) & Inventaris Alat (/inventory)",
      "Overview, Preparing Material, Jadwal Pengiriman, Material by Owner, Dokumentasi",
    ],
    dailySteps: [
      {
        title: "1. Cek Daftar Pengajuan Bahan Proyek",
        description:
          "Masuk ke proyek → Preparing Material untuk melihat Material List (PM) dan pengajuan Bahan yang sudah berstatus Disetujui.",
        menuLabel: "Buka Daftar Proyek",
        href: "/dashboard",
      },
      {
        title: "2. Cek Ketersediaan di Katalog & Inventaris",
        description:
          "Bandingkan kebutuhan proyek dengan stok yang tersedia di Katalog Material dan Inventaris Alat sebelum melakukan pembelian ke supplier.",
        menuLabel: "Buka Katalog Material",
        href: "/catalog",
      },
      {
        title: "3. Pantau Jadwal Pengiriman & SBO",
        description:
          "Monitor status pengiriman di Jadwal Pengiriman dan barang pasokan klien di Material by Owner.",
        menuLabel: "Buka Inventaris Alat",
        href: "/inventory",
      },
    ],
    importantRules: [
      "Prioritaskan pengadaan untuk item Bahan yang sudah berstatus Disetujui (APPROVED) di tab Propose Kebutuhan.",
    ],
  },
  WORKSHOP: {
    role: "WORKSHOP",
    title: "Panduan Kerja Tim Workshop",
    tagline: "Produksi item custom, update progres, unggah foto hasil, dan ajukan validasi Siap Kirim.",
    scopeSummary:
      "Menangani produksi barang custom/furniture di workshop untuk setiap proyek, melaporkan progres & foto hasil, serta memantau jadwal angkut pengiriman.",
    accessibleMenus: [
      "Proyek (/dashboard)",
      "Overview, Produksi Workshop, Preparing Material, Jadwal Pengiriman, Dokumentasi",
    ],
    dailySteps: [
      {
        title: "1. Cek Daftar Produksi Workshop per Proyek",
        description:
          "Pilih proyek → buka menu Produksi Workshop untuk melihat item custom, spesifikasi, jumlah, dan target tanggal selesai.",
        menuLabel: "Buka Daftar Proyek",
        href: "/dashboard",
      },
      {
        title: "2. Update Progres & Upload Foto Produksi",
        description:
          "Klik item produksi untuk memperbarui persentase progres (0–100%) dan unggah foto dokumentasi hasil pengerjaan.",
        menuLabel: "Lihat Proyek",
        href: "/dashboard",
      },
      {
        title: "3. Ajukan Validasi Siap Kirim ke PM",
        description:
          "Setelah progres 100% dan foto terunggah, ajukan validasi PM agar item berstatus Siap Kirim dan bisa dijadwalkan pengirimannya.",
        menuLabel: "Buka Proyek",
        href: "/dashboard",
      },
    ],
    importantRules: [
      "Item workshop wajib memiliki minimal 1 foto sebelum dapat diajukan sebagai Selesai / Siap Kirim.",
      "Data Produksi Workshop terpisah per proyek — pastikan memilih proyek yang benar sebelum update progres.",
    ],
  },
};
