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
import { CreateMemberDto, parsePagination } from '../../common/dto/app.dto'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { RolesGuard } from '../../common/guards/roles.guard'
import { BCRYPT_COST } from '../../config/env.validation'
import { PrismaService } from '../../database/prisma.service'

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

    await this.prisma.activityLog.create({
      data: {
        periodId: '2027',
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

    await this.prisma.activityLog.create({
      data: {
        periodId: '2027',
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

    await this.prisma.activityLog.create({
      data: {
        periodId: '2027',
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

    await this.prisma.activityLog.create({
      data: {
        periodId: '2027',
        by: actor.nama,
        aksi: `Hapus akun anggota ${existing.nama} (${nim})`,
        modul: 'Anggota',
      },
    })

    return { ok: true, nim }
  }
}
