# RANGKUMAN PERENCANAAN WEB KABINET UKM IMMAPA
**Telkom University**

> Dokumen catatan resmi ini disimpan agar seluruh aturan bisnis, hak akses, alur surat/MOM, keuangan, dan keputusan desain selalu terjaga dan tidak terlupakan.

---

## Catatan Revisi & Keputusan Terbaru (Update Implementasi)

1. **Halaman Awal (`/`)**: Langsung masuk ke **Dashboard Program Kerja Publik** yang menampilkan semua proker (nama, waktu, tempat, status) dan tombol **Login** di bagian atas. Tidak menampilkan data internal rahasia.
2. **Logo Resmi**: Menggunakan file resmi `LOGO IMMAPA-dikompresi.jpg` (disalin ke `frontend/public/logo-immapa.jpg`).
3. **Tema Visual**: Mengadopsi estetika obsidian-glass premium (referensi Nusantara Transparan) dengan identitas warna IMMAPA (biru `#0D3E7C`/`#1579E6`/`#5BAFF9`, putih `#EAF6FF`, aksen merah maroon/crimson `#540012`/`#8F001A`/`#D4193C`).
4. **Popup Buat MOM & Halaman Notulensi**:
   - Form popup pembuatan MOM hanya berisi **4 field inti**: **Jenis Rapat**, **Tanggal**, **Pembuat (Notulis)**, dan **No. Surat**.
   - **Pengisian No. Surat**: nomor urut diisi **manual**, sedangkan kode bulan romawi & tahun (`/MOM/IMMAPA/<BULAN_ROMAWI>/<TAHUN>`) otomatis diambil dari **Tanggal** di atas. Format umum nomor surat langsung terlihat oleh semua anggota, sementara **Ketua, Wakil, dan Sekretaris** dapat mengubah format/isi nomor surat secara langsung.
   - Setelah klik **Buat & Buka Notulensi**, langsung diarahkan ke halaman notulensi modern (`/app/mom/:momId`) yang berisi: **Daftar Hadir** (*Hadir*, *Izin*, *Tanpa Keterangan*), **Agenda**, **Pembahasan**, dan **Tindak Lanjut**.
5. **No. Surat & No. MOM Bersama (Kabinet, Inti, Cendrawaku) + Alur Surat**:
   - **No. Surat** dan **No. MOM** masing-masing memiliki **1 urutan bersama yang sama** untuk seluruh **Kabinet, Inti, dan Cendrawaku** (No. Surat sendiri, No. MOM sendiri).
   - Widget keduanya tampil di **semua dashboard** (Beranda, Sekretaris, Bendahara, seluruh Divisi, dan Cendrawaku) dengan tampilan **hanya angka urut 3 digit**.
   - Hanya **Ketua, Wakil, dan Sekretaris** yang dapat mengubah angka No. Surat maupun No. MOM secara manual.
   - **Jenis Surat Pengajuan**: bisa diisi sendiri secara bebas oleh pengaju (dengan saran cepat seperti *Proposal*, *LPJ*, *TAK*, *Surat Peminjaman*, *Undangan*, *Dispensasi*, dll.).
   - **Alur Status Surat Divisi → Sekretaris**:
     1. Divisi mengunggah file surat (`.pdf`/`.doc`/`.docx`) di dashboard divisinya → status menjadi **`Direview`** (dan di dashboard **Sekretaris** muncul pada tab **`Perlu Dicek`** dengan badge **`Perlu Dicek`**, angka No. Surat otomatis bertambah).
     2. Sekretaris memeriksa file surat:
        - Jika perlu perbaikan → Sekretaris ubah status menjadi **`Revisi`** + wajib mengisi **Catatan Revisi**.
        - Jika sudah benar → Sekretaris langsung ubah status menjadi **`Selesai`**.
     3. Saat status **`Revisi`**, Divisi mengunggah **file pengganti** di entri surat yang sama (tidak menumpuk jadi surat baru) lalu klik **Ganti File & Ajukan Kembali** → status kembali ke **`Direview`**.
     4. Saat status **`Selesai`**, surat tetap tersimpan rapi di **kedua dashboard** (Sekretaris & Divisi terkait).
