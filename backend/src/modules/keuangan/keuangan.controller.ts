import {
  BadRequestException,
  Body,
  Controller,
  Get,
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
import { assertUnitAccess, RolesGuard } from '../../common/guards/roles.guard'
import { PrismaService } from '../../database/prisma.service'

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('keuangan')
export class KeuanganController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list(@Query('period') period = '2027', @Query('unitId') unitId?: string) {
    return this.prisma.transaksi.findMany({
      where: {
        periodId: period,
        ...(unitId ? { unitId } : {}),
      },
      orderBy: { createdAt: 'desc' },
    })
  }

  // Wajib keterangan & foto nota. Sumber dana hanya untuk tipe "Masuk".
  @Roles(Role.KETUA_WAKIL, Role.BENDAHARA_INTI, Role.DIVISI, Role.CENDRAWAKU)
  @Post()
  async create(
    @CurrentUser() user: JwtUser,
    @Body()
    body: {
      periodId?: string
      unitId: string
      prokerId?: string | null
      tipe: 'Masuk' | 'Keluar'
      sumber?: string
      tgl: string
      nominal: number
      ket: string
      nota: string
    },
  ) {
    assertUnitAccess(user, body.unitId)

    if (!body.ket?.trim()) {
      throw new BadRequestException('Keterangan transaksi wajib diisi')
    }
    if (!body.nota?.trim()) {
      throw new BadRequestException('Foto nota wajib diunggah')
    }
    if (!(Number(body.nominal) > 0)) {
      throw new BadRequestException('Nominal harus lebih dari 0')
    }

    const periodId = body.periodId || '2027'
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
