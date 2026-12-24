import {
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
  CreateUndanganDto,
  parsePagination,
  UpdateUndanganDto,
  UpdateUndanganPublikasiDto,
  UpdateUndanganStatusDto,
} from '../../common/dto/app.dto'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { RolesGuard } from '../../common/guards/roles.guard'
import {
  assertActivePeriod,
  resolvePeriodId,
} from '../../common/utils/security.utils'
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

function assertKominfoOrKetua(user: JwtUser) {
  const allowed = user.memberships.some(
    (m) => m.unitId === '*' || m.unitId === 'kominfo',
  )
  if (!allowed) {
    throw new ForbiddenException(
      'Hanya Divisi Kominfo, Sekjen, atau Ketua & Wakil yang dapat mengubah status publikasi IG',
    )
  }
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('undangan')
export class UndanganController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(
    @Query('period') period?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '50',
  ) {
    const periodId = await resolvePeriodId(this.prisma, period)
    const { skip, take } = parsePagination(page, limit)
    return this.prisma.undanganEksternal.findMany({
      where: { periodId },
      orderBy: [{ tgl: 'desc' }, { createdAt: 'desc' }],
      skip,
      take,
    })
  }

  @Roles(Role.KETUA_WAKIL, Role.SEKJEN, Role.KADIV_KABINET, Role.DIVISI)
  @Post()
  async create(@CurrentUser() user: JwtUser, @Body() body: CreateUndanganDto) {
    assertEksternalOrKetua(user)
    const periodId = await resolvePeriodId(this.prisma, body.periodId)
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
        videoDurasi:
          typeof body.videoDurasi === 'number'
            ? Math.round(body.videoDurasi)
            : null,
        publikasiIg: Boolean(body.publikasiIg),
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

  @Roles(Role.KETUA_WAKIL, Role.SEKJEN, Role.KADIV_KABINET, Role.DIVISI)
  @Patch(':id/publikasi-ig')
  async updatePublikasiIg(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Body() body: UpdateUndanganPublikasiDto,
  ) {
    assertKominfoOrKetua(user)

    const existing = await this.prisma.undanganEksternal.findUnique({
      where: { id },
    })
    if (!existing) {
      throw new NotFoundException('Catatan undangan tidak ditemukan')
    }
    await assertActivePeriod(this.prisma, existing.periodId)

    const updated = await this.prisma.undanganEksternal.update({
      where: { id },
      data: { publikasiIg: body.publikasiIg },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId: existing.periodId,
        by: user.nama,
        aksi: `Publikasi IG undangan "${existing.namaAcara}" → ${body.publikasiIg ? 'Sudah Dipublikasi' : 'Belum Dipublikasi'}`,
        modul: 'Kominfo',
      },
    })

    return updated
  }

  @Roles(Role.KETUA_WAKIL, Role.SEKJEN, Role.KADIV_KABINET, Role.DIVISI)
  @Patch(':id')
  async update(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Body() body: UpdateUndanganDto,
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
        namaAcara:
          body.namaAcara !== undefined
            ? body.namaAcara.trim()
            : existing.namaAcara,
        penyelenggara:
          body.penyelenggara !== undefined
            ? body.penyelenggara.trim()
            : existing.penyelenggara,
        tgl: body.tgl ?? existing.tgl,
        waktu:
          body.waktu !== undefined ? body.waktu.trim() : existing.waktu,
        tempat:
          body.tempat !== undefined ? body.tempat.trim() : existing.tempat,
        perwakilan:
          body.perwakilan !== undefined
            ? body.perwakilan.trim()
            : existing.perwakilan,
        status: body.status ?? existing.status,
        catatan:
          body.catatan !== undefined ? body.catatan.trim() : existing.catatan,
        dokumentasi:
          body.dokumentasi !== undefined
            ? body.dokumentasi
            : existing.dokumentasi,
        videoDurasi:
          body.videoDurasi !== undefined
            ? Math.round(body.videoDurasi)
            : existing.videoDurasi,
      },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId: existing.periodId,
        by: user.nama,
        aksi: `Edit undangan eksternal: ${updated.namaAcara}`,
        modul: 'Eksternal',
      },
    })

    return updated
  }

  @Roles(Role.KETUA_WAKIL, Role.SEKJEN, Role.KADIV_KABINET, Role.DIVISI)
  @Delete(':id')
  async remove(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    assertEksternalOrKetua(user)

    const existing = await this.prisma.undanganEksternal.findUnique({
      where: { id },
    })
    if (!existing) {
      throw new NotFoundException('Catatan undangan tidak ditemukan')
    }
    await assertActivePeriod(this.prisma, existing.periodId)

    await this.prisma.undanganEksternal.delete({ where: { id } })

    await this.prisma.activityLog.create({
      data: {
        periodId: existing.periodId,
        by: user.nama,
        aksi: `Hapus undangan eksternal: ${existing.namaAcara}`,
        modul: 'Eksternal',
      },
    })

    return { ok: true, id }
  }
}