6. **Role Disederhanakan (5 Role Utama)**:
   - `KETUA_WAKIL` (Ketua & Wakil) — akses penuh semua unit
   - `SEKRETARIS_INTI` (Sekretaris Inti) — cek/ubah status surat, ubah No. Surat & MOM, buat/edit MOM
   - `BENDAHARA_INTI` (Bendahara Inti) — kelola Kas Kabinet
   - `DIVISI` (Masing-masing Divisi: Seni Budaya, Pengabdian Masyarakat, Eksternal, Internal, Bisnis & Kreatif, Kominfo) — hanya bisa mengedit di **divisi miliknya sendiri** (halaman divisi lain hanya lihat saja)
   - `CENDRAWAKU` (Event Cendrawaku) — hanya bisa mengedit di **halaman Cendrawaku saja** (halaman divisi lain hanya lihat saja)
7. **Request Pembuatan Poster / Desain ke Kominfo**:
   - Tersedia di semua **Divisi kabinet selain Cendrawaku** (`Seni Budaya`, `Pengabdian Masyarakat`, `Eksternal`, `Internal`, `Bisnis & Kreatif`) dan **semua request masuk ke dashboard Kominfo**.
   - Halaman **Kominfo** tidak menampilkan Program Kerja, Dana Proker, maupun Surat (fokus pada **Request Desain Masuk** dan **MOM**).
   - 13 data wajib/kondisional: Divisi, Jabatan Request, Nama Lengkap, No. Telp, Nama Kegiatan, Detail Kegiatan (Keterangan), Jenis Kegiatan (`Dalam kampus`/`Luar kampus`), Timeline, Lokasi, Kebutuhan Desain (**pilih 1 saja**: `Poster Feed`, `Story` dengan pilihan orientasi **`Vertikal` / `Horizontal`**, `Banner`, `Sertifikat`, `Live Report`, atau `Lainnya` untuk isi sendiri), Ukuran Banner *(otomatis muncul & wajib jika pilih Banner)*, Tema/Judul, dan Caption *(ada tombol cepat "Nyusul")*.
   - Status pengerjaan dikelola oleh **Kominfo** (dan Ketua/Wakil): `Diajukan` → `Diproses` → `Selesai` (+ catatan/link hasil desain).
8. **Catatan Undangan yang Dihadiri (Divisi Eksternal → Publikasi IG Kominfo)**:
   - Diinput di halaman **Divisi Eksternal** (`/app/unit/eksternal`), lalu **video & datanya otomatis masuk ke dashboard Kominfo** (`/app/unit/kominfo`) untuk dipublikasikan ke **Instagram IMMAPA**.
   - Mencatat Nama Acara, Pengundang/Instansi, Tanggal & Waktu, Lokasi, Perwakilan IMMAPA yang Hadir, Status (`Hadir`, `Akan Dihadiri`, `Tidak Hadir`), Catatan/Ringkasan, dan **Video Dokumentasi (wajib durasi minimal 7 detik & maksimal 15 detik, divalidasi otomatis)**.
   - Kominfo dapat memutar, mengunduh video, dan menandai status **Sudah Dipublikasikan ke IG IMMAPA**.
9. **Struktur Repo**: Dipisah menjadi `frontend/` (React + Vite + TypeScript) dan `backend/` (NestJS + Fastify + Prisma PostgreSQL).

---

## A. HALAMAN & MENU

### 1. Halaman Publik (tanpa login)
- Halaman pertama yang terbuka untuk siapa pun, termasuk orang luar.
- Isinya hanya daftar proker: **nama, waktu, tempat, dan status**.
- Tidak menampilkan anggaran, tanda unggulan, keuangan, MOM, maupun surat.
- Ada tombol **"Masuk / Login"** untuk anggota kabinet.

