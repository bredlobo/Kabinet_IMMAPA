import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  ForbiddenException,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common'
import { Role } from '@prisma/client'
import * as bcrypt from 'bcryptjs'
import {
  CurrentUser,
  type JwtUser,
} from '../../common/decorators/current-user.decorator'
import { Roles } from '../../common/decorators/roles.decorator'
import {
  CreateMemberDto,
  ImportMembersDto,
  parsePagination,
  UpdateMemberDto,
} from '../../common/dto/app.dto'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { RolesGuard } from '../../common/guards/roles.guard'
import { getActivePeriodId } from '../../common/utils/security.utils'
import { BCRYPT_COST } from '../../config/env.validation'
import { PrismaService } from '../../database/prisma.service'

const GLOBAL_ROLES: Role[] = [Role.KETUA_WAKIL, Role.WAKIL_KETUA, Role.SEKJEN]

const ROLE_ALIASES: Record<string, Role> = {
  KETUA_WAKIL: Role.KETUA_WAKIL,
  'KETUA UMUM': Role.KETUA_WAKIL,
  KETUA: Role.KETUA_WAKIL,
  WAKIL_KETUA: Role.WAKIL_KETUA,
  'WAKIL KETUA UMUM': Role.WAKIL_KETUA,
  'WAKIL KETUA': Role.WAKIL_KETUA,
  SEKJEN: Role.SEKJEN,
  'SEKRETARIS JENDRAL': Role.SEKJEN,
  'SEKRETARIS JENDERAL': Role.SEKJEN,
  SEKRETARIS_INTI: Role.SEKRETARIS_INTI,
  'SEKRETARIS INTI': Role.SEKRETARIS_INTI,
  SEKRETARIS: Role.SEKRETARIS_INTI,
  BENDAHARA_INTI: Role.BENDAHARA_INTI,
  'BENDAHARA INTI': Role.BENDAHARA_INTI,
  BENDAHARA: Role.BENDAHARA_INTI,
  KADIV_KABINET: Role.KADIV_KABINET,
  'KETUA DIVISI': Role.KADIV_KABINET,
  'KEPALA DIVISI': Role.KADIV_KABINET,
  DIVISI: Role.DIVISI,
  'ANGGOTA DIVISI': Role.DIVISI,
  ANGGOTA: Role.DIVISI,
  KETUA_WAKIL_CENDRAWAKU: Role.KETUA_WAKIL_CENDRAWAKU,
  'KETUA CENDRAWAKU': Role.KETUA_WAKIL_CENDRAWAKU,
  WAKIL_CENDRAWAKU: Role.WAKIL_CENDRAWAKU,
  'WAKIL CENDRAWAKU': Role.WAKIL_CENDRAWAKU,
  'WAKIL KETUA CENDRAWAKU': Role.WAKIL_CENDRAWAKU,
  KADIV_CENDRAWAKU: Role.KADIV_CENDRAWAKU,
  'KEPALA DIVISI CENDRAWAKU': Role.KADIV_CENDRAWAKU,
  'KADIV CENDRAWAKU': Role.KADIV_CENDRAWAKU,
  CENDRAWAKU: Role.CENDRAWAKU,
  'PANITIA CENDRAWAKU': Role.CENDRAWAKU,
}

function parseRoleInput(raw?: string): Role | null {
  if (!raw?.trim()) return null
  const normalized = raw.trim().toUpperCase().replace(/\s+/g, ' ')
  return ROLE_ALIASES[normalized] ?? null
}

const CENDRAWAKU_ROLES: Role[] = [
  Role.CENDRAWAKU,
  Role.KADIV_CENDRAWAKU,
  Role.KETUA_WAKIL_CENDRAWAKU,
  Role.WAKIL_CENDRAWAKU,
]

function isCendrawakuUnit(unitId: string): boolean {
  return unitId === 'cendrawaku' || unitId.startsWith('cendrawaku-')
}

