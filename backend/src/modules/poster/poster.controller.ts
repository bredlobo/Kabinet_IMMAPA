import {
  BadRequestException,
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
  CreatePosterRequestDto,
  parsePagination,
  UpdatePosterStatusDto,
} from '../../common/dto/app.dto'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { assertUnitAccess, RolesGuard } from '../../common/guards/roles.guard'
import { assertActivePeriod } from '../../common/utils/security.utils'
import { PrismaService } from '../../database/prisma.service'

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('poster')
export class PosterController {
  constructor(private readonly prisma: PrismaService) {}

  // Kominfo melihat semua request dari seluruh divisi; divisi lain melihat request divisinya
  @Get()
  list(
    @Query('period') period = '2027',
    @Query('unitId') unitId?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '50',
  ) {
    const { skip, take } = parsePagination(page, limit)
    return this.prisma.posterRequest.findMany({
      where: {
        periodId: period,
        ...(unitId && unitId !== 'kominfo' ? { unitId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    })
  }

  // Semua divisi selain Cendrawaku dapat membuat request desain -> masuk ke Kominfo
  @Roles(
    Role.KETUA_WAKIL,
    Role.SEKJEN,
    Role.SEKRETARIS_INTI,
    Role.KADIV_KABINET,
    Role.DIVISI,
  )
  @Post()
  async create(
    @CurrentUser() user: JwtUser,
    @Body() body: CreatePosterRequestDto,
  ) {
    if (body.unitId === 'cendrawaku') {
      throw new BadRequestException(
        'Request desain/poster hanya untuk divisi kabinet (bukan Cendrawaku)',
      )
    }
    if (!body.kebutuhanDesain.length) {
      throw new BadRequestException('Pilih minimal satu kebutuhan desain')
    }
    if (
      body.kebutuhanDesain.includes('Banner') &&
      !body.ukuranBanner?.trim()
    ) {
      throw new BadRequestException(
        'Ukuran banner wajib diisi jika memilih kebutuhan Banner',
      )
    }

    assertUnitAccess(user, body.unitId)
    const periodId = body.periodId || '2027'
    await assertActivePeriod(this.prisma, periodId)

    const created = await this.prisma.posterRequest.create({
      data: {
        periodId,
        unitId: body.unitId,
        jabatan: body.jabatan.trim(),
        namaLengkap: body.namaLengkap.trim(),
        noTelp: body.noTelp.trim(),
        namaKegiatan: body.namaKegiatan.trim(),
        detailKegiatan: body.detailKegiatan.trim(),
        jenisKegiatan: body.jenisKegiatan,
        timeline: body.timeline.trim(),
        lokasi: body.lokasi.trim(),
        kebutuhanDesain: body.kebutuhanDesain,
        ukuranBanner: body.kebutuhanDesain.includes('Banner')
          ? body.ukuranBanner?.trim() || ''
          : '',
        temaJudul: body.temaJudul.trim(),
        caption: body.caption?.trim() || 'Nyusul',
        status: 'Diajukan',
        by: user.nama,
        tgl: new Date().toISOString().slice(0, 10),
      },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId,
        by: user.nama,
        aksi: `Request desain "${created.namaKegiatan}" (${created.unitId}) → Kominfo`,
        modul: 'Kominfo',
      },
    })

    return created
  }

  // Hanya Kominfo (DIVISI unitId=kominfo) dan Ketua & Wakil yang bisa ubah status request desain
  @Roles(Role.KETUA_WAKIL, Role.SEKJEN, Role.KADIV_KABINET, Role.DIVISI)
  @Patch(':id/status')
  async updateStatus(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Body() body: UpdatePosterStatusDto,
  ) {
    const isKominfoOrKetua = user.memberships.some(
      (m) => m.unitId === '*' || m.unitId === 'kominfo',
    )
    if (!isKominfoOrKetua) {
      throw new ForbiddenException(
        'Hanya Divisi Kominfo atau Ketua & Wakil yang dapat mengubah status request desain',
      )
    }

    const existing = await this.prisma.posterRequest.findUnique({
      where: { id },
    })
    if (!existing) {
      throw new NotFoundException('Request desain tidak ditemukan')
    }
    await assertActivePeriod(this.prisma, existing.periodId)

    const updated = await this.prisma.posterRequest.update({
      where: { id },
      data: {
        status: body.status,
        catatanKominfo: body.catatanKominfo ?? existing.catatanKominfo,
      },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId: existing.periodId,
        by: user.nama,
        aksi: `Status request desain "${existing.namaKegiatan}": ${existing.status} → ${body.status}`,
        modul: 'Kominfo',
      },
    })

    return updated
  }
}
