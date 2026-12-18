import { MasterCategory, PrismaClient, Role, UnitType } from '@prisma/client'
import * as bcrypt from 'bcryptjs'

const prisma = new PrismaClient()

async function main() {
  console.log('Seeding database Web Kabinet IMMAPA...')

  // 1. Periods
  await prisma.period.upsert({
    where: { id: '2027' },
    update: {},
    create: {
      id: '2027',
      label: 'Periode 2027 (Aktif)',
      active: true,
      nomorSurat: 2,
      nomorMom: 1,
    },
  })

  await prisma.period.upsert({
    where: { id: '2026' },
    update: {},
    create: {
      id: '2026',
      label: 'Periode 2026 (Arsip)',
      active: false,
      nomorSurat: 0,
      nomorMom: 0,
    },
  })

  // 2. Units
  const units: Array<{ id: string; nama: string; type: UnitType }> = [
    { id: 'sekretaris', nama: 'Sekretaris', type: UnitType.INTI },
    { id: 'bendahara', nama: 'Bendahara', type: UnitType.INTI },
    { id: 'senbud', nama: 'Seni Budaya', type: UnitType.DIVISI },
    { id: 'pengmas', nama: 'Pengabdian Masyarakat', type: UnitType.DIVISI },
    { id: 'eksternal', nama: 'Eksternal', type: UnitType.DIVISI },
    { id: 'internal', nama: 'Internal', type: UnitType.DIVISI },
    { id: 'bisnis', nama: 'Bisnis & Kreatif', type: UnitType.DIVISI },
    { id: 'kominfo', nama: 'Kominfo', type: UnitType.DIVISI },
    { id: 'cendrawaku', nama: 'Cendrawaku (Inti)', type: UnitType.EVENT },
    { id: 'cendrawaku-sekretaris', nama: 'Sekretaris Cendrawaku', type: UnitType.EVENT },
    { id: 'cendrawaku-bendahara', nama: 'Bendahara Cendrawaku', type: UnitType.EVENT },
    { id: 'cendrawaku-logistik', nama: 'Cendrawaku · Logistik', type: UnitType.EVENT },
    { id: 'cendrawaku-acara', nama: 'Cendrawaku · Acara', type: UnitType.EVENT },
    { id: 'cendrawaku-danus', nama: 'Cendrawaku · Dana Usaha', type: UnitType.EVENT },
    { id: 'cendrawaku-pr', nama: 'Cendrawaku · Public Relation', type: UnitType.EVENT },
  ]

  for (const unit of units) {
    await prisma.unit.upsert({
      where: { id: unit.id },
      update: { nama: unit.nama, type: unit.type },
      create: unit,
    })
  }

  // 3. Demo Users (5 Core Roles) — bcrypt cost 12
  const passwordHash = await bcrypt.hash('immapa123', 12)
  const demoUsers: Array<{
    nim: string
    nama: string
    unitId: string
    role: Role
  }> = [
    { nim: '1101000001', nama: 'Ketua & Wakil (Demo)', unitId: '*', role: Role.KETUA_WAKIL },
    { nim: '1101000002', nama: 'Sekretaris Inti (Demo)', unitId: 'sekretaris', role: Role.SEKRETARIS_INTI },
    { nim: '1101000003', nama: 'Bendahara Inti (Demo)', unitId: 'bendahara', role: Role.BENDAHARA_INTI },
    { nim: '1101000004', nama: 'Divisi Seni Budaya (Demo)', unitId: 'senbud', role: Role.DIVISI },
    { nim: '1101000005', nama: 'Divisi Pengmas (Demo)', unitId: 'pengmas', role: Role.DIVISI },
    { nim: '1101000006', nama: 'Divisi Eksternal (Demo)', unitId: 'eksternal', role: Role.DIVISI },
    { nim: '1101000007', nama: 'Divisi Internal (Demo)', unitId: 'internal', role: Role.DIVISI },
    { nim: '1101000008', nama: 'Divisi Bisnis & Kreatif (Demo)', unitId: 'bisnis', role: Role.DIVISI },
    { nim: '1101000009', nama: 'Cendrawaku (Demo)', unitId: 'cendrawaku', role: Role.CENDRAWAKU },
    { nim: '1101000010', nama: 'Divisi Kominfo (Demo)', unitId: 'kominfo', role: Role.DIVISI },
  ]

  for (const u of demoUsers) {
    const user = await prisma.user.upsert({
      where: { nim: u.nim },
      update: {},
      create: {
        nim: u.nim,
        nama: u.nama,
        passwordHash,
        mustChangePassword: false,
        aktif: true,
      },
    })

    await prisma.membership.upsert({
      where: {
        userId_unitId_role: {
          userId: user.id,
          unitId: u.unitId,
          role: u.role,
        },
      },
      update: {},
      create: {
        userId: user.id,
        unitId: u.unitId,
        role: u.role,
      },
    })
  }

  // 4. 14 Program Kerja Awal (Kontrak Kerja 2027)
  const existingProkers = await prisma.proker.count({
    where: { periodId: '2027' },
  })

  if (existingProkers === 0) {
    await prisma.proker.createMany({
      data: [
        { periodId: '2027', unitId: 'internal', nama: 'Latihan Dasar Kepemimpinan (LDK)', mulai: '2027-03-20', selesai: '2027-03-21', tempat: 'Luar kampus' },
        { periodId: '2027', unitId: 'senbud', nama: 'Latihan Rutin Menari I, II, III', mulai: '2027-04-07', selesai: '2027-04-09', tempat: 'Dalam kampus' },
        { periodId: '2027', unitId: 'senbud', nama: 'Torang Bagoyang', mulai: '2027-04-10', selesai: null, tempat: 'Luar kampus' },
        { periodId: '2027', unitId: 'internal', nama: 'IMMAPA Belajar I (Pra-UTS Genap)', mulai: '2027-04-17', selesai: '2027-04-18', tempat: 'Dalam kampus' },
        { periodId: '2027', unitId: 'bisnis', nama: 'Workshop', mulai: '2027-05-08', selesai: null, tempat: 'Dalam kampus' },
        { periodId: '2027', unitId: 'eksternal', nama: 'Mangente', mulai: '2027-05-29', selesai: null, tempat: 'Luar kampus' },
        { periodId: '2027', unitId: 'pengmas', nama: 'Charity I', mulai: '2027-06-05', selesai: null, tempat: 'Luar kampus' },
        { periodId: '2027', unitId: 'internal', nama: 'IMMAPA Belajar II (Pra-UAS Genap)', mulai: '2027-06-12', selesai: '2027-06-13', tempat: 'Dalam kampus' },
        { periodId: '2027', unitId: 'senbud', nama: 'Nawi Arigi Pace Mace', mulai: '2027-09-18', selesai: null, tempat: 'Dalam kampus' },
        { periodId: '2027', unitId: 'pengmas', nama: 'Charity II', mulai: '2027-10-09', selesai: null, tempat: 'Luar kampus' },
        { periodId: '2027', unitId: 'internal', nama: 'IMMAPA Belajar III (Pra-UTS Ganjil)', mulai: '2027-10-30', selesai: '2027-10-31', tempat: 'Dalam kampus' },
        { periodId: '2027', unitId: 'senbud', nama: 'Latihan Rutin Menari IV, V, VI', mulai: '2027-11-10', selesai: '2027-11-12', tempat: 'Dalam kampus' },
        { periodId: '2027', unitId: 'cendrawaku', nama: 'Pra Event Cendrawaku', mulai: '2027-11-13', selesai: null, tempat: 'Luar kampus' },
        { periodId: '2027', unitId: 'cendrawaku', nama: 'Cendrawaku (Main Event)', mulai: '2027-11-20', selesai: null, tempat: 'Dalam kampus' },
      ],
    })
  }

  // 5. Master Data
  const masters: Array<{ category: MasterCategory; nama: string; dipakai: boolean }> = [
    { category: MasterCategory.JENIS_SURAT, nama: 'Proposal', dipakai: false },
    { category: MasterCategory.JENIS_SURAT, nama: 'LPJ', dipakai: false },
    { category: MasterCategory.JENIS_SURAT, nama: 'TAK', dipakai: false },
    { category: MasterCategory.JENIS_SURAT, nama: 'Surat Peminjaman', dipakai: true },
    { category: MasterCategory.JENIS_SURAT, nama: 'Surat Undangan', dipakai: true },
    { category: MasterCategory.JENIS_SURAT, nama: 'Surat Izin', dipakai: false },
    { category: MasterCategory.JENIS_SURAT, nama: 'Dispensasi', dipakai: false },
    { category: MasterCategory.JENIS_RAPAT, nama: 'Pleno', dipakai: true },
    { category: MasterCategory.JENIS_RAPAT, nama: 'Inti', dipakai: false },
    { category: MasterCategory.JENIS_RAPAT, nama: 'Divisi', dipakai: false },
    { category: MasterCategory.SUMBER_DANA, nama: 'DAP', dipakai: true },
    { category: MasterCategory.SUMBER_DANA, nama: 'Donasi', dipakai: false },
    { category: MasterCategory.SUMBER_DANA, nama: 'Sponsor', dipakai: false },
  ]

  for (const item of masters) {
    await prisma.masterItem.upsert({
      where: { category_nama: { category: item.category, nama: item.nama } },
      update: {},
      create: item,
    })
  }

  console.log('Seed selesai! Akun demo: NIM 1101000001-1101000009, password: immapa123')
}

main()
  .catch((err) => {
    console.error(err)
    process.exit(1)
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
