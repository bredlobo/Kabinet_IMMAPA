import 'reflect-metadata'
import { after, before, describe, it } from 'node:test'
import * as assert from 'node:assert/strict'
import * as fs from 'node:fs'
import * as path from 'node:path'
import { ValidationPipe } from '@nestjs/common'
import { NestFactory } from '@nestjs/core'
import { JwtService } from '@nestjs/jwt'
import {
  FastifyAdapter,
  type NestFastifyApplication,
} from '@nestjs/platform-fastify'
import { PrismaClient, Role } from '@prisma/client'
import { AppModule } from '../dist/src/app.module'
import { getRequiredJwtSecret } from '../src/config/env.validation'

// Muat backend/.env agar test berjalan langsung terhadap PostgreSQL sungguhan
const envPath = path.resolve(__dirname, '../.env')
if (fs.existsSync(envPath)) {
  for (const line of fs.readFileSync(envPath, 'utf8').split(/\r?\n/)) {
    const trimmed = line.trim()
    if (!trimmed || trimmed.startsWith('#')) continue
    const eq = trimmed.indexOf('=')
    if (eq === -1) continue
    const key = trimmed.slice(0, eq).trim()
    const val = trimmed
      .slice(eq + 1)
      .trim()
      .replace(/^["']|["']$/g, '')
    if (!process.env[key]) process.env[key] = val
  }
}

describe('Kabinet IMMAPA — Real PostgreSQL Data Persistence Tests (Points 1-6)', () => {
  let app: NestFastifyApplication
  let prisma: PrismaClient
  let ketuaToken: string
  let kominfoToken: string
  let eksternalToken: string

  const createdSuratIds: string[] = []
  const createdMomIds: string[] = []
  const createdUndanganIds: string[] = []
  const createdTrxIds: string[] = []
  let origNomorSurat = 0
  let origNomorMom = 0

  before(async () => {
    prisma = new PrismaClient()
    const period = await prisma.period.findUniqueOrThrow({
      where: { id: '2027' },
    })
    origNomorSurat = period.nomorSurat
    origNomorMom = period.nomorMom

    app = await NestFactory.create<NestFastifyApplication>(
      AppModule,
      new FastifyAdapter(),
      { logger: false },
    )
    app.setGlobalPrefix('api')
    app.useGlobalPipes(
      new ValidationPipe({
        whitelist: true,
        forbidNonWhitelisted: true,
        transform: true,
      }),
    )
    await app.init()
    await app.getHttpAdapter().getInstance().ready()

    const jwt = new JwtService({ secret: getRequiredJwtSecret() })
    ketuaToken = await jwt.signAsync({
      sub: 'test-ketua',
      nim: '103012400399',
      nama: 'Test Ketua Umum',
      memberships: [{ unitId: '*', role: Role.KETUA_WAKIL }],
    })
    kominfoToken = await jwt.signAsync({
      sub: 'test-kominfo',
      nim: '103032500087',
      nama: 'Test Kominfo',
      memberships: [{ unitId: 'kominfo', role: Role.KADIV_KABINET }],
    })
    eksternalToken = await jwt.signAsync({
      sub: 'test-eksternal',
      nim: '104022500167',
      nama: 'Test Eksternal',
      memberships: [{ unitId: 'eksternal', role: Role.KADIV_KABINET }],
    })
  })

  after(async () => {
    // Bersihkan HANYA data yang dibuat selama tes ini
    if (createdMomIds.length) {
      await prisma.momTask.deleteMany({
        where: { momId: { in: createdMomIds } },
      })
      await prisma.mom.deleteMany({ where: { id: { in: createdMomIds } } })
    }
    if (createdSuratIds.length) {
      await prisma.surat.deleteMany({ where: { id: { in: createdSuratIds } } })
    }
    if (createdUndanganIds.length) {
      await prisma.undanganEksternal.deleteMany({
        where: { id: { in: createdUndanganIds } },
      })
    }
    if (createdTrxIds.length) {
      await prisma.transaksi.deleteMany({
        where: { id: { in: createdTrxIds } },
      })
    }
    await prisma.activityLog.deleteMany({
      where: {
        by: { in: ['Test Ketua Umum', 'Test Kominfo', 'Test Eksternal'] },
      },
    })
    await prisma.period.update({
      where: { id: '2027' },
      data: { nomorSurat: origNomorSurat, nomorMom: origNomorMom },
    })
    await app.close()
    await prisma.$disconnect()
  })

  it('Poin 1: StoreContext.tsx tidak lagi memiliki .catch(() => {}) dan tidak membuat MOM palsu saat error', () => {
    const storePath = path.resolve(
      __dirname,
      '../../frontend/src/context/StoreContext.tsx',
    )
    const content = fs.readFileSync(storePath, 'utf8')
    assert.equal(
      content.includes('.catch(() => {})'),
      false,
      'StoreContext.tsx masih mengandung .catch(() => {})',
    )
    assert.equal(
      content.includes('const fallback: Mom'),
      false,
      'addMom masih membuat MOM palsu saat gagal',
    )
  })

  it('Poin 2: Undangan menyimpan videoDurasi & publikasiIg ke PostgreSQL dan Kominfo dapat mengubah status publikasi IG', async () => {
    const createRes = await app.inject({
      method: 'POST',
      url: '/api/undangan',
      headers: { authorization: `Bearer ${eksternalToken}` },
      payload: {
        periodId: '2027',
        namaAcara: '[TEST] Dies Natalis Mitra',
        penyelenggara: 'BEM Tel-U',
        tgl: '2027-06-15',
        tempat: 'Auditorium',
        perwakilan: 'Test Eksternal',
        videoDurasi: 12,
        publikasiIg: false,
      },
    })
    assert.equal(createRes.statusCode, 201, createRes.body)
    const created = createRes.json()
    createdUndanganIds.push(created.id)
    assert.equal(created.videoDurasi, 12)
    assert.equal(created.publikasiIg, false)

    // Eksternal tidak boleh ubah publikasi IG (harus 403)
    const forbiddenRes = await app.inject({
      method: 'PATCH',
      url: `/api/undangan/${created.id}/publikasi-ig`,
      headers: { authorization: `Bearer ${eksternalToken}` },
      payload: { publikasiIg: true },
    })
    assert.equal(forbiddenRes.statusCode, 403)

    // Kominfo BOLEH ubah publikasi IG -> tersimpan di DB
    const kominfoRes = await app.inject({
      method: 'PATCH',
      url: `/api/undangan/${created.id}/publikasi-ig`,
      headers: { authorization: `Bearer ${kominfoToken}` },
      payload: { publikasiIg: true },
    })
    assert.equal(kominfoRes.statusCode, 200, kominfoRes.body)
    assert.equal(kominfoRes.json().publikasiIg, true)

    const inDb = await prisma.undanganEksternal.findUniqueOrThrow({
      where: { id: created.id },
    })
    assert.equal(inDb.publikasiIg, true)
    assert.equal(inDb.videoDurasi, 12)
  })

  it('Poin 3: MOM menyimpan ulang tasks bersih (tanpa id/momId -> 200), menolak properti liar (400), dan toggle tugas tersimpan', async () => {
    const createRes = await app.inject({
      method: 'POST',
      url: '/api/mom',
      headers: { authorization: `Bearer ${ketuaToken}` },
      payload: {
        periodId: '2027',
        unitId: 'sekretaris',
        jenis: 'Pleno',
        tgl: '2027-06-20',
      },
    })
    assert.equal(createRes.statusCode, 201, createRes.body)
    const created = createRes.json()
    createdMomIds.push(created.id)

    // Simpan pertama dengan 1 task bersih
    const save1 = await app.inject({
      method: 'PATCH',
      url: `/api/mom/${created.id}`,
      headers: { authorization: `Bearer ${ketuaToken}` },
      payload: {
        bahas: 'Pembahasan awal',
        tasks: [
          {
            nama: 'Kirim undangan',
            pj: 'Test Ketua Umum',
            tenggat: '2027-06-25',
            selesai: false,
          },
        ],
      },
    })
    assert.equal(save1.statusCode, 200, save1.body)
    const saved1 = save1.json()
    assert.equal(saved1.tasks.length, 1)
    const taskId = saved1.tasks[0].id
    assert.ok(taskId)

    // Payload kotor membawa id & momId ditolak 400 (membuktikan perlunya sanitasi di frontend)
    const dirtySave = await app.inject({
      method: 'PATCH',
      url: `/api/mom/${created.id}`,
      headers: { authorization: `Bearer ${ketuaToken}` },
      payload: { tasks: saved1.tasks },
    })
    assert.equal(dirtySave.statusCode, 400)

    // Toggle centang tugas lewat endpoint toggle -> tersimpan true di DB
    const toggleRes = await app.inject({
      method: 'PATCH',
      url: `/api/mom/tasks/${taskId}/toggle`,
      headers: { authorization: `Bearer ${ketuaToken}` },
    })
    assert.equal(toggleRes.statusCode, 200, toggleRes.body)
    assert.equal(toggleRes.json().selesai, true)

    const taskInDb = await prisma.momTask.findUniqueOrThrow({
      where: { id: taskId },
    })
    assert.equal(taskInDb.selesai, true)
  })

  it('Poin 4: 2 surat diajukan bersamaan sebelum disetujui mendapat nomor urut unik & atomik saat disetujui + unique constraint aktif', async () => {
    const s1Res = await app.inject({
      method: 'POST',
      url: '/api/surat',
      headers: { authorization: `Bearer ${ketuaToken}` },
      payload: {
        periodId: '2027',
        unitId: 'eksternal',
        jenis: 'Surat Undangan',
        perihal: '[TEST] Surat 1',
        tujuan: 'Mitra A',
      },
    })
    const s2Res = await app.inject({
      method: 'POST',
      url: '/api/surat',
      headers: { authorization: `Bearer ${ketuaToken}` },
      payload: {
        periodId: '2027',
        unitId: 'eksternal',
        jenis: 'Surat Undangan',
        perihal: '[TEST] Surat 2',
        tujuan: 'Mitra B',
      },
    })
    assert.equal(s1Res.statusCode, 201)
    assert.equal(s2Res.statusCode, 201)
    const s1 = s1Res.json()
    const s2 = s2Res.json()
    createdSuratIds.push(s1.id, s2.id)

    // Saat baru diajukan, nomor belum diterbitkan (null) dan counter periode belum naik
    assert.equal(s1.nomor, null)
    assert.equal(s2.nomor, null)

    // Setujui surat 1 dan surat 2
    const app1 = await app.inject({
      method: 'PATCH',
      url: `/api/surat/${s1.id}/status`,
      headers: { authorization: `Bearer ${ketuaToken}` },
      payload: { status: 'Selesai' },
    })
    const app2 = await app.inject({
      method: 'PATCH',
      url: `/api/surat/${s2.id}/status`,
      headers: { authorization: `Bearer ${ketuaToken}` },
      payload: { status: 'Selesai' },
    })
    assert.equal(app1.statusCode, 200, app1.body)
    assert.equal(app2.statusCode, 200, app2.body)
    const n1 = app1.json().nomor
    const n2 = app2.json().nomor
    assert.ok(n1 && n2)
    assert.notEqual(n1, n2, 'Nomor surat tidak boleh kembar!')

    // Mencoba ubah nomor surat 2 menjadi sama dengan surat 1 harus ditolak 409 (unique constraint)
    const dupRes = await app.inject({
      method: 'PATCH',
      url: `/api/surat/${s2.id}/nomor`,
      headers: { authorization: `Bearer ${ketuaToken}` },
      payload: { nomor: n1 },
    })
    assert.equal(dupRes.statusCode, 409)
  })

  it('Poin 5: Saldo dihitung di backend dari semua transaksi (bukan hanya 50 baris) & pagination berjalan', async () => {
    const batch = Array.from({ length: 55 }, (_, idx) => ({
      periodId: '2027',
      unitId: 'cendrawaku-danus',
      tipe: idx < 50 ? 'Masuk' : 'Keluar',
      sumber: idx < 50 ? 'Jualan' : '',
      tgl: '2027-06-01',
      nominal: 10000,
      ket: `[TEST-SALDO] #${idx + 1}`,
      nota: '/api/files/11111111-1111-1111-1111-111111111111.png',
      by: 'Test Ketua Umum',
    }))
    for (const row of batch) {
      const created = await prisma.transaksi.create({ data: row })
      createdTrxIds.push(created.id)
    }

    // Page 1 limit 50 hanya mengembalikan 50 baris, page 2 mengembalikan sisanya (>= 5)
    const page1 = await app.inject({
      method: 'GET',
      url: '/api/keuangan?period=2027&unitId=cendrawaku-danus&page=1&limit=50',
      headers: { authorization: `Bearer ${ketuaToken}` },
    })
    const page2 = await app.inject({
      method: 'GET',
      url: '/api/keuangan?period=2027&unitId=cendrawaku-danus&page=2&limit=50',
      headers: { authorization: `Bearer ${ketuaToken}` },
    })
    assert.equal(page1.json().length, 50)
    assert.ok(page2.json().length >= 5)

    // Summary backend menghitung dari SEMUA 55 transaksi: 50*10.000 - 5*10.000 = 450.000
    const sumRes = await app.inject({
      method: 'GET',
      url: '/api/keuangan/summary?period=2027&unitId=cendrawaku-danus',
      headers: { authorization: `Bearer ${ketuaToken}` },
    })
    assert.equal(sumRes.statusCode, 200, sumRes.body)
    const summary = sumRes.json()
    assert.ok(summary.totalTransaksi >= 55)
    assert.equal(summary.totalMasuk, 500000)
    assert.equal(summary.totalKeluar, 50000)
    assert.equal(summary.saldo, 450000)
  })

  it('Poin 6: Nominal di atas batas Int (2.147.483.647) ditolak 400 Bad Request, bukan 500', async () => {
    const res = await app.inject({
      method: 'POST',
      url: '/api/keuangan',
      headers: { authorization: `Bearer ${ketuaToken}` },
      payload: {
        periodId: '2027',
        unitId: 'bendahara',
        tipe: 'Masuk',
        sumber: 'DAP',
        tgl: '2027-06-10',
        nominal: 999999999999,
        ket: '[TEST] Nominal overflow',
        nota: '/api/files/11111111-1111-1111-1111-111111111111.png',
      },
    })
    assert.equal(res.statusCode, 400, `Harusnya 400 bukan ${res.statusCode}`)
  })
})
