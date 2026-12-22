# Deploy Backend IMMAPA ke Render.com

Panduan deploy backend NestJS + Supabase ke Render.com (gratis selamanya, **tidak butuh kartu kredit**).

---

## Kelebihan Render Free

- ✅ **Gratis selamanya** (tidak butuh CC)
- ✅ **750 jam/bulan** (cukup 1 bulan penuh)
- ✅ **100GB bandwidth**
- ✅ Setup **sangat mudah** (connect GitHub langsung)
- ⚠️ Sleep setelah 15 menit idle (cold start ~30 detik)

---

## Step 1: Push Code ke GitHub

```bash
cd backend

# Init git jika belum
git init
git add .
git commit -m "Initial commit: Backend IMMAPA NestJS"

# Buat repo di GitHub, lalu push
git remote add origin https://github.com/USERNAME/web-kabinet-immapa.git
git branch -M main
git push -u origin main
```

---

## Step 2: Connect Render ke GitHub

1. Buka https://render.com
2. Sign up dengan **GitHub account**
3. Dashboard → **New** → **Web Service**
4. **Connect repository:** Pilih `web-kabinet-immapa`
5. **Root Directory:** `backend` (karena monorepo)

---

## Step 3: Konfigurasi Service

| Setting | Value |
|---------|-------|
| **Name** | `immapa-backend` |
| **Region** | Singapore |
| **Branch** | `main` |
| **Runtime** | Node |
| **Build Command** | `npm install && npx prisma generate && npm run build` |
| **Start Command** | `node dist/main.js` |
| **Plan** | **Free** |

---

## Step 4: Set Environment Variables

Di halaman **Environment**, tambahkan:

| Key | Value | Secret? |
|-----|-------|---------|
| `NODE_ENV` | `production` | ❌ |
| `PORT` | `3000` | ❌ |
| `DATABASE_URL` | `postgresql://postgres.ukqze...` | ✅ |
| `JWT_SECRET` | `LTGum4iWJS7h1y6C32xPROXengbzVdoa` | ✅ |
| `JWT_EXPIRES_IN` | `15m` | ❌ |
| `CORS_ORIGIN` | `http://localhost:5173` | ❌ |

**DATABASE_URL:** Paste dari Supabase (session mode, port 5432)

---

## Step 5: Deploy

1. Klik **Create Web Service**
2. Render akan otomatis:
   - Clone repo
   - Run build command
   - Deploy ke Singapore
   - Generate URL: `https://immapa-backend.onrender.com`

**Waktu deploy:** ~5-7 menit pertama kali

---

## Step 6: Push Database Schema

Setelah deploy berhasil, seed database:

```bash
cd backend

# Push schema ke Supabase
npx prisma db push

# Seed data awal (14 proker, unit, periode 2027)
npx prisma db seed
```

---

## Step 7: Test API

```bash
curl https://immapa-backend.onrender.com/api/proker
```

**Expected:**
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

## Step 8: Deploy Frontend ke Vercel

```bash
cd ../frontend

# Deploy
vercel --prod

# Set environment variable di Vercel dashboard:
# VITE_API_URL=https://immapa-backend.onrender.com/api
```

Atau tambah di `frontend/.env.production`:
```env
VITE_API_URL=https://immapa-backend.onrender.com/api
```

Lalu push ke GitHub (Vercel auto-deploy).

---

## Update Code

Setiap push ke `main` branch, Render **otomatis rebuild & deploy**:

```bash
git add .
git commit -m "Update: fitur baru"
git push origin main
```

Render akan:
1. Detect push
2. Rebuild (~3-5 menit)
3. Deploy otomatis

---

## Monitoring

### Lihat Logs
Dashboard → immapa-backend → **Logs**

### Cek Status
Dashboard → immapa-backend → **Events**

### Manual Redeploy
Dashboard → immapa-backend → **Manual Deploy** → **Deploy latest commit**

---

## Sleep & Cold Start

**Perilaku Free Tier:**
- Tidak ada traffic 15 menit → **sleep**
- Request pertama setelah sleep → **cold start ~30 detik**
- Request berikutnya → normal

**Workaround (optional):**
- Setup cron job ping setiap 10 menit: https://cron-job.org
- Target: `https://immapa-backend.onrender.com/api/proker?limit=1`
- Waktu: 08.00-17.00 WIB (jam kerja kabinet)

---

## Custom Domain (Opsional)

Jika punya domain `api.immapa-kabinet.com`:

1. Dashboard → immapa-backend → **Settings** → **Custom Domain**
2. Tambah `api.immapa-kabinet.com`
3. Update DNS:
   ```
   CNAME api immapa-backend.onrender.com
   ```
4. SSL otomatis aktif (Let's Encrypt)

---

## Troubleshooting

### Build Failed
Lihat logs, biasanya:
- `npm install` error → cek `package.json`
- `prisma generate` error → cek `schema.prisma`
- `npm run build` error → cek TypeScript error

### Deploy Success, Tapi API 500
```bash
# Lihat logs runtime
Dashboard → Logs

# Biasanya DATABASE_URL salah atau Prisma belum push
```

### CORS Error
Update `CORS_ORIGIN`:
```
Dashboard → Environment → Edit CORS_ORIGIN
Value: https://immapa-kabinet.vercel.app
```

### Cold Start Lambat
Upgrade ke **Starter Plan** ($7/bulan) untuk always-on tanpa sleep.

---

## Biaya (Free Tier)

| Resource | Limit | Kabinet IMMAPA |
|----------|-------|----------------|
| **750 jam/bulan** | 31 hari × 24 jam = 744 jam | ✅ Cukup |
| **100GB bandwidth** | Per bulan | ~60-80GB ✅ |
| **512MB RAM** | Per instance | ✅ |
| **Build minutes** | Unlimited | ✅ |

**Gratis selamanya** selama di bawah limit.

---

## URL Setelah Deploy

- **Backend API:** `https://immapa-backend.onrender.com/api`
- **Health check:** `https://immapa-backend.onrender.com/api/proker`
- **Dashboard:** https://dashboard.render.com

---

**Setup selesai! Backend gratis selamanya (dengan sleep 15 menit).** 🚀
