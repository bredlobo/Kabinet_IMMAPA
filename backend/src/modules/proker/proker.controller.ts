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
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { RolesGuard } from '../../common/guards/roles.guard'
import { PrismaService } from '../../database/prisma.service'

@Controller('proker')
export class ProkerController {
  constructor(private readonly prisma: PrismaService) {}

  // Publik: dapat diakses tanpa login untuk halaman awal (/)
  @Get()
  list(@Query('period') period = '2027') {
    return this.prisma.proker.findMany({
      where: { periodId: period },
      orderBy: [{ mulai: 'asc' }, { createdAt: 'desc' }],
    })
  }

  // Ketua & Wakil + Sekretaris Inti dapat menambah proker untuk divisi mana saja
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.KETUA_WAKIL, Role.SEKRETARIS_INTI)
  @Post()
  async create(
    @CurrentUser() user: JwtUser,
    @Body()
    body: {
      periodId?: string
      unitId: string
      nama: string
      mulai?: string | null
      selesai?: string | null
      tempat: string
      status?: string
    },
  ) {
    const periodId = body.periodId || '2027'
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

  // Hanya Ketua & Wakil yang dapat mengubah status proker
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.KETUA_WAKIL)
  @Patch(':id/status')
  async setStatus(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Body() body: { status: string },
  ) {
    const updated = await this.prisma.proker.update({
      where: { id },
      data: { status: body.status },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId: updated.periodId,
        by: user.nama,
        aksi: `Ubah status proker "${updated.nama}" → ${body.status}`,
        modul: 'Proker',
      },
    })

    return updated
  }
}
