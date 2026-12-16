import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common'
import { Role } from '@prisma/client'
import * as bcrypt from 'bcryptjs'
import {
  CurrentUser,
  type JwtUser,
} from '../../common/decorators/current-user.decorator'
import { Roles } from '../../common/decorators/roles.decorator'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { RolesGuard } from '../../common/guards/roles.guard'
import { PrismaService } from '../../database/prisma.service'

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('members')
export class MembersController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list() {
    const users = await this.prisma.user.findMany({
      include: { memberships: true },
      orderBy: { nim: 'asc' },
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

  @Roles(Role.KETUA_WAKIL)
  @Post()
  async create(
    @CurrentUser() actor: JwtUser,
    @Body()
    body: {
      nim: string
      nama: string
      unitId?: string
      role?: Role
    },
  ) {
    const tempPassword = Math.random().toString(36).slice(2, 10) + 'A1'
    const passwordHash = await bcrypt.hash(tempPassword, 10)

    const user = await this.prisma.user.create({
      data: {
        nim: body.nim.trim(),
        nama: body.nama.trim(),
        passwordHash,
        mustChangePassword: true,
        aktif: true,
        memberships: {
          create: {
            unitId: body.unitId || 'internal',
            role: body.role || Role.DIVISI,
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

  @Roles(Role.KETUA_WAKIL)
  @Patch(':nim/toggle')
  async toggle(@CurrentUser() actor: JwtUser, @Param('nim') nim: string) {
    const existing = await this.prisma.user.findUniqueOrThrow({
      where: { nim },
    })
    const updated = await this.prisma.user.update({
      where: { nim },
      data: { aktif: !existing.aktif },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId: '2027',
        by: actor.nama,
        aksi: `Ubah status anggota ${nim} → ${updated.aktif ? 'Aktif' : 'Nonaktif'}`,
        modul: 'Anggota',
      },
    })

    return { nim: updated.nim, aktif: updated.aktif }
  }

  @Roles(Role.KETUA_WAKIL)
  @Post(':nim/reset-password')
  async resetPassword(
    @CurrentUser() actor: JwtUser,
    @Param('nim') nim: string,
  ) {
    const tempPassword = Math.random().toString(36).slice(2, 10) + 'A1'
    const passwordHash = await bcrypt.hash(tempPassword, 10)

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
}