function assertCanManageTarget(
  actor: JwtUser,
  targetRole: Role,
  targetUnitId: string,
): void {
  if (
    actor.memberships.some(
      (m) =>
        m.role === Role.KETUA_WAKIL ||
        m.role === Role.WAKIL_KETUA ||
        m.role === Role.SEKJEN,
    )
  ) {
    return
  }

  if (
    actor.memberships.some(
      (m) =>
        m.role === Role.KETUA_WAKIL_CENDRAWAKU ||
        m.role === Role.WAKIL_CENDRAWAKU,
    )
  ) {
    if (CENDRAWAKU_ROLES.includes(targetRole) && isCendrawakuUnit(targetUnitId)) {
      return
    }
    throw new ForbiddenException(
      'Ketua & Wakil Cendrawaku hanya dapat mengelola panitia di lingkup Cendrawaku',
    )
  }

  const kadivCendrawakuUnits = actor.memberships
    .filter((m) => m.role === Role.KADIV_CENDRAWAKU)
    .map((m) => m.unitId)
  if (
    kadivCendrawakuUnits.length > 0 &&
    targetRole === Role.CENDRAWAKU &&
    kadivCendrawakuUnits.includes(targetUnitId)
  ) {
    return
  }

  const kadivKabinetUnits = actor.memberships
    .filter((m) => m.role === Role.KADIV_KABINET)
    .map((m) => m.unitId)
  if (
    kadivKabinetUnits.length > 0 &&
    targetRole === Role.DIVISI &&
    kadivKabinetUnits.includes(targetUnitId)
  ) {
    return
  }

  throw new ForbiddenException(
    'Anda hanya dapat mengelola anggota di divisi Anda sendiri',
  )
}

// Soft delete only: user dinonaktifkan lewat PATCH /:nim/toggle, tidak pernah hard delete
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('members')
export class MembersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(@Query('page') page = '1', @Query('limit') limit = '100') {
    const { skip, take } = parsePagination(page, limit)
    const users = await this.prisma.user.findMany({
      include: { memberships: true },
      orderBy: { nim: 'asc' },
      skip,
      take,
    })