### 2. Area Internal (setelah login)
- **Beranda**: dashboard statistik, daftar proker, surat yang menunggu persetujuan, tugas dari hasil rapat.
- **Kalender**: semua proker, jadwal rapat, dan tenggat tugas.
- **Topbar**: kolom pencarian global, ikon notifikasi, dan pilihan periode (untuk membuka arsip).
- **INTI**:
  - **Sekretaris**: buku agenda surat, antrian persetujuan, MOM rapat pleno dan rapat inti.
  - **Bendahara**: Kas Kabinet beserta notanya.
- **DIVISI**: Seni Budaya, Pengabdian Masyarakat, Eksternal, Internal, Bisnis & Kreatif, Kominfo — masing-masing berisi proker, dana proker, MOM, dan surat milik divisi tersebut.
- **EVENT**: Cendrawaku — proker, dana proker, MOM, dan surat milik panitia Cendrawaku.
- **Pengaturan**: anggota, jenis surat, jenis rapat, sumber dana, periode kabinet.

---

## B. LOGIN & AKUN

1. Masuk dengan **NIM + password**. Hanya NIM terdaftar yang bisa masuk.
2. Password awal dibuat otomatis oleh sistem dan **wajib diganti saat login pertama**.
3. Lupa password → di-reset oleh **Ketua / Wakil**.
4. Hanya **Ketua & Wakil** yang bisa menambah anggota dan menentukan jabatannya.
5. Anggota bisa ditambah satu per satu atau **diimpor dari Excel** (kolom: `NIM`, `Nama`, `Jabatan`). Template bisa diunduh di web.
6. **Rangkap jabatan boleh**, dan yang mengaturnya hanya Ketua/Wakil.
7. Anggota yang keluar **dinonaktifkan, tidak dihapus**, supaya riwayat MOM dan suratnya tetap ada.

---

## C. JABATAN & HAK AKSES

Prinsip utama: **semua anggota kabinet bisa MELIHAT semua data internal**. Tombol tambah/edit hanya muncul bagi yang berhak.

| Jabatan | Hak Akses |
| :--- | :--- |
| **Ketua & Wakil** | Akses penuh (kelola anggota, ubah status proker, setujui surat, semua pengaturan). |
| **Sekretaris Umum (Sekum)** | Setujui surat, kelola proker, kelola jenis surat & jenis rapat, buat MOM. |
| **Bendahara Umum (Bendum)** | Kelola Kas Kabinet, tambah sumber dana. |
| **Kadiv** | Memantau divisinya. |
| **Sekretaris Divisi** | Buat MOM, ajukan surat divisi. |
| **Bendahara Divisi** | Catat dana proker divisinya, tambah sumber dana. |
| **Panitia Cendrawaku** | Ketua Pelaksana, Wakil Ketua Pelaksana, Sekretaris, Bendahara, Koordinator Sie, Anggota Panitia (fungsi sama seperti pengurus divisi, khusus halaman Cendrawaku). |
| **Anggota** | Buat MOM, lihat semua data. |

---

## D. PROKER

1. **14 proker awal** dari kontrak kerja.
2. Setiap proker berisi: nama, divisi penanggung jawab, waktu, tempat, dan status.
3. Tambah, edit, dan hapus proker: **Sekum, Ketua, Wakil**.
4. Ubah status (`Belum berjalan` → `Sedang berjalan` → `Selesai`): hanya **Ketua & Wakil**.
5. **Anggaran tidak dipakai.**

Daftar 14 proker awal (2027):
1. Latihan Dasar Kepemimpinan (LDK) — 20-21 Mar 2027 — Luar kampus
2. Latihan Rutin Menari I, II, III — 7-9 Apr 2027 — Dalam kampus
3. Torang Bagoyang — 10 Apr 2027 — Luar kampus
4. IMMAPA Belajar I (Pra-UTS Genap) — 17-18 Apr 2027 — Dalam kampus
5. Workshop — 8 Mei 2027 — Dalam kampus
6. Mangente — 29 Mei 2027 — Luar kampus
7. Charity I — 5 Jun 2027 — Luar kampus
8. IMMAPA Belajar II (Pra-UAS Genap) — 12-13 Jun 2027 — Dalam kampus
9. Nawi Arigi Pace Mace — 18 Sep 2027 — Dalam kampus
10. Charity II — 9 Okt 2027 — Luar kampus
11. IMMAPA Belajar III (Pra-UTS Ganjil) — 30-31 Okt 2027 — Dalam kampus
12. Latihan Rutin Menari IV, V, VI — 10-12 Nov 2027 — Dalam kampus
13. Pra Event Cendrawaku — 13 Nov 2027 — Luar kampus
14. Cendrawaku (Main Event) — 20 Nov 2027 — Dalam kampus

