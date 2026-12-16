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
import { Role } from '@prisma/client'
import {
  CurrentUser,
  type JwtUser,
} from '../../common/decorators/current-user.decorator'
import { Roles } from '../../common/decorators/roles.decorator'
import {
  CreateProkerDto,
  parsePagination,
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
}