    return users.map((u) => ({
      nim: u.nim,
      nama: u.nama,
      aktif: u.aktif,
      memberships: u.memberships.map((m) => ({
        unitId: m.unitId,
        role: m.role,
      })),
    }))
  }

  @Roles(
    Role.KETUA_WAKIL,
    Role.SEKJEN,
    Role.KADIV_KABINET,
    Role.KETUA_WAKIL_CENDRAWAKU,
    Role.KADIV_CENDRAWAKU,
  )
  @Post()
  async create(@CurrentUser() actor: JwtUser, @Body() body: CreateMemberDto) {
    const targetRole = body.role || Role.DIVISI
    const targetUnitId = body.unitId || 'internal'
    assertCanManageTarget(actor, targetRole, targetUnitId)

    const nim = body.nim.trim()
    const existing = await this.prisma.user.findUnique({ where: { nim } })
    if (existing) {
      throw new ConflictException(`NIM ${nim} sudah terdaftar di sistem`)
    }

    const tempPassword = '12345678'
    const passwordHash = await bcrypt.hash(tempPassword, BCRYPT_COST)

    const user = await this.prisma.user.create({
      data: {
        nim,
        nama: body.nama.trim(),
        passwordHash,
        mustChangePassword: true,
        aktif: true,
        memberships: {
          create: {
            unitId: targetUnitId,
            role: targetRole,
          },
        },
      },
      include: { memberships: true },
    })

    const periodId = await getActivePeriodId(this.prisma)
    await this.prisma.activityLog.create({
      data: {
        periodId,
        by: actor.nama,
        aksi: `Tambah anggota ${user.nama} (${user.nim})`,
        modul: 'Anggota',
      },
    })

    return {
      nim: user.nim,
      nama: user.nama,
      aktif: user.aktif,
      tempPassword,
      memberships: user.memberships,
    }
  }

  @Roles(Role.KETUA_WAKIL, Role.SEKJEN)
  @Post('import')
  async importMembers(
    @CurrentUser() actor: JwtUser,
    @Body() body: ImportMembersDto,
  ) {
    if (!body.rows || body.rows.length === 0) {
      throw new BadRequestException('Data impor kosong')
    }
    if (body.rows.length > 500) {
      throw new BadRequestException('Maksimal 500 baris per impor')
    }

    const [units, existingUsers, periodId] = await Promise.all([
      this.prisma.unit.findMany({ select: { id: true, nama: true } }),
      this.prisma.user.findMany({ select: { nim: true } }),
      getActivePeriodId(this.prisma),
    ])

    const validUnitIds = new Set(units.map((u) => u.id))
    const unitByLowerName = new Map(
      units.map((u) => [u.nama.toLowerCase(), u.id]),
    )
    const existingNims = new Set(existingUsers.map((u) => u.nim))
    const seenInBatch = new Set<string>()

    const failed: Array<{
      row: number
      nim: string
      nama: string
      reason: string
    }> = []
    const toCreate: Array<{
      nim: string
      nama: string
      role: Role
      unitId: string
    }> = []

    body.rows.forEach((raw, idx) => {
      const rowNum = raw.row ?? idx + 2
      const nim = String(raw.nim ?? '').trim()
      const nama = String(raw.nama ?? '').trim()
      const roleInput = raw.role?.trim() || raw.jabatan?.trim() || ''
      const role = parseRoleInput(roleInput)

      if (!/^\d{8,15}$/.test(nim)) {
        failed.push({
          row: rowNum,
          nim,
          nama,
          reason: 'NIM tidak valid (harus 8–15 digit angka)',
        })
        return
      }
      if (!nama) {
        failed.push({
          row: rowNum,
          nim,
          nama,
          reason: 'Nama lengkap wajib diisi',
        })
        return
      }
      if (!role) {
        failed.push({
          row: rowNum,
          nim,
          nama,
          reason: `Peran "${roleInput || '(kosong)'}" tidak dikenali`,
        })
        return
      }

      let unitId = String(raw.unitId ?? '').trim()
      if (GLOBAL_ROLES.includes(role)) {
        unitId = '*'
      } else {
        if (role === Role.SEKRETARIS_INTI && !unitId) unitId = 'sekretaris'
        if (role === Role.BENDAHARA_INTI && !unitId) unitId = 'bendahara'
        if (
          (role === Role.KETUA_WAKIL_CENDRAWAKU ||
            role === Role.WAKIL_CENDRAWAKU) &&
          !unitId
        ) {
          unitId = 'cendrawaku'
        }
        if (!validUnitIds.has(unitId)) {
          const matched = unitByLowerName.get(unitId.toLowerCase())
          if (matched) unitId = matched
        }
        if (!validUnitIds.has(unitId)) {
          failed.push({
            row: rowNum,
            nim,
            nama,
            reason: `Divisi/unit "${raw.unitId || '(kosong)'}" tidak valid`,
          })
          return
        }
      }

      if (seenInBatch.has(nim)) {
        failed.push({
          row: rowNum,
          nim,
          nama,
          reason: 'NIM duplikat di dalam file Excel',
        })
        return
      }
      if (existingNims.has(nim)) {
        failed.push({
          row: rowNum,
          nim,
          nama,
          reason: 'NIM sudah terdaftar di sistem',
        })
        return
      }

      seenInBatch.add(nim)
      toCreate.push({ nim, nama, role, unitId })
    })

    const tempPassword = '12345678'
    const passwordHash =
      toCreate.length > 0 ? await bcrypt.hash(tempPassword, BCRYPT_COST) : ''

    const createdMembers: Array<{
      nim: string
      nama: string
      aktif: boolean
      memberships: Array<{ unitId: string; role: Role }>
    }> = []

    if (toCreate.length > 0) {
      await this.prisma.$transaction(async (tx) => {
        for (const item of toCreate) {
          const created = await tx.user.create({
            data: {
              nim: item.nim,
              nama: item.nama,
              passwordHash,
              mustChangePassword: true,
              aktif: true,
              memberships: {
                create: { unitId: item.unitId, role: item.role },
              },
            },
            include: { memberships: true },
          })
          createdMembers.push({
            nim: created.nim,
            nama: created.nama,
            aktif: created.aktif,
            memberships: created.memberships.map((m) => ({
              unitId: m.unitId,
              role: m.role,
            })),
          })
        }

        await tx.activityLog.create({
          data: {
            periodId,
            by: actor.nama,
            aksi: `Impor Excel anggota: ${createdMembers.length} berhasil, ${failed.length} gagal`,
            modul: 'Anggota',
          },
        })
      })
    }

    return {
      total: body.rows.length,
      created: createdMembers.length,
      failedCount: failed.length,
      tempPassword,
      createdMembers,
      failed,
    }
  }

  @Roles(Role.KETUA_WAKIL, Role.SEKJEN)
  @Patch(':nim')
  async updateMember(
    @CurrentUser() actor: JwtUser,
    @Param('nim') nim: string,
    @Body() body: UpdateMemberDto,
  ) {
    const existing = await this.prisma.user.findUnique({
      where: { nim },
      include: { memberships: true },
    })
    if (!existing) throw new NotFoundException('Akun anggota tidak ditemukan')

    const nextUnitId = GLOBAL_ROLES.includes(body.role)
      ? '*'
      : body.unitId.trim()

    if (!GLOBAL_ROLES.includes(body.role)) {
      const unitExists = await this.prisma.unit.findUnique({
        where: { id: nextUnitId },
      })
      if (!unitExists) {
        throw new BadRequestException(`Divisi/unit "${nextUnitId}" tidak valid`)
      }
    }

    // Cegah admin menurunkan dirinya sendiri jika ia satu-satunya Ketua/Wakil aktif
    const wasAdmin = existing.memberships.some(
      (m) => m.role === Role.KETUA_WAKIL || m.role === Role.WAKIL_KETUA,
    )
    const staysAdmin =
      body.role === Role.KETUA_WAKIL || body.role === Role.WAKIL_KETUA
    if (wasAdmin && !staysAdmin) {
      const otherAdmins = await this.prisma.user.count({
        where: {
          aktif: true,
          id: { not: existing.id },
          memberships: {
            some: { role: { in: [Role.KETUA_WAKIL, Role.WAKIL_KETUA] } },
          },
        },
      })
      if (otherAdmins === 0) {
        throw new BadRequestException(
          'Tidak dapat mengubah peran Ketua/Wakil aktif terakhir agar sistem tidak terkunci',
        )
      }
    }

    const periodId = await getActivePeriodId(this.prisma)

    const updated = await this.prisma.$transaction(async (tx) => {
      await tx.membership.deleteMany({ where: { userId: existing.id } })
      const u = await tx.user.update({
        where: { id: existing.id },
        data: {
          ...(body.nama?.trim() ? { nama: body.nama.trim() } : {}),
          memberships: {
            create: { unitId: nextUnitId, role: body.role },
          },
        },
        include: { memberships: true },
      })

      await tx.activityLog.create({
        data: {
          periodId,
          by: actor.nama,
          aksi: `Ubah peran/divisi ${u.nama} (${u.nim}) → ${body.role} (${nextUnitId})`,
          modul: 'Anggota',
        },
      })

      return u
    })

    return {
      nim: updated.nim,
      nama: updated.nama,
      aktif: updated.aktif,
      memberships: updated.memberships.map((m) => ({
        unitId: m.unitId,
        role: m.role,
      })),
    }
  }

  @Roles(
    Role.KETUA_WAKIL,
    Role.SEKJEN,
    Role.KADIV_KABINET,
    Role.KETUA_WAKIL_CENDRAWAKU,
    Role.KADIV_CENDRAWAKU,
  )
  @Patch(':nim/toggle')
  async toggle(@CurrentUser() actor: JwtUser, @Param('nim') nim: string) {
    const existing = await this.prisma.user.findUniqueOrThrow({
      where: { nim },
      include: { memberships: true },
    })
    for (const m of existing.memberships) {
      assertCanManageTarget(actor, m.role, m.unitId)
    }
    const updated = await this.prisma.user.update({
      where: { nim },
      data: { aktif: !existing.aktif },
    })

    const periodId = await getActivePeriodId(this.prisma)
    await this.prisma.activityLog.create({
      data: {
        periodId,
        by: actor.nama,
        aksi: `Soft-delete / ubah status anggota ${nim} → ${updated.aktif ? 'Aktif' : 'Nonaktif'}`,
        modul: 'Anggota',
      },
    })

    return { nim: updated.nim, aktif: updated.aktif }
  }

  @Roles(
    Role.KETUA_WAKIL,
    Role.SEKJEN,
    Role.KADIV_KABINET,
    Role.KETUA_WAKIL_CENDRAWAKU,
    Role.KADIV_CENDRAWAKU,
  )
  @Post(':nim/reset-password')
  async resetPassword(
    @CurrentUser() actor: JwtUser,
    @Param('nim') nim: string,
  ) {
    const existing = await this.prisma.user.findUniqueOrThrow({
      where: { nim },
      include: { memberships: true },
    })
    for (const m of existing.memberships) {
      assertCanManageTarget(actor, m.role, m.unitId)
    }
    const tempPassword = '12345678'
    const passwordHash = await bcrypt.hash(tempPassword, BCRYPT_COST)

    await this.prisma.user.update({
      where: { nim },
      data: { passwordHash, mustChangePassword: true },
    })

    const periodId = await getActivePeriodId(this.prisma)
    await this.prisma.activityLog.create({
      data: {
        periodId,
        by: actor.nama,
        aksi: `Reset password anggota ${nim}`,
        modul: 'Anggota',
      },
    })

    return { nim, tempPassword }
  }

  @Roles(Role.KETUA_WAKIL, Role.SEKJEN)
  @Delete(':nim')
  async remove(@CurrentUser() actor: JwtUser, @Param('nim') nim: string) {
    if (actor.nim === nim) {
      throw new BadRequestException('Tidak dapat menghapus akun Anda sendiri')
    }

    const existing = await this.prisma.user.findUnique({ where: { nim } })
    if (!existing) throw new NotFoundException('Akun anggota tidak ditemukan')

    await this.prisma.$transaction(async (tx) => {
      await tx.membership.deleteMany({ where: { userId: existing.id } })
      await tx.user.delete({ where: { id: existing.id } })
    })

    const periodId = await getActivePeriodId(this.prisma)
    await this.prisma.activityLog.create({
      data: {
        periodId,
        by: actor.nama,
        aksi: `Hapus akun anggota ${existing.nama} (${nim})`,
        modul: 'Anggota',
      },
    })

    return { ok: true, nim }
  }
}
