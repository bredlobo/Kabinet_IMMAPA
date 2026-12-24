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
  CreateRapatDto,
  parsePagination,
  UpdateRapatDto,
} from '../../common/dto/app.dto'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { assertUnitAccess, RolesGuard } from '../../common/guards/roles.guard'
import {
  assertActivePeriod,
  resolvePeriodId,
} from '../../common/utils/security.utils'
import { PrismaService } from '../../database/prisma.service'

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('rapat')
export class RapatController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(
    @Query('period') period?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '50',
  ) {
    const periodId = await resolvePeriodId(this.prisma, period)
    const { skip, take } = parsePagination(page, limit)
    return this.prisma.rapat.findMany({
      where: { periodId },
      orderBy: { tgl: 'asc' },
      skip,
      take,
    })
  }

  @Roles(Role.KETUA_WAKIL)
  @Post()
  async create(@CurrentUser() user: JwtUser, @Body() body: CreateRapatDto) {
    assertUnitAccess(user, body.unitId)
    const periodId = await resolvePeriodId(this.prisma, body.periodId)
    await assertActivePeriod(this.prisma, periodId)

    const created = await this.prisma.rapat.create({
      data: {
        periodId,
        unitId: body.unitId,
        judul: body.judul.trim(),
        tgl: body.tgl,
        tempat: body.tempat?.trim() || '',
      },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId,
        by: user.nama,
        aksi: `Jadwal rapat: ${created.judul}`,
        modul: 'Kalender',
      },
    })

    return created
  }

  @Roles(Role.KETUA_WAKIL)
  @Patch(':id')
  async update(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Body() body: UpdateRapatDto,
  ) {
    const existing = await this.prisma.rapat.findUnique({ where: { id } })
    if (!existing) throw new NotFoundException('Jadwal rapat tidak ditemukan')
    await assertActivePeriod(this.prisma, existing.periodId)

    const updated = await this.prisma.rapat.update({
      where: { id },
      data: {
        unitId: body.unitId ?? existing.unitId,
        judul: body.judul !== undefined ? body.judul.trim() : existing.judul,
        tgl: body.tgl ?? existing.tgl,
        tempat:
          body.tempat !== undefined ? body.tempat.trim() : existing.tempat,
      },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId: existing.periodId,
        by: user.nama,
        aksi: `Edit jadwal rapat: ${updated.judul}`,
        modul: 'Kalender',
      },
    })

    return updated
  }

  @Roles(Role.KETUA_WAKIL)
  @Delete(':id')
  async remove(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    const existing = await this.prisma.rapat.findUnique({ where: { id } })
    if (!existing) throw new NotFoundException('Jadwal rapat tidak ditemukan')
    await assertActivePeriod(this.prisma, existing.periodId)

    await this.prisma.rapat.delete({ where: { id } })

    await this.prisma.activityLog.create({
      data: {
        periodId: existing.periodId,
        by: user.nama,
        aksi: `Hapus jadwal rapat: ${existing.judul}`,
        modul: 'Kalender',
      },
    })

    return { ok: true, id }
  }
}