---

## E. RAPAT (MOM / NOTULENSI)

1. Semua anggota kabinet bisa membuat MOM (nama pembuat/notulis tercatat).
2. Jenis rapat: `Pleno`, `Inti`, `Divisi`, dan bisa ditambah sendiri.
3. Tidak perlu persetujuan — nomor langsung keluar saat disimpan.
4. Bisa dilihat seluruh anggota kabinet.
5. Yang bisa mengedit: notulis, sekretaris divisi terkait, Sekum, Ketua/Wakil. Nomornya tetap walaupun isi diedit.
6. **Popup Buat MOM**: cukup **Jenis Rapat, Tanggal, Pembuat, dan No. Surat** (sesuai arahan terbaru user).

---

## F. SURAT & NOMOR SURAT

1. Format nomor: `001/MOM/IMMAPA/XII/2026` (`nomor urut / jenis / organisasi / bulan romawi / tahun`).
2. Satu urutan nomor untuk seluruh kabinet termasuk MOM, otomatis bertambah dan tidak pernah dobel.
3. Nomor di-reset ke `001` setiap ganti periode kabinet.
4. Jenis surat bisa ditambah sendiri oleh Sekum/Ketua/Wakil (yang sudah dipakai hanya bisa dinonaktifkan, tidak dihapus).
5. Semua surat selain MOM wajib disetujui Sekum, Ketua, atau Wakil.
6. Nomor baru keluar saat surat disetujui (surat ditolak tidak memakan nomor).
7. Alur: `Sekretaris Divisi ajukan → Sekum/Ketua/Wakil setujui (nomor keluar) → salin nomor ke Word/Docs → tanda tangan → unggah file final PDF → Sekum kirim ke kampus`.
8. Status surat: `Diajukan → Perlu Revisi (dengan catatan) / Disetujui → PDF Diunggah → Dikirim ke Kampus → Selesai`.
9. Nomor yang sudah keluar tidak bisa dihapus, hanya ditandai **Batal**.
10. Tidak ada fitur cetak PDF dari web.

---

## G. KEUANGAN

1. **Kas Kabinet**: hanya satu, dikelola Bendahara Umum.
2. **Dana Proker**: setiap proker punya catatan dana sendiri, dikelola Bendahara Divisi (Cendrawaku oleh Bendahara Cendrawaku).
3. **Sumber dana**: `DAP`, `Donasi`, `Sponsor`, bisa ditambah sendiri oleh Bendum & Bendahara Divisi.
4. Bendum tidak mengontrol dana proker; divisi bebas belanja tanpa persetujuan Bendum.
5. Setiap transaksi **wajib ada keterangan dan foto nota**.
6. Semua keuangan bisa dilihat seluruh anggota kabinet, tetapi **tidak oleh publik**.
7. Rekap per proker (masuk, keluar, sisa) tersedia otomatis.

---

## H. FITUR PENDUKUNG & TAMBAHAN

