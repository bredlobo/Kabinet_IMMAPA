import {
  BadRequestException,
  Body,
  Controller,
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
  CancelTransaksiDto,
  CreateTransaksiDto,
  parsePagination,
  UpdateTransaksiDto,
} from '../../common/dto/app.dto'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { assertUnitAccess, RolesGuard } from '../../common/guards/roles.guard'
import {
  assertActivePeriod,
  resolvePeriodId,
} from '../../common/utils/security.utils'
import { PrismaService } from '../../database/prisma.service'

function assertKeuanganAccess(user: JwtUser, targetUnitId: string): void {
  if (user.memberships.some((m) => m.role === Role.BENDAHARA_INTI)) {
    return
  }
  assertUnitAccess(user, targetUnitId)
}

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('keuangan')
export class KeuanganController {
  constructor(private readonly prisma: PrismaService) {}

  @Get('summary')
  async summary(
    @Query('period') period?: string,
    @Query('unitId') unitId?: string,
  ) {
    const periodId = await resolvePeriodId(this.prisma, period)
    const where = {
      periodId,
      dibatalkan: false,
      ...(unitId ? { unitId } : {}),
    }

    const [byTipe, byProkerRaw, totalTransaksi] = await Promise.all([
      this.prisma.transaksi.groupBy({
        by: ['tipe'],
        where,
        _sum: { nominal: true },
      }),
      this.prisma.transaksi.groupBy({
        by: ['prokerId', 'tipe'],
        where: { ...where, prokerId: { not: null } },
        _sum: { nominal: true },
      }),
      this.prisma.transaksi.count({ where }),
    ])

    const totalMasuk =
      byTipe.find((r) => r.tipe === 'Masuk')?._sum.nominal ?? 0
    const totalKeluar =
      byTipe.find((r) => r.tipe === 'Keluar')?._sum.nominal ?? 0

    const byProker: Record<
      string,
      { masuk: number; keluar: number; sisa: number }
    > = {}
    for (const row of byProkerRaw) {
      if (!row.prokerId) continue
      if (!byProker[row.prokerId]) {
        byProker[row.prokerId] = { masuk: 0, keluar: 0, sisa: 0 }
      }
      const val = row._sum.nominal ?? 0
      if (row.tipe === 'Masuk') byProker[row.prokerId].masuk += val
      if (row.tipe === 'Keluar') byProker[row.prokerId].keluar += val
      byProker[row.prokerId].sisa =
        byProker[row.prokerId].masuk - byProker[row.prokerId].keluar
    }

    return {
      periodId,
      unitId: unitId ?? null,
      totalTransaksi,
      totalMasuk,
      totalKeluar,
      saldo: totalMasuk - totalKeluar,
      byProker,
    }
  }

  @Get()
  async list(
    @Query('period') period?: string,
    @Query('unitId') unitId?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '50',
  ) {
    const periodId = await resolvePeriodId(this.prisma, period)
    const { skip, take } = parsePagination(page, limit)
    return this.prisma.transaksi.findMany({
      where: {
        periodId,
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
    assertKeuanganAccess(user, body.unitId)
    const periodId = await resolvePeriodId(this.prisma, body.periodId)
    await assertActivePeriod(this.prisma, periodId)

    const isKasOnlyUnit =
      body.unitId === 'bendahara' ||
      body.unitId === 'cendrawaku-bendahara' ||
      body.unitId === 'cendrawaku-danus'

    const created = await this.prisma.transaksi.create({
      data: {
        periodId,
        unitId: body.unitId,
        prokerId: isKasOnlyUnit ? null : body.prokerId || null,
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
  @Patch(':id')
  async update(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Body() body: UpdateTransaksiDto,
  ) {
    const existing = await this.prisma.transaksi.findUnique({ where: { id } })
    if (!existing) throw new NotFoundException('Transaksi tidak ditemukan')
    if (existing.dibatalkan) {
      throw new BadRequestException(
        'Transaksi yang sudah dibatalkan tidak dapat diubah',
      )
    }

    assertKeuanganAccess(user, existing.unitId)
    await assertActivePeriod(this.prisma, existing.periodId)

    const isKasOnlyUnit =
      existing.unitId === 'bendahara' ||
      existing.unitId === 'cendrawaku-bendahara' ||
      existing.unitId === 'cendrawaku-danus'

    const nextTipe = body.tipe ?? existing.tipe
    const updated = await this.prisma.transaksi.update({
      where: { id },
      data: {
        prokerId: isKasOnlyUnit
          ? null
          : body.prokerId !== undefined
            ? body.prokerId || null
            : existing.prokerId,
        tipe: nextTipe,
        sumber:
          nextTipe === 'Masuk'
            ? (body.sumber !== undefined ? body.sumber.trim() : existing.sumber)
            : '',
        tgl: body.tgl ?? existing.tgl,
        nominal:
          body.nominal !== undefined
            ? Math.round(Number(body.nominal))
            : existing.nominal,
        ket: body.ket !== undefined ? body.ket.trim() : existing.ket,
        nota: body.nota ?? existing.nota,
      },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId: existing.periodId,
        by: user.nama,
        aksi: `Edit transaksi (${existing.unitId}): ${existing.tipe} Rp${existing.nominal.toLocaleString('id-ID')} → ${updated.tipe} Rp${updated.nominal.toLocaleString('id-ID')}`,
        modul: 'Keuangan',
      },
    })

    return updated
  }

  // Transaksi tidak dihapus permanen — dibatalkan dengan alasan untuk menjaga jejak audit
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
  @Patch(':id/cancel')
  async cancel(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Body() body: CancelTransaksiDto,
  ) {
    const existing = await this.prisma.transaksi.findUnique({ where: { id } })
    if (!existing) throw new NotFoundException('Transaksi tidak ditemukan')
    if (existing.dibatalkan) {
      throw new BadRequestException('Transaksi ini sudah dibatalkan sebelumnya')
    }

    assertKeuanganAccess(user, existing.unitId)
    await assertActivePeriod(this.prisma, existing.periodId)

    const updated = await this.prisma.transaksi.update({
      where: { id },
      data: {
        dibatalkan: true,
        alasanBatal: body.alasanBatal.trim(),
        dibatalkanAt: new Date(),
        dibatalkanOleh: user.nama,
      },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId: existing.periodId,
        by: user.nama,
        aksi: `Membatalkan transaksi ${existing.tipe} Rp${existing.nominal.toLocaleString('id-ID')} (${existing.unitId}) — Alasan: ${body.alasanBatal.trim()}`,
        modul: 'Keuangan',
      },
    })

    return updated
  }
}
