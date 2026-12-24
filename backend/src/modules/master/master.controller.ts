import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common'
import { MasterCategory, Prisma, Role } from '@prisma/client'
import * as bcrypt from 'bcryptjs'
import {
  CurrentUser,
  type JwtUser,
} from '../../common/decorators/current-user.decorator'
import { Roles } from '../../common/decorators/roles.decorator'
import {
  ClosePeriodDto,
  CreateMasterItemDto,
  parsePagination,
  UpdateCountersDto,
} from '../../common/dto/app.dto'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { RolesGuard } from '../../common/guards/roles.guard'
import {
  getActivePeriodId,
  resolvePeriodId,
} from '../../common/utils/security.utils'
import { BCRYPT_COST } from '../../config/env.validation'
import { PrismaService } from '../../database/prisma.service'

@Controller('master')
export class MasterController {
  constructor(private readonly prisma: PrismaService) {}

  // Publik: dibutuhkan juga di halaman transparansi publik agar tidak hardcode tahun periode
  @Get('periods')
  listPeriods() {
    return this.prisma.period.findMany({ orderBy: [{ active: 'desc' }, { id: 'desc' }] })
  }

  @Get('periods/active')
  async getActivePeriod() {
    const active = await this.prisma.period.findFirst({
      where: { active: true },
      orderBy: { createdAt: 'desc' },
    })
    if (active) return active
    return this.prisma.period.findFirst({ orderBy: { createdAt: 'desc' } })
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.KETUA_WAKIL)
  @Post('periods/close')
  async closePeriod(
    @CurrentUser() actor: JwtUser,
    @Body() body: ClosePeriodDto,
  ) {
    if (body.confirmationText.trim().toUpperCase() !== 'TUTUP PERIODE') {
      throw new BadRequestException(
        'Konfirmasi tidak cocok. Ketik persis "TUTUP PERIODE" untuk melanjutkan.',
      )
    }

    const newPeriodId = body.newPeriodId.trim()
    const newPeriodLabel = body.newPeriodLabel.trim()
    const adminNim = body.adminNim.trim()
    const adminNama = body.adminNama.trim()
    const rawPassword = body.adminPassword?.trim() || '12345678'
    const passwordHash = await bcrypt.hash(rawPassword, BCRYPT_COST)

    return this.prisma.$transaction(
      async (tx) => {
        const activePeriods = await tx.period.findMany({
          where: { active: true },
        })
        if (activePeriods.length === 0) {
          throw new BadRequestException(
            'Tidak ada periode aktif yang dapat ditutup.',
          )
        }

        const existingNew = await tx.period.findUnique({
          where: { id: newPeriodId },
        })
        if (existingNew) {
          throw new ConflictException(
            `Periode "${newPeriodId}" sudah ada di database.`,
          )
        }

        // 1. Arsipkan semua periode aktif sebelumnya
        for (const p of activePeriods) {
          const archivedLabel = p.label.includes('(Aktif)')
            ? p.label.replace('(Aktif)', '(Arsip)')
            : `${p.label} (Arsip)`
          await tx.period.update({
            where: { id: p.id },
            data: { active: false, label: archivedLabel },
          })
          await tx.activityLog.create({
            data: {
              periodId: p.id,
              by: actor.nama,
              aksi: `Menutup & mengarsipkan periode ${p.id} → membuka periode ${newPeriodId}`,
              modul: 'Pengaturan',
            },
          })
        }

        // 2. Buat periode baru dengan nomor surat & MOM di-reset ke 0
        const newPeriod = await tx.period.create({
          data: {
            id: newPeriodId,
            label: newPeriodLabel,
            active: true,
            nomorSurat: 0,
            nomorMom: 0,
          },
        })

        // 3. Nonaktifkan seluruh pengurus lama
        const deactivated = await tx.user.updateMany({
          data: { aktif: false },
        })

        // 4. Buat atau aktifkan akun admin baru agar tidak ada yang terkunci di luar
        const existingAdmin = await tx.user.findUnique({
          where: { nim: adminNim },
        })
        let adminUser
        if (existingAdmin) {
          await tx.membership.deleteMany({
            where: { userId: existingAdmin.id },
          })
          adminUser = await tx.user.update({
            where: { id: existingAdmin.id },
            data: {
              nama: adminNama,
              passwordHash,
              aktif: true,
              mustChangePassword: !body.adminPassword?.trim(),
              memberships: {
                create: { unitId: '*', role: Role.KETUA_WAKIL },
              },
            },
            include: { memberships: true },
          })
        } else {
          adminUser = await tx.user.create({
            data: {
              nim: adminNim,
              nama: adminNama,
              passwordHash,
              aktif: true,
              mustChangePassword: !body.adminPassword?.trim(),
              memberships: {
                create: { unitId: '*', role: Role.KETUA_WAKIL },
              },
            },
            include: { memberships: true },
          })
        }

        await tx.activityLog.create({
          data: {
            periodId: newPeriod.id,
            by: actor.nama,
            aksi: `Periode ${newPeriod.id} dibuka. ${deactivated.count} pengurus lama dinonaktifkan; admin baru: ${adminUser.nama} (${adminUser.nim}).`,
            modul: 'Pengaturan',
          },
        })

        return {
          archivedPeriodIds: activePeriods.map((p) => p.id),
          newPeriod,
          deactivatedUsersCount: deactivated.count,
          admin: {
            nim: adminUser.nim,
            nama: adminUser.nama,
            mustChangePassword: adminUser.mustChangePassword,
          },
        }
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    )
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Get('counters')
  async getCounters(@Query('period') period?: string) {
    const periodId = await resolvePeriodId(this.prisma, period)
    const p = await this.prisma.period.findUnique({ where: { id: periodId } })
    return {
      periodId,
      nomorSurat: p?.nomorSurat ?? 0,
      nomorMom: p?.nomorMom ?? 0,
    }
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.KETUA_WAKIL, Role.SEKJEN, Role.SEKRETARIS_INTI)
  @Patch('counters')
  async updateCounters(
    @CurrentUser() user: JwtUser,
    @Body() body: UpdateCountersDto,
  ) {
    const periodId = await resolvePeriodId(this.prisma, body.periodId)
    const data: { nomorSurat?: number; nomorMom?: number } = {}
    if (typeof body.nomorSurat === 'number') {
      data.nomorSurat = Math.max(0, Math.floor(body.nomorSurat))
    }
    if (typeof body.nomorMom === 'number') {
      data.nomorMom = Math.max(0, Math.floor(body.nomorMom))
    }

    const updated = await this.prisma.period.update({
      where: { id: periodId },
      data,
    })

    await this.prisma.activityLog.create({
      data: {
        periodId,
        by: user.nama,
        aksi: `Mengubah counter penomoran (Surat: ${updated.nomorSurat}, MOM: ${updated.nomorMom})`,
        modul: 'Surat',
      },
    })

    return {
      periodId: updated.id,
      nomorSurat: updated.nomorSurat,
      nomorMom: updated.nomorMom,
    }
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Get('items')
  listItems(
    @Query('category') category?: MasterCategory,
    @Query('page') page = '1',
    @Query('limit') limit = '100',
  ) {
    const { skip, take } = parsePagination(page, limit)
    return this.prisma.masterItem.findMany({
      where: category ? { category } : undefined,
      orderBy: { nama: 'asc' },
      skip,
      take,
    })
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post('items')
  async createItem(
    @CurrentUser() user: JwtUser,
    @Body() body: CreateMasterItemDto,
  ) {
    const periodId = await getActivePeriodId(this.prisma)
    const created = await this.prisma.masterItem.create({
      data: {
        category: body.category,
        nama: body.nama.trim(),
        aktif: true,
        dipakai: false,
      },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId,
        by: user.nama,
        aksi: `Tambah master ${body.category}: ${created.nama}`,
        modul: 'Pengaturan',
      },
    })

    return created
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.KETUA_WAKIL, Role.SEKJEN, Role.SEKRETARIS_INTI, Role.BENDAHARA_INTI)
  @Patch('items/:id/toggle')
  async toggleItem(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    const periodId = await getActivePeriodId(this.prisma)
    const item = await this.prisma.masterItem.findUniqueOrThrow({
      where: { id },
    })
    const updated = await this.prisma.masterItem.update({
      where: { id },
      data: { aktif: !item.aktif },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId,
        by: user.nama,
        aksi: `Ubah status master ${updated.nama} → ${updated.aktif ? 'Aktif' : 'Nonaktif'}`,
        modul: 'Pengaturan',
      },
    })

    return updated
  }
}
