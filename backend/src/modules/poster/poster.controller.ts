import {
  BadRequestException,
  Body,
  Controller,
  Delete,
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
  UpdatePosterDto,
  UpdatePosterStatusDto,
} from '../../common/dto/app.dto'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { assertUnitAccess, RolesGuard } from '../../common/guards/roles.guard'
import {
  assertActivePeriod,
  resolvePeriodId,
} from '../../common/utils/security.utils'
import { PrismaService } from '../../database/prisma.service'

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('poster')
export class PosterController {
  constructor(private readonly prisma: PrismaService) {}

  // Kominfo melihat semua request dari seluruh divisi; divisi lain melihat request divisinya
  @Get()
  async list(
    @Query('period') period?: string,
    @Query('unitId') unitId?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '50',
  ) {
    const periodId = await resolvePeriodId(this.prisma, period)
    const { skip, take } = parsePagination(page, limit)
    return this.prisma.posterRequest.findMany({
      where: {
        periodId,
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
    const periodId = await resolvePeriodId(this.prisma, body.periodId)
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

  @Roles(
    Role.KETUA_WAKIL,
    Role.SEKJEN,
    Role.SEKRETARIS_INTI,
    Role.KADIV_KABINET,
    Role.DIVISI,
  )
  @Patch(':id')
  async update(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Body() body: UpdatePosterDto,
  ) {
    const existing = await this.prisma.posterRequest.findUnique({
      where: { id },
    })
    if (!existing) {
      throw new NotFoundException('Request desain tidak ditemukan')
    }

    const isKominfo = user.memberships.some((m) => m.unitId === 'kominfo')
    if (!isKominfo) {
      assertUnitAccess(user, existing.unitId)
    }
    await assertActivePeriod(this.prisma, existing.periodId)

    const nextKebutuhan = body.kebutuhanDesain ?? existing.kebutuhanDesain
    if (!nextKebutuhan.length) {
      throw new BadRequestException('Pilih minimal satu kebutuhan desain')
    }
    const nextUkuran =
      body.ukuranBanner !== undefined
        ? body.ukuranBanner.trim()
        : existing.ukuranBanner
    if (nextKebutuhan.includes('Banner') && !nextUkuran) {
      throw new BadRequestException(
        'Ukuran banner wajib diisi jika memilih kebutuhan Banner',
      )
    }

    const updated = await this.prisma.posterRequest.update({
      where: { id },
      data: {
        jabatan:
          body.jabatan !== undefined ? body.jabatan.trim() : existing.jabatan,
        namaLengkap:
          body.namaLengkap !== undefined
            ? body.namaLengkap.trim()
            : existing.namaLengkap,
        noTelp:
          body.noTelp !== undefined ? body.noTelp.trim() : existing.noTelp,
        namaKegiatan:
          body.namaKegiatan !== undefined
            ? body.namaKegiatan.trim()
            : existing.namaKegiatan,
        detailKegiatan:
          body.detailKegiatan !== undefined
            ? body.detailKegiatan.trim()
            : existing.detailKegiatan,
        jenisKegiatan: body.jenisKegiatan ?? existing.jenisKegiatan,
        timeline:
          body.timeline !== undefined
            ? body.timeline.trim()
            : existing.timeline,
        lokasi:
          body.lokasi !== undefined ? body.lokasi.trim() : existing.lokasi,
        kebutuhanDesain: nextKebutuhan,
        ukuranBanner: nextKebutuhan.includes('Banner') ? nextUkuran : '',
        temaJudul:
          body.temaJudul !== undefined
            ? body.temaJudul.trim()
            : existing.temaJudul,
        caption:
          body.caption !== undefined
            ? body.caption.trim() || 'Nyusul'
            : existing.caption,
      },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId: existing.periodId,
        by: user.nama,
        aksi: `Edit request desain "${updated.namaKegiatan}" (${existing.unitId})`,
        modul: 'Kominfo',
      },
    })

    return updated
  }

  @Roles(
    Role.KETUA_WAKIL,
    Role.SEKJEN,
    Role.SEKRETARIS_INTI,
    Role.KADIV_KABINET,
    Role.DIVISI,
  )
  @Delete(':id')
  async remove(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    const existing = await this.prisma.posterRequest.findUnique({
      where: { id },
    })
    if (!existing) {
      throw new NotFoundException('Request desain tidak ditemukan')
    }

    const isKominfo = user.memberships.some((m) => m.unitId === 'kominfo')
    if (!isKominfo) {
      assertUnitAccess(user, existing.unitId)
    }
    await assertActivePeriod(this.prisma, existing.periodId)

    await this.prisma.posterRequest.delete({ where: { id } })

    await this.prisma.activityLog.create({
      data: {
        periodId: existing.periodId,
        by: user.nama,
        aksi: `Hapus request desain "${existing.namaKegiatan}" (${existing.unitId})`,
        modul: 'Kominfo',
      },
    })

    return { ok: true, id }
  }
}
