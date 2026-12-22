# Deploy Backend IMMAPA ke Fly.io

Panduan lengkap deploy backend NestJS + Supabase PostgreSQL ke Fly.io (gratis, always-on).

---

## Prasyarat

- [x] Fly.io CLI terinstall
- [x] Supabase project + DATABASE_URL
- [x] Kartu debit untuk verifikasi (tidak di-charge)

---

## Step 1: Login Fly.io

```bash
fly auth login
```

Browser akan terbuka, login dengan GitHub atau email.

---

## Step 2: Launch App (Buat App Baru)

```bash
cd backend
fly launch --no-deploy
```

**Pertanyaan yang muncul:**
- **App name:** `immapa-backend` (atau tambah suffix jika sudah dipakai)
- **Region:** Pilih `sin` (Singapore - terdekat Indonesia)
- **PostgreSQL:** **NO** (kita pakai Supabase)
- **Redis:** **NO**

Fly akan generate `fly.toml` (sudah ada, skip overwrite).

---

## Step 3: Set Environment Variables

### Generate JWT Secret
```bash
# Windows PowerShell
$JWT_SECRET = -join ((65..90) + (97..122) + (48..57) | Get-Random -Count 32 | ForEach-Object {[char]$_})
echo $JWT_SECRET
```

### Set Secrets di Fly.io
```bash
# Ganti dengan DATABASE_URL dari Supabase
fly secrets set DATABASE_URL="postgresql://postgres.[ref]:[password]@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true"

# Set JWT_SECRET (paste hasil generate di atas)
fly secrets set JWT_SECRET="<paste-jwt-secret-tadi>"

# Set CORS untuk frontend Vercel
fly secrets set CORS_ORIGIN="https://immapa-kabinet.vercel.app"
```

**PENTING:** Ambil DATABASE_URL dari **Supabase Dashboard → Database Settings → Connection String → Session mode** (port 6543).

---

## Step 4: Deploy ke Fly.io

```bash
fly deploy
```

**Proses:**
1. Build Docker image (~3-5 menit)
2. Push image ke Fly.io registry
3. Deploy ke VM Singapore
4. Run `prisma db push` otomatis (dari `fly.toml` release_command)
5. Health check

**Output:**
```
--> v0 deployed successfully
   https://immapa-backend.fly.dev
```

---

## Step 5: Seed Database (Opsional)

Jika database kosong, seed data awal:

```bash
# Jalankan lokal dengan DATABASE_URL Supabase
cd backend
npx prisma db push
npx prisma db seed
```

Data yang di-seed:
- 14 proker kabinet 2027
- 6 unit divisi + Cendrawaku
- Periode 2027 (active: true)

---

## Step 6: Verifikasi Deployment

```bash
# Cek status app
fly status

# Test endpoint API
curl https://immapa-backend.fly.dev/api/proker

# Lihat logs real-time
fly logs
```

**Expected response:**
```json
[
  {
    "id": "...",
    "nama": "Latihan Dasar Kepemimpinan (LDK)",
    "mulai": "2027-03-20",
    ...
  }
]
```

---

## Step 7: Setup Frontend di Vercel

```bash
cd ../frontend

# Set environment variable
vercel env add VITE_API_URL production
# Value: https://immapa-backend.fly.dev/api

# Deploy
vercel --prod
```

---

## Update Code (Push Perubahan)

```bash
# Di folder backend, setelah edit code
git add .
git commit -m "Update: fitur baru"

# Deploy ulang ke Fly.io
fly deploy
```

---

## Monitoring & Maintenance

### Cek Bandwidth Usage (Free Tier: 160GB/bulan)
```bash
fly info
```

### Scale VM (jika perlu lebih RAM)
```bash
# Upgrade ke 512MB (masih gratis)
fly scale memory 512

# Check machines
fly machine list
```

### Lihat Logs Error
```bash
fly logs --app immapa-backend
```

### Restart App
```bash
fly apps restart immapa-backend
```

---

## Custom Domain (Opsional)

Jika punya domain `api.immapa-kabinet.com`:

```bash
# Add certificate (otomatis Let's Encrypt)
fly certs add api.immapa-kabinet.com

# Fly akan kasih CNAME record untuk DNS
# Tambahkan di DNS provider:
# CNAME api.immapa-kabinet.com -> immapa-backend.fly.dev
```

---

## Troubleshooting

### Error: "Failed to connect to database"
```bash
# Verifikasi DATABASE_URL
fly secrets list

# Test koneksi dari lokal
psql "<DATABASE_URL>"
```

### Error: "Health check failed"
```bash
# Lihat logs detail
fly logs

# SSH ke VM
fly ssh console

# Test health endpoint
curl http://localhost:3000/api/proker?limit=1
```

### Error: "Out of memory"
```bash
# Scale ke 512MB
fly scale memory 512
```

### CORS Error dari Frontend
```bash
# Update CORS_ORIGIN
fly secrets set CORS_ORIGIN="https://immapa-kabinet.vercel.app,https://immapa-kabinet-dev.vercel.app"
```

---

## Biaya & Limits (Free Tier)

| Resource | Free Tier | Kabinet IMMAPA |
|----------|-----------|----------------|
| **Bandwidth** | 160GB/bulan | ~50-80GB ✅ |
| **VM** | 3 × 256MB | 1 × 256MB ✅ |
| **Storage** | 3GB | ~500MB ✅ |
| **Build minutes** | Unlimited | ✅ |

**Estimasi traffic kabinet:**
- 50 user aktif/hari
- ~100 request/user/hari
- Upload PDF/nota: 50 file/bulan
- **Total:** ~60-80GB bandwidth/bulan → **Aman di free tier**

---

## Stop/Delete App

```bash
# Stop app (VM masih ada, tidak bayar)
fly apps stop immapa-backend

# Delete app permanen
fly apps destroy immapa-backend
```

---

## URL Setelah Deploy

- **Backend API:** `https://immapa-backend.fly.dev/api`
- **Health check:** `https://immapa-backend.fly.dev/api/proker`
- **Dashboard Fly.io:** https://fly.io/dashboard

---

**Happy Deploying! 🚀**
