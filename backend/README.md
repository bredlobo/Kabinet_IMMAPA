# Backend — Web Kabinet IMMAPA

Backend REST API berbasis **NestJS + Fastify + Prisma ORM + PostgreSQL**.

## Setup Cepat (Supabase / Neon / PostgreSQL)

1. Salin `.env.example` menjadi `.env`:
   ```powershell
   Copy-Item backend\.env.example backend\.env
   ```
2. Isi `DATABASE_URL` dengan connection string PostgreSQL dari **Supabase** atau **Neon** (disarankan region **Singapore** agar fast respon di Indonesia), serta ubah `JWT_SECRET`.
3. Push schema ke PostgreSQL dan jalankan seed data awal (14 proker, 8 unit, 9 akun demo, master data):
   ```powershell
   npm run db:push
   npm run db:seed
   ```
4. Jalankan backend dev server (`http://localhost:3000/api`):
   ```powershell
   npm run dev:backend
   ```

## Daftar Endpoint Utama (`/api`)

- **Auth**: `POST /auth/login`, `POST /auth/change-password`, `GET /auth/me`
- **Proker**: `GET /proker?period=2027` *(Publik)*, `POST /proker`, `PATCH /proker/:id/status`
- **Surat**: `GET /surat`, `POST /surat`, `PATCH /surat/:id/status`, `PATCH /surat/:id/replace-file`, `PATCH /surat/:id/nomor`
- **MOM**: `GET /mom`, `GET /mom/:id`, `POST /mom`, `PATCH /mom/:id`, `PATCH /mom/tasks/:taskId/toggle`
- **Rapat**: `GET /rapat`, `POST /rapat`
- **Keuangan**: `GET /keuangan`, `POST /keuangan`
- **Members**: `GET /members`, `POST /members`, `PATCH /members/:nim/toggle`, `POST /members/:nim/reset-password`
- **Master & Counters**: `GET /master/periods`, `GET /master/counters`, `PATCH /master/counters`, `GET /master/items`, `POST /master/items`, `PATCH /master/items/:id/toggle`
- **Activity Log**: `GET /activity-log`
