# Backend — Web Kabinet IMMAPA

Kerangka folder backend siap isi (kompatibel dengan NestJS, Express, atau Fastify).

## Struktur Folder

```text
backend/
├── prisma/                 # Schema & migrasi database (jika memakai Prisma)
├── test/                   # Unit & E2E tests
├── .env.example            # Template environment variables
└── src/
    ├── config/             # Konfigurasi env, app, database
    ├── common/             # Komponen bersama (guards, filters, decorators, interceptors)
    ├── database/           # Koneksi & seed database
    └── modules/            # Modul domain sesuai fitur frontend
        ├── auth/           # Login NIM, ganti password, RBAC
        ├── proker/         # Program kerja & status
        ├── surat/          # Pengajuan surat, penomoran otomatis, status & PDF
        ├── mom/            # Notulensi rapat & action items
        ├── rapat/          # Jadwal rapat kalender
        ├── keuangan/       # Kas kabinet, dana proker, transaksi & foto nota
        ├── members/        # Data anggota, impor Excel, reset password
        ├── master/         # Master data (jenis surat, jenis rapat, sumber dana, periode)
        └── activity-log/   # Riwayat aktivitas
```
