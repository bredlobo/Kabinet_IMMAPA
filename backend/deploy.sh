#!/bin/bash

# Azure App Service deployment script for NestJS backend

echo "===== Azure Deployment: IMMAPA Backend ====="

# 1. Install dependencies
echo "Installing dependencies..."
npm ci --only=production

# 2. Generate Prisma Client
echo "Generating Prisma Client..."
npx prisma generate

# 3. Build TypeScript
echo "Building NestJS app..."
npm run build

# 4. Push database schema (hanya jika DATABASE_URL ada)
if [ -n "$DATABASE_URL" ]; then
  echo "Pushing Prisma schema to database..."
  npx prisma db push --accept-data-loss || echo "Warning: db push failed or skipped"
fi

echo "===== Deployment Complete ====="
