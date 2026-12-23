import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common'
import { MasterCategory, Role } from '@prisma/client'
import {
  CurrentUser,
  type JwtUser,
} from '../../common/decorators/current-user.decorator'
import { Roles } from '../../common/decorators/roles.decorator'
import {
  CreateMasterItemDto,
  parsePagination,
  UpdateCountersDto,
} from '../../common/dto/app.dto'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { RolesGuard } from '../../common/guards/roles.guard'
import { PrismaService } from '../../database/prisma.service'

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('master')
export class MasterController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('periods')
  listPeriods() {
    return this.prisma.period.findMany({ orderBy: { id: 'desc' } })
  }

  @Get('counters')
  async getCounters(@Query('period') period = '2027') {
    const p = await this.prisma.period.findUnique({ where: { id: period } })
    return {
      periodId: period,
      nomorSurat: p?.nomorSurat ?? 0,
      nomorMom: p?.nomorMom ?? 0,
    }
  }

  @Roles(Role.KETUA_WAKIL, Role.SEKJEN, Role.SEKRETARIS_INTI)
  @Patch('counters')
  async updateCounters(
    @CurrentUser() user: JwtUser,
    @Body() body: UpdateCountersDto,
  ) {
    const periodId = body.periodId || '2027'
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

  @Post('items')
  async createItem(
    @CurrentUser() user: JwtUser,
    @Body() body: CreateMasterItemDto,
  ) {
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
        periodId: '2027',
        by: user.nama,
        aksi: `Tambah master ${body.category}: ${created.nama}`,
        modul: 'Pengaturan',
      },
    })

    return created
  }

  @Roles(Role.KETUA_WAKIL, Role.SEKJEN, Role.SEKRETARIS_INTI, Role.BENDAHARA_INTI)
  @Patch('items/:id/toggle')
  async toggleItem(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    const item = await this.prisma.masterItem.findUniqueOrThrow({
      where: { id },
    })
    const updated = await this.prisma.masterItem.update({
      where: { id },
      data: { aktif: !item.aktif },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId: '2027',
        by: user.nama,
        aksi: `Ubah status master ${updated.nama} → ${updated.aktif ? 'Aktif' : 'Nonaktif'}`,
        modul: 'Pengaturan',
      },
    })

    return updated
  }
}
