import { describe, it } from 'node:test'
import * as assert from 'node:assert/strict'
import {
  BadRequestException,
  ExecutionContext,
  ForbiddenException,
  HttpException,
  UnauthorizedException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtService } from '@nestjs/jwt'
import { Role } from '@prisma/client'
import type { JwtUser } from '../src/common/decorators/current-user.decorator'
import { JwtAuthGuard } from '../src/common/guards/jwt-auth.guard'
import { LoginThrottleGuard } from '../src/common/guards/login-throttle.guard'
import { assertUnitAccess } from '../src/common/guards/roles.guard'
import { validateUploadedFile } from '../src/common/utils/file-validator'
import {
  assertActivePeriod,
  isSafeFileUrl,
} from '../src/common/utils/security.utils'
import { getRequiredJwtSecret } from '../src/config/env.validation'

describe('IMMAPA Security Negative & Hardening Tests', () => {
  it('1. [403 Forbidden] Divisi Internal ditolak saat mencoba menulis data Divisi Seni Budaya', () => {
    const internalUser: JwtUser = {
      sub: 'u-internal',
      nim: '1101000007',
      nama: 'Divisi Internal',
      memberships: [{ unitId: 'internal', role: Role.DIVISI }],
    }

    assert.throws(
      () => assertUnitAccess(internalUser, 'senbud'),
      (err: unknown) =>
        err instanceof ForbiddenException && err.getStatus() === 403,
    )

    // Sebaliknya, akses ke divisi sendiri harus lulus
    assert.doesNotThrow(() => assertUnitAccess(internalUser, 'internal'))
  })

  it('2. [401 Unauthorized] Token JWT expired atau tidak valid ditolak oleh JwtAuthGuard', async () => {
    const secret = 'immapa-test-super-secret-key-2027'
    const jwtService = new JwtService({ secret })
    const config = new ConfigService({ JWT_SECRET: secret })
    const guard = new JwtAuthGuard(jwtService, config)

    // Token yang sudah expired
    const expiredToken = await jwtService.signAsync(
      { sub: 'u1', nim: '1101000001' },
      { expiresIn: '-10s' },
    )

    const fakeContext = {
      switchToHttp: () => ({
        getRequest: () => ({
          headers: { authorization: `Bearer ${expiredToken}` },
        }),
      }),
    } as unknown as ExecutionContext

    await assert.rejects(
      () => guard.canActivate(fakeContext),
      (err: unknown) =>
        err instanceof UnauthorizedException && err.getStatus() === 401,
    )
  })

  it('3. [400 Bad Request] Upload file .exe dan file .exe yang di-rename jadi .pdf (magic bytes palsu) ditolak', () => {
    // Magic bytes MZ (Windows PE executable)
    const exeBuffer = Buffer.from([0x4d, 0x5a, 0x90, 0x00, 0x03, 0x00])

    assert.throws(
      () => validateUploadedFile('malware.exe', exeBuffer),
      (err: unknown) =>
        err instanceof BadRequestException && err.getStatus() === 400,
    )

    // Spoofing ekstensi: file .exe diganti nama menjadi .pdf
    assert.throws(
      () => validateUploadedFile('surat-palsu.pdf', exeBuffer),
      (err: unknown) =>
        err instanceof BadRequestException && err.getStatus() === 400,
    )

    // File PDF asli (%PDF-1.4) harus lulus & diubah namanya menjadi UUID
    const validPdf = Buffer.from('%PDF-1.4\n%valid content')
    const result = validateUploadedFile('Proposal-Charity.pdf', validPdf)
    assert.match(
      result.storedName,
      /^[0-9a-f-]{36}\.pdf$/i,
      'Nama file tersimpan wajib UUID',
    )
  })

  it('4. [Fail-Fast] JWT_SECRET kosong atau "dev-secret" wajib melempar fatal error', () => {
    assert.throws(() => getRequiredJwtSecret(''))
    assert.throws(() => getRequiredJwtSecret('dev-secret'))
    assert.throws(() => getRequiredJwtSecret('short'))
    assert.equal(
      getRequiredJwtSecret('immapa-production-secret-key-2027'),
      'immapa-production-secret-key-2027',
    )
  })

  it('5. [429 Too Many Requests] Login throttle memblokir percobaan ke-6 dalam 15 menit', () => {
    const throttle = new LoginThrottleGuard()
    const key = '127.0.0.1:1101000001'
    const now = Date.now()

    for (let i = 0; i < 5; i++) {
      assert.doesNotThrow(() => throttle.checkKey(key, now))
    }

    assert.throws(
      () => throttle.checkKey(key, now + 1000),
      (err: unknown) =>
        err instanceof HttpException && err.getStatus() === 429,
    )
  })

  it('6. [403 Forbidden] Menulis data ke periode arsip (active: false) ditolak oleh assertActivePeriod', async () => {
    const fakePrisma = {
      period: {
        findUnique: async ({ where }: { where: { id: string } }) =>
          where.id === '2026'
            ? { id: '2026', active: false }
            : { id: '2027', active: true },
      },
    } as unknown as Parameters<typeof assertActivePeriod>[0]

    await assert.rejects(
      () => assertActivePeriod(fakePrisma, '2026'),
      (err: unknown) =>
        err instanceof ForbiddenException && err.getStatus() === 403,
    )
    await assert.doesNotReject(() => assertActivePeriod(fakePrisma, '2027'))
  })

  it('7. [Anti-Phishing/XSS] fileUrl eksternal, blob:, data: base64, atau javascript: ditolak, hanya /api/files/<uuid> yang diterima', () => {
    assert.equal(isSafeFileUrl('javascript:alert(1)'), false)
    assert.equal(isSafeFileUrl('https://evil-phishing.com/surat.pdf'), false)
    assert.equal(
      isSafeFileUrl('blob:http://localhost:5173/550e8400-e29b-41d4-a716-446655440000'),
      false,
    )
    assert.equal(isSafeFileUrl('data:image/jpeg;base64,/9j/4AAQSkZJRg=='), false)
    assert.equal(isSafeFileUrl('/api/files/../../.env'), false)
    assert.equal(
      isSafeFileUrl(
        '/api/files/550e8400-e29b-41d4-a716-446655440000.pdf',
      ),
      true,
    )
    assert.equal(
      isSafeFileUrl(
        '/api/files/550e8400-e29b-41d4-a716-446655440000.mp4',
      ),
      true,
    )
  })

  it('8. [Video Magic Bytes] MP4/WebM/MOV valid diterima, file teks yang di-rename .mp4 ditolak 400', () => {
    // Valid MP4 header: size(4) + 'ftyp' + 'isom'
    const validMp4 = Buffer.from([
      0x00, 0x00, 0x00, 0x18, 0x66, 0x74, 0x79, 0x70, 0x69, 0x73, 0x6f, 0x6d,
    ])
    const mp4Res = validateUploadedFile('undangan.mp4', validMp4)
    assert.equal(mp4Res.ext, '.mp4')

    // Valid WebM header: 1A 45 DF A3
    const validWebm = Buffer.from([0x1a, 0x45, 0xdf, 0xa3, 0x9f, 0x42])
    const webmRes = validateUploadedFile('undangan.webm', validWebm)
    assert.equal(webmRes.ext, '.webm')

    // Valid MOV header: size(4) + 'moov'
    const validMov = Buffer.from([
      0x00, 0x00, 0x00, 0x14, 0x6d, 0x6f, 0x6f, 0x76, 0x00, 0x00, 0x00, 0x08,
    ])
    const movRes = validateUploadedFile('undangan.mov', validMov)
    assert.equal(movRes.ext, '.mov')

    // Fake MP4 (text disguised as .mp4) -> must throw 400
    const fakeMp4 = Buffer.from('not a real mp4 file at all')
    assert.throws(
      () => validateUploadedFile('palsu.mp4', fakeMp4),
      (err: unknown) =>
        err instanceof BadRequestException && err.getStatus() === 400,
    )
  })
})
