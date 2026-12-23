import { Body, Controller, Get, Post, Query, UseGuards } from '@nestjs/common'
import { Role } from '@prisma/client'
import {
  CurrentUser,
  type JwtUser,
} from '../../common/decorators/current-user.decorator'
import { Roles } from '../../common/decorators/roles.decorator'
import { CreateTransaksiDto, parsePagination } from '../../common/dto/app.dto'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { assertUnitAccess, RolesGuard } from '../../common/guards/roles.guard'
import { assertActivePeriod } from '../../common/utils/security.utils'
import { PrismaService } from '../../database/prisma.service'

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('keuangan')
export class KeuanganController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list(
    @Query('period') period = '2027',
    @Query('unitId') unitId?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '50',
  ) {
    const { skip, take } = parsePagination(page, limit)
    return this.prisma.transaksi.findMany({
      where: {
        periodId: period,
        ...(unitId ? { unitId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    })
  }

  @Roles(
    Role.KETUA_WAKIL,
    Role.SEKJEN,
    Role.BENDAHARA_INTI,
    Role.KADIV_KABINET,
    Role.DIVISI,
    Role.CENDRAWAKU,
    Role.KETUA_WAKIL_CENDRAWAKU,
    Role.KADIV_CENDRAWAKU,
  )
  @Post()
  async create(
    @CurrentUser() user: JwtUser,
    @Body() body: CreateTransaksiDto,
  ) {
    assertUnitAccess(user, body.unitId)
    const periodId = body.periodId || '2027'
    await assertActivePeriod(this.prisma, periodId)

    const created = await this.prisma.transaksi.create({
      data: {
        periodId,
        unitId: body.unitId,
        prokerId: body.unitId === 'bendahara' ? null : body.prokerId || null,
        tipe: body.tipe,
        sumber: body.tipe === 'Masuk' ? body.sumber?.trim() || '' : '',
        tgl: body.tgl,
        nominal: Math.round(Number(body.nominal)),
        ket: body.ket.trim(),
        nota: body.nota,
        by: user.nama,
      },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId,
        by: user.nama,
        aksi: `${created.tipe} Rp${created.nominal.toLocaleString('id-ID')} (${created.unitId})`,
        modul: 'Keuangan',
      },
    })

    return created
  }
}
