import {
  Body,
  Controller,
  ForbiddenException,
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
  CreateUndanganDto,
  parsePagination,
  UpdateUndanganStatusDto,
} from '../../common/dto/app.dto'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { RolesGuard } from '../../common/guards/roles.guard'
import { assertActivePeriod } from '../../common/utils/security.utils'
import { PrismaService } from '../../database/prisma.service'

function assertEksternalOrKetua(user: JwtUser) {
  const allowed = user.memberships.some(
    (m) => m.unitId === '*' || m.unitId === 'eksternal',
  )
  if (!allowed) {
    throw new ForbiddenException(
      'Hanya Divisi Eksternal atau Ketua & Wakil yang dapat mencatat undangan eksternal',
    )
  }
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('undangan')
export class UndanganController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list(
    @Query('period') period = '2027',
    @Query('page') page = '1',
    @Query('limit') limit = '50',
  ) {
    const { skip, take } = parsePagination(page, limit)
    return this.prisma.undanganEksternal.findMany({
      where: { periodId: period },
      orderBy: [{ tgl: 'desc' }, { createdAt: 'desc' }],
      skip,
      take,
    })
  }

  @Roles(Role.KETUA_WAKIL, Role.SEKJEN, Role.KADIV_KABINET, Role.DIVISI)
  @Post()
  async create(@CurrentUser() user: JwtUser, @Body() body: CreateUndanganDto) {
    assertEksternalOrKetua(user)
    const periodId = body.periodId || '2027'
    await assertActivePeriod(this.prisma, periodId)

    const created = await this.prisma.undanganEksternal.create({
      data: {
        periodId,
        namaAcara: body.namaAcara.trim(),
        penyelenggara: body.penyelenggara.trim(),
        tgl: body.tgl,
        waktu: body.waktu?.trim() || '',
        tempat: body.tempat.trim(),
        perwakilan: body.perwakilan.trim(),
        status: body.status || 'Hadir',
        catatan: body.catatan?.trim() || '',
        dokumentasi: body.dokumentasi || '',
        by: user.nama,
      },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId,
        by: user.nama,
        aksi: `Catat undangan eksternal: ${created.namaAcara} (${created.penyelenggara})`,
        modul: 'Eksternal',
      },
    })

    return created
  }

  @Roles(Role.KETUA_WAKIL, Role.SEKJEN, Role.KADIV_KABINET, Role.DIVISI)
  @Patch(':id/status')
  async updateStatus(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Body() body: UpdateUndanganStatusDto,
  ) {
    assertEksternalOrKetua(user)

    const existing = await this.prisma.undanganEksternal.findUnique({
      where: { id },
    })
    if (!existing) {
      throw new NotFoundException('Catatan undangan tidak ditemukan')
    }
    await assertActivePeriod(this.prisma, existing.periodId)

    const updated = await this.prisma.undanganEksternal.update({
      where: { id },
      data: {
        status: body.status,
        catatan: body.catatan ?? existing.catatan,
      },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId: existing.periodId,
        by: user.nama,
        aksi: `Status undangan "${existing.namaAcara}": ${existing.status} → ${body.status}`,
        modul: 'Eksternal',
      },
    })

    return updated
  }
}
