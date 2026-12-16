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
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { assertUnitAccess, RolesGuard } from '../../common/guards/roles.guard'
import { PrismaService } from '../../database/prisma.service'

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('surat')
export class SuratController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list(@Query('period') period = '2027', @Query('unitId') unitId?: string) {
    return this.prisma.surat.findMany({
      where: {
        periodId: period,
        ...(unitId && unitId !== 'sekretaris' ? { unitId } : {}),
      },
      orderBy: { createdAt: 'desc' },
    })
  }

  // Divisi / Cendrawaku upload & ajukan surat -> status "Direview", nomorSurat periode +1 secara atomik
  @Roles(Role.KETUA_WAKIL, Role.SEKRETARIS_INTI, Role.DIVISI, Role.CENDRAWAKU)
  @Post()
  async create(
    @CurrentUser() user: JwtUser,
    @Body()
    body: {
      periodId?: string
      unitId: string
      jenis: string
      perihal: string
      tujuan: string
      ket?: string
      fileName?: string
      fileUrl?: string
    },
  ) {
    assertUnitAccess(user, body.unitId)
    const periodId = body.periodId || '2027'

    return this.prisma.$transaction(async (tx) => {
      await tx.period.update({
        where: { id: periodId },
        data: { nomorSurat: { increment: 1 } },
      })

      const created = await tx.surat.create({
        data: {
          periodId,
          unitId: body.unitId,
          jenis: body.jenis.trim(),
          perihal: body.perihal.trim(),
          tujuan: body.tujuan.trim(),
          ket: body.ket?.trim() || '',
          status: 'Direview',
          fileName: body.fileName || null,
          fileUrl: body.fileUrl || null,
          revisiKe: 0,
          by: user.nama,
          tgl: new Date().toISOString().slice(0, 10),
        },
      })

      await tx.activityLog.create({
        data: {
          periodId,
          by: user.nama,
          aksi: `Mengajukan surat: ${created.perihal}`,
          modul: 'Surat',
        },
      })

      return created
    })
  }

  // Sekretaris Inti / Ketua & Wakil mengubah status (Selesai / Revisi + catatan / Batal)
  @Roles(Role.KETUA_WAKIL, Role.SEKRETARIS_INTI)
  @Patch(':id/status')
  async updateStatus(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Body() body: { status: 'Direview' | 'Revisi' | 'Selesai' | 'Batal'; catatan?: string },
  ) {
    if (body.status === 'Revisi' && !body.catatan?.trim()) {
      throw new BadRequestException('Catatan revisi wajib diisi')
    }

    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.surat.findUnique({ where: { id } })
      if (!existing) throw new NotFoundException('Surat tidak ditemukan')

      let nomor = existing.nomor
      if (body.status === 'Selesai' && !nomor) {
        const period = await tx.period.findUnique({
          where: { id: existing.periodId },
        })
        const now = new Date()
        const seq = String(period?.nomorSurat ?? 1).padStart(3, '0')
        nomor = `${seq}/SRT/IMMAPA/${ROMAN[now.getMonth()]}/${now.getFullYear()}`
      }

      const updated = await tx.surat.update({
        where: { id },
        data: {
          status: body.status,
          catatan: body.catatan ?? existing.catatan,
          nomor,
        },
      })

      await tx.activityLog.create({
        data: {
          periodId: existing.periodId,
          by: user.nama,
          aksi: `Surat "${existing.perihal}" → ${body.status}`,
          modul: 'Surat',
        },
      })

      return updated
    })
  }

  // Divisi / Cendrawaku ganti file revisi di entri surat yang sama (tidak menumpuk) -> balik ke "Direview"
  @Roles(Role.KETUA_WAKIL, Role.DIVISI, Role.CENDRAWAKU)
  @Patch(':id/replace-file')
  async replaceFile(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Body() body: { fileName: string; fileUrl: string },
  ) {
    const existing = await this.prisma.surat.findUnique({ where: { id } })
    if (!existing) throw new NotFoundException('Surat tidak ditemukan')

    assertUnitAccess(user, existing.unitId)

    const updated = await this.prisma.surat.update({
      where: { id },
      data: {
        fileName: body.fileName,
        fileUrl: body.fileUrl,
        revisiKe: { increment: 1 },
        status: 'Direview',
        tgl: new Date().toISOString().slice(0, 10),
      },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId: existing.periodId,
        by: user.nama,
        aksi: `Mengganti file revisi (${body.fileName}) & mengajukan ulang surat`,
        modul: 'Surat',
      },
    })

    return updated
  }

  // Ketua & Wakil + Sekretaris Inti ubah nomor surat spesifik
  @Roles(Role.KETUA_WAKIL, Role.SEKRETARIS_INTI)
  @Patch(':id/nomor')
  async updateNomor(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Body() body: { nomor: string },
  ) {
    const updated = await this.prisma.surat.update({
      where: { id },
      data: { nomor: body.nomor.trim() },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId: updated.periodId,
        by: user.nama,
        aksi: `Mengubah nomor surat menjadi ${updated.nomor}`,
        modul: 'Surat',
      },
    })

    return updated
  }
}
