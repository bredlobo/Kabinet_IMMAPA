# Web Kabinet IMMAPA

Aplikasi web manajemen kabinet **IMMAPA (Ikatan Mahasiswa Maluku dan Papua)** Telkom University untuk mengelola program kerja, surat menyurat, notulensi rapat (MOM), keuangan divisi, request desain Kominfo, dokumentasi undangan Eksternal, dan kalender kegiatan.

## Struktur Folder

- `frontend/` — Antarmuka web (React, TypeScript, Vite, Tailwind CSS)
- `backend/` — REST API & database (NestJS, Fastify, Prisma, PostgreSQL)

## Fitur Utama

- **Dashboard Publik**: Menampilkan daftar program kerja kabinet yang bisa dilihat tanpa login.
- **Autentikasi & Role**: Login menggunakan NIM dan password dengan pembagian akses (Ketua/Wakil, Sekretaris Inti, Bendahara Inti, Divisi, dan Cendrawaku).
- **Program Kerja & Kalender**: Pencatatan proker per divisi beserta jadwal kegiatan di kalender kabinet.
- **Surat & MOM**: Pengajuan surat divisi, pengecekan/revisi oleh Sekretaris, penomoran surat & MOM otomatis, serta halaman notulensi rapat.
- **Keuangan**: Pencatatan kas masuk/keluar per unit lengkap dengan upload nota.
- **Request Poster & Undangan Eksternal**: Pengajuan desain ke divisi Kominfo dan pencatatan dokumentasi undangan yang dihadiri divisi Eksternal.

## Cara Menjalankan di Lokal

Pastikan sudah menginstall **Node.js** dan menyiapkan file `.env` di folder `backend/` (berisi `DATABASE_URL` dan `JWT_SECRET`) serta `frontend/` (berisi `VITE_API_URL`).

```bash
# 1. Install dependency frontend & backend
npm install --prefix frontend
npm install --prefix backend

# 2. Sinkronisasi database & isi data awal (opsional)
npm --prefix backend run db:push
npm --prefix backend run db:seed

# 3. Jalankan backend (http://localhost:3000/api)
npm run dev:backend

# 4. Jalankan frontend di terminal baru (http://localhost:5173)
npm run dev
```
