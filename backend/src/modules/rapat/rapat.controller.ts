import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common'
import { Role } from '@prisma/client'
import {
  CurrentUser,
  type JwtUser,
} from '../../common/decorators/current-user.decorator'
import { Roles } from '../../common/decorators/roles.decorator'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { assertUnitAccess, RolesGuard } from '../../common/guards/roles.guard'
import { PrismaService } from '../../database/prisma.service'

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('rapat')
export class RapatController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list(@Query('period') period = '2027') {
    return this.prisma.rapat.findMany({
      where: { periodId: period },
      orderBy: { tgl: 'asc' },
    })
  }

  @Roles(Role.KETUA_WAKIL, Role.SEKRETARIS_INTI, Role.DIVISI, Role.CENDRAWAKU)
  @Post()
  async create(
    @CurrentUser() user: JwtUser,
    @Body()
    body: {
      periodId?: string
      unitId: string
      judul: string
      tgl: string
      tempat?: string
    },
  ) {
    assertUnitAccess(user, body.unitId)
    const periodId = body.periodId || '2027'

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
