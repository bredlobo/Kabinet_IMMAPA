# Deploy Backend IMMAPA ke Azure App Service

Panduan lengkap deploy backend NestJS + Supabase PostgreSQL ke Azure for Students.

---

## Prasyarat

- [x] Azure for Students aktif ($100 kredit)
- [x] Supabase project + DATABASE_URL
- [x] Azure CLI terinstall: https://learn.microsoft.com/en-us/cli/azure/install-azure-cli
- [x] Git terinstall

---

## Step 1: Login Azure CLI

```bash
# Login ke akun Azure Student
az login

# Set subscription (jika punya lebih dari 1)
az account list --output table
az account set --subscription "<Subscription Name atau ID>"
```

---

## Step 2: Buat Resource Group

```bash
# Buat resource group (pilih region terdekat)
az group create \
  --name rg-immapa-kabinet \
  --location southeastasia
```

**Region options:**
- `southeastasia` (Singapore) - paling dekat Indonesia
- `eastasia` (Hong Kong)
- `japaneast` (Tokyo)

---

## Step 3: Buat App Service Plan

**Pilihan Tier:**

### A. Free Tier (F1) - Hemat Kredit
```bash
az appservice plan create \
  --name plan-immapa-free \
  --resource-group rg-immapa-kabinet \
  --sku F1 \
  --is-linux
```
**Cons:** 60 menit CPU/hari, 1GB RAM, 1GB disk - **TIDAK RECOMMENDED untuk production**

### B. Basic Tier (B1) - Recommended ✅
```bash
az appservice plan create \
  --name plan-immapa-basic \
  --resource-group rg-immapa-kabinet \
  --sku B1 \
  --is-linux
```
**Biaya:** ~$13/bulan dari kredit $100 (cukup 7 bulan)
**Spec:** 1 core, 1.75GB RAM, 10GB disk, always-on

---

## Step 4: Buat Web App (Backend)

```bash
az webapp create \
  --name immapa-backend \
  --resource-group rg-immapa-kabinet \
  --plan plan-immapa-basic \
  --runtime "NODE:20-lts"
```

**Note:** Nama `immapa-backend` harus **unik global**. Jika sudah dipakai, ganti jadi `immapa-backend-telkomuniv` atau tambah angka.

---

## Step 5: Set Environment Variables

```bash
# Generate JWT Secret (32 karakter random)
JWT_SECRET=$(openssl rand -base64 32)

# Set semua environment variables
az webapp config appsettings set \
  --name immapa-backend \
  --resource-group rg-immapa-kabinet \
  --settings \
    DATABASE_URL="postgresql://postgres.[ref]:[password]@aws-0-ap-southeast-1.pooler.supabase.com:6543/postgres?pgbouncer=true" \
    JWT_SECRET="$JWT_SECRET" \
    JWT_EXPIRES_IN="15m" \
    NODE_ENV="production" \
    PORT="8080" \
    CORS_ORIGIN="https://immapa-kabinet.vercel.app" \
    SCM_DO_BUILD_DURING_DEPLOYMENT="true"
```

**PENTING:** Ganti `DATABASE_URL` dengan connection string Supabase Anda (ambil dari Supabase Dashboard → Database Settings → Connection String → Session mode).

---

## Step 6: Configure Deployment

```bash
# Enable always-on (agar tidak sleep)
az webapp config set \
  --name immapa-backend \
  --resource-group rg-immapa-kabinet \
  --always-on true

# Set startup command
az webapp config set \
  --name immapa-backend \
  --resource-group rg-immapa-kabinet \
  --startup-file "node dist/main.js"
```

---

## Step 7: Deploy dari Local Git

### Metode A: Local Git Push (Recommended)

```bash
# Di folder backend, init git kalau belum
cd backend
git init

# Tambahkan Azure remote
az webapp deployment source config-local-git \
  --name immapa-backend \
  --resource-group rg-immapa-kabinet

# Output akan memberikan Git URL, contoh:
# https://immapa-backend.scm.azurewebsites.net/immapa-backend.git

# Set deployment credentials
az webapp deployment user set \
  --user-name immapa-deploy \
  --password "Password123!Secure"

# Add Azure remote & push
git remote add azure https://immapa-deploy@immapa-backend.scm.azurewebsites.net/immapa-backend.git
git add .
git commit -m "Initial Azure deployment"
git push azure main
```

### Metode B: Deploy dari GitHub (Alternatif)

```bash
# Jika code sudah di GitHub
az webapp deployment source config \
  --name immapa-backend \
  --resource-group rg-immapa-kabinet \
  --repo-url https://github.com/USERNAME/web-kabinet-immapa \
  --branch main \
  --manual-integration
```

---

## Step 8: Verifikasi Deployment

