import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common'
import { Role } from '@prisma/client'
import {
  CurrentUser,
  type JwtUser,
} from '../../common/decorators/current-user.decorator'
import { Roles } from '../../common/decorators/roles.decorator'
import {
  CreateProkerDto,
  parsePagination,
  UpdateProkerDto,
  UpdateProkerStatusDto,
} from '../../common/dto/app.dto'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { RolesGuard } from '../../common/guards/roles.guard'
import { assertActivePeriod } from '../../common/utils/security.utils'
import { PrismaService } from '../../database/prisma.service'

@Controller('proker')
export class ProkerController {
  constructor(private readonly prisma: PrismaService) {}

  // Publik: dapat diakses tanpa login untuk halaman awal (/), dengan pagination wajib
  @Get()
  list(
    @Query('period') period = '2027',
    @Query('page') page = '1',
    @Query('limit') limit = '50',
  ) {
    const { skip, take } = parsePagination(page, limit)
    return this.prisma.proker.findMany({
      where: { periodId: period },
      orderBy: [{ mulai: 'asc' }, { createdAt: 'desc' }],
      skip,
      take,
    })
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.KETUA_WAKIL, Role.SEKRETARIS_INTI)
  @Post()
  async create(@CurrentUser() user: JwtUser, @Body() body: CreateProkerDto) {
    const periodId = body.periodId || '2027'
    await assertActivePeriod(this.prisma, periodId)
    const created = await this.prisma.proker.create({
      data: {
        periodId,
        unitId: body.unitId,
        nama: body.nama.trim(),
        mulai: body.mulai || null,
        selesai: body.selesai || null,
        tempat: body.tempat,
        status: body.status || 'Belum berjalan',
      },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId,
        by: user.nama,
        aksi: `Menambah proker "${created.nama}" (${created.unitId})`,
        modul: 'Proker',
      },
    })

    return created
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.KETUA_WAKIL)
  @Patch(':id/status')
  async setStatus(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Body() body: UpdateProkerStatusDto,
  ) {
    const before = await this.prisma.proker.findUniqueOrThrow({ where: { id } })
    await assertActivePeriod(this.prisma, before.periodId)

    const updated = await this.prisma.proker.update({
      where: { id },
      data: { status: body.status },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId: updated.periodId,
        by: user.nama,
        aksi: `Ubah status proker "${updated.nama}": ${before.status} → ${body.status}`,
        modul: 'Proker',
      },
    })

    return updated
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.KETUA_WAKIL)
  @Patch(':id')
  async update(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Body() body: UpdateProkerDto,
  ) {
    const before = await this.prisma.proker.findUnique({ where: { id } })
    if (!before) throw new NotFoundException('Program kerja tidak ditemukan')
    await assertActivePeriod(this.prisma, before.periodId)

    const updated = await this.prisma.proker.update({
      where: { id },
      data: {
        ...(body.unitId !== undefined ? { unitId: body.unitId } : {}),
        ...(body.nama !== undefined ? { nama: body.nama.trim() } : {}),
        ...(body.mulai !== undefined ? { mulai: body.mulai || null } : {}),
        ...(body.selesai !== undefined
          ? { selesai: body.selesai || null }
          : {}),
        ...(body.tempat !== undefined ? { tempat: body.tempat } : {}),
        ...(body.status !== undefined ? { status: body.status } : {}),
      },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId: updated.periodId,
        by: user.nama,
        aksi: `Mengedit proker "${updated.nama}" (${updated.unitId})`,
        modul: 'Proker',
      },
    })

    return updated
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.KETUA_WAKIL)
  @Delete(':id')
  async remove(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    const existing = await this.prisma.proker.findUnique({ where: { id } })
    if (!existing) throw new NotFoundException('Program kerja tidak ditemukan')
    await assertActivePeriod(this.prisma, existing.periodId)

    await this.prisma.$transaction(async (tx) => {
      await tx.transaksi.updateMany({
        where: { prokerId: id },
        data: { prokerId: null },
      })
      await tx.proker.delete({ where: { id } })
    })

    await this.prisma.activityLog.create({
      data: {
        periodId: existing.periodId,
        by: user.nama,
        aksi: `Menghapus proker "${existing.nama}" (${existing.unitId})`,
        modul: 'Proker',
      },
    })

    return { ok: true, id }
  }
}
