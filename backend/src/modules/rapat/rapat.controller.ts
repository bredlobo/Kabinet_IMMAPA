import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common'
import { Role } from '@prisma/client'
import {
  CurrentUser,
  type JwtUser,
} from '../../common/decorators/current-user.decorator'
import { Roles } from '../../common/decorators/roles.decorator'
import { CreateRapatDto, parsePagination } from '../../common/dto/app.dto'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { assertUnitAccess, RolesGuard } from '../../common/guards/roles.guard'
import { assertActivePeriod } from '../../common/utils/security.utils'
import { PrismaService } from '../../database/prisma.service'

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('rapat')
export class RapatController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list(
    @Query('period') period = '2027',
    @Query('page') page = '1',
    @Query('limit') limit = '50',
  ) {
    const { skip, take } = parsePagination(page, limit)
    return this.prisma.rapat.findMany({
      where: { periodId: period },
      orderBy: { tgl: 'asc' },
      skip,
      take,
    })
  }

  @Roles(Role.KETUA_WAKIL, Role.SEKRETARIS_INTI, Role.DIVISI, Role.CENDRAWAKU)
  @Post()
  async create(@CurrentUser() user: JwtUser, @Body() body: CreateRapatDto) {
    assertUnitAccess(user, body.unitId)
    const periodId = body.periodId || '2027'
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
}