```bash
# Cek status app
az webapp show \
  --name immapa-backend \
  --resource-group rg-immapa-kabinet \
  --query state

# Lihat logs real-time
az webapp log tail \
  --name immapa-backend \
  --resource-group rg-immapa-kabinet

# Test endpoint
curl https://immapa-backend.azurewebsites.net/api/proker
```

**URL Backend:** `https://immapa-backend.azurewebsites.net/api`

---

## Step 9: Setup Database di Supabase

```bash
# Di folder backend lokal, push schema ke Supabase
npx prisma db push

# Seed data awal (14 proker, unit, periode 2027)
npx prisma db seed
```

Atau jalankan manual di Supabase SQL Editor:
```sql
-- Lihat isi prisma/seed.ts, copy query CREATE/INSERT ke Supabase
```

---

## Step 10: Deploy Frontend ke Vercel

```bash
cd ../frontend

# Install Vercel CLI
npm i -g vercel

# Deploy
vercel --prod

# Set environment variable di Vercel dashboard:
# VITE_API_URL=https://immapa-backend.azurewebsites.net/api
```

---

## Troubleshooting

### Error: "Application Error"
```bash
# Lihat logs detail
az webapp log tail --name immapa-backend --resource-group rg-immapa-kabinet

# Cek apakah build berhasil
az webapp deployment list-publishing-profiles \
  --name immapa-backend \
  --resource-group rg-immapa-kabinet
```

### Error: "Prisma Client not generated"
Tambahkan di `package.json`:
```json
{
  "scripts": {
    "postinstall": "prisma generate"
  }
}
```

### Error: "JWT_SECRET not set"
```bash
# Verifikasi env variables
az webapp config appsettings list \
  --name immapa-backend \
  --resource-group rg-immapa-kabinet
```

### CORS Error dari Frontend
Update CORS_ORIGIN:
```bash
az webapp config appsettings set \
  --name immapa-backend \
  --resource-group rg-immapa-kabinet \
  --settings CORS_ORIGIN="https://immapa-kabinet.vercel.app"
```

---

## Monitoring Biaya Azure

```bash
# Cek sisa kredit
az consumption budget list

# Lihat usage bulan ini
az consumption usage list \
  --start-date 2026-12-01 \
  --end-date 2026-12-31
```

**Estimasi biaya B1 tier:** ~$13/bulan = cukup untuk 7 bulan dari $100 kredit.

---

## Update Code (Push Perubahan)

```bash
# Di folder backend
git add .
git commit -m "Update: fitur baru"
git push azure main

# Azure otomatis rebuild & restart app
```

---

## Custom Domain (Optional)

Jika punya domain sendiri (misal: `api.immapa-kabinet.com`):

```bash
az webapp config hostname add \
  --webapp-name immapa-backend \
  --resource-group rg-immapa-kabinet \
  --hostname api.immapa-kabinet.com

# Enable SSL otomatis (Let's Encrypt)
az webapp config ssl bind \
  --name immapa-backend \
  --resource-group rg-immapa-kabinet \
  --certificate-thumbprint auto \
  --ssl-type SNI
```

---

## Checklist Deployment

- [ ] Azure login & subscription aktif
- [ ] Resource group dibuat (`rg-immapa-kabinet`)
- [ ] App Service Plan B1 running
- [ ] Web App dibuat (`immapa-backend`)
- [ ] Environment variables set (DATABASE_URL, JWT_SECRET, dll)
- [ ] Always-on enabled
- [ ] Code di-push ke Azure Git
- [ ] Database schema di-push ke Supabase (`prisma db push`)
- [ ] Seed data dijalankan (`prisma db seed`)
- [ ] Test endpoint `/api/proker` berhasil
- [ ] Frontend Vercel terhubung ke backend Azure
- [ ] Test login + upload file dari UI

---

## Biaya Estimasi (Azure Student $100/tahun)

| Resource | Tier | Biaya/bulan | Durasi dengan $100 |
|----------|------|-------------|-------------------|
| App Service | B1 | ~$13 | 7 bulan |
| App Service | F1 | Gratis | ❌ Tidak stabil |
| Database | Supabase | Gratis | ♾️ Unlimited |
| Storage | Supabase | Gratis 1GB | ♾️ |

**Rekomendasi:** Pakai B1 tier untuk stabilitas, cukup untuk 1 tahun kabinet (periode kabinet biasanya 6-12 bulan).

---

## Kontak Support

Jika ada error atau butuh bantuan:
1. Cek logs: `az webapp log tail`
2. Cek status: `az webapp show`
3. Restart app: `az webapp restart --name immapa-backend --resource-group rg-immapa-kabinet`

---

**Happy Deploying! 🚀**