- **Kalender Kabinet**: tanggal proker (otomatis), jadwal rapat, tenggat tugas MOM; bulanan & mingguan; filter divisi. Semua anggota kabinet bisa melihat, namun **hanya Ketua & Wakil** yang dapat menambah/mengedit jadwal.
- **Notifikasi Tugas**: ikon lonceng untuk PJ tugas MOM, H-1/overdue, surat menunggu persetujuan, status surat, dan jadwal rapat baru.
- **Pencarian Global**: cari sekaligus di MOM, surat, proker, transaksi, dan anggota.
- **Arsip Periode Sebelumnya**: tutup periode oleh Ketua/Wakil → periode lama read-only, nomor surat reset ke `001`, akun lama dinonaktifkan.
- **Riwayat Revisi Dokumen**: simpan versi sebelum edit MOM/surat dan versi unggah ulang PDF; rollback oleh Sekum/Ketua/Wakil.
- **Dashboard Statistik**: proker per status, surat per jenis/bulan, rapat per divisi, kehadiran rapat, saldo kas & dana proker, tugas selesai vs belum.
- **Ekspor Excel**: agenda surat, MOM, kas kabinet, dana proker, rekap kehadiran, daftar anggota.

---

## I. TEKNOLOGI

- **Frontend**: React + TypeScript + Vite + React Router + TanStack Query + React Hook Form + Zod + Tailwind CSS + Framer Motion.
- **Backend**: NestJS + TypeScript + PostgreSQL (Prisma/TypeORM), bcrypt + JWT, RBAC Guard, `SELECT ... FOR UPDATE` untuk penomoran surat anti-dobel, interceptor activity log, `@nestjs/schedule` untuk notifikasi H-1, `exceljs`, object storage (Cloudflare R2 / Supabase Storage / S3) untuk nota & PDF surat.
- **Deployment**: Frontend dan backend terpisah.

---

## J. STANDAR KEAMANAN SIBER (SECURITY CHECKLIST WAJIB)

Seluruh poin di bawah ini wajib diterapkan dan diverifikasi sebelum deployment produksi:

1. **Ownership > Autentikasi** — Selalu cek `assertUnitAccess` (kepemilikan divisi/unit) pada **semua operasi write** (`POST`, `PATCH`, `DELETE`), bukan sekadar mengecek apakah user sudah login.
2. **Fail-Fast `JWT_SECRET`** — Aplikasi **wajib gagal start** jika `JWT_SECRET` kosong/tidak diset di environment; **hapus semua fallback seperti `'dev-secret'`**.
3. **Hardening Login** — Terapkan **rate limit / throttle 5 percobaan per 15 menit** pada endpoint login, gunakan **pesan error generik** (tidak membocorkan apakah NIM terdaftar atau password yang salah), dan pakai **`bcrypt` cost 12**.
4. **Keamanan Upload File** — Wajib **whitelist ekstensi**, validasi **magic bytes** (isi biner asli file, bukan cuma ekstensi), simpan nama file sebagai **UUID**, dan akses file **harus terautentikasi** (bukan URL publik terbuka).
5. **Penomoran Surat & MOM Atomik** — Increment nomor surat & MOM wajib berada di dalam **transaksi database atomik** (mencegah nomor dobel saat request bersamaan / concurrent).
6. **Audit Trail & Anomali** — `ActivityLog` bersifat **append-only** (tidak boleh diubah/dihapus) pada semua operasi write, dilengkapi **dashboard deteksi anomali**.
7. **Validasi Input Ketat & Anti SQL Injection** — Wajib menggunakan **DTO + `ValidationPipe({ whitelist: true })`** di setiap endpoint, dan **melarang keras `$queryRawUnsafe`**.
8. **Performa & Anti-DoS Query** — **Pagination wajib** di endpoint list, indeks komposit **`(periodId, unitId)`** di tabel utama, dan hindari **N+1 query**.
9. **Soft Delete User** — User yang keluar hanya **dinonaktifkan (`aktif = false` / soft delete)**, jangan pernah **hard delete** agar riwayat surat, MOM, dan audit log tetap utuh.
10. **Bukti Lulus Test Negatif Wajib** — Harus ada pengujian otomatis (dan bukti lulus) untuk skenario negatif, minimal:
    - `403 Forbidden` saat divisi mencoba mengubah/menulis data divisi lain (antar-divisi).
    - `401 Unauthorized` saat mengakses endpoint dengan token expired / tidak valid.
    - `400 Bad Request` saat mencoba mengunggah file berbahaya (misal `.exe` atau file dengan magic bytes palsu).
