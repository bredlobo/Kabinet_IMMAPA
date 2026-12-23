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
import { Prisma, Role } from '@prisma/client'
import {
  CurrentUser,
  type JwtUser,
} from '../../common/decorators/current-user.decorator'
import { Roles } from '../../common/decorators/roles.decorator'
import {
  CreateSuratDto,
  parsePagination,
  ReplaceSuratFileDto,
  UpdateSuratNomorDto,
  UpdateSuratStatusDto,
} from '../../common/dto/app.dto'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { assertUnitAccess, RolesGuard } from '../../common/guards/roles.guard'
import { assertActivePeriod } from '../../common/utils/security.utils'
import { PrismaService } from '../../database/prisma.service'

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('surat')
export class SuratController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list(
    @Query('period') period = '2027',
    @Query('unitId') unitId?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '50',
  ) {
    const { skip, take } = parsePagination(page, limit)
    return this.prisma.surat.findMany({
      where: {
        periodId: period,
        ...(unitId && unitId !== 'sekretaris' ? { unitId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    })
  }

  @Roles(
    Role.KETUA_WAKIL,
    Role.SEKJEN,
    Role.SEKRETARIS_INTI,
    Role.KADIV_KABINET,
    Role.DIVISI,
    Role.CENDRAWAKU,
    Role.KETUA_WAKIL_CENDRAWAKU,
    Role.KADIV_CENDRAWAKU,
  )
  @Post()
  async create(@CurrentUser() user: JwtUser, @Body() body: CreateSuratDto) {
    assertUnitAccess(user, body.unitId)
    const periodId = body.periodId || '2027'
    await assertActivePeriod(this.prisma, periodId)

    return this.prisma.$transaction(
      async (tx) => {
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
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    )
  }

  @Roles(Role.KETUA_WAKIL, Role.SEKJEN, Role.SEKRETARIS_INTI)
  @Patch(':id/status')
  async updateStatus(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Body() body: UpdateSuratStatusDto,
  ) {
    if (body.status === 'Revisi' && !body.catatan?.trim()) {
      throw new BadRequestException('Catatan revisi wajib diisi')
    }

    return this.prisma.$transaction(
      async (tx) => {
        const existing = await tx.surat.findUnique({ where: { id } })
        if (!existing) throw new NotFoundException('Surat tidak ditemukan')
        await assertActivePeriod(tx, existing.periodId)

        let nomor = existing.nomor
        if (body.status === 'Selesai' && !nomor) {
          const period = await tx.period.findUnique({
            where: { id: existing.periodId },
          })
          const now = new Date()
          const seq = String(period?.nomorSurat ?? 1).padStart(3, '0')
          nomor = `${seq}/IMMAPA/${ROMAN[now.getMonth()]}/${now.getFullYear()}`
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
            aksi: `Surat "${existing.perihal}": ${existing.status} → ${body.status}`,
            modul: 'Surat',
          },
        })

        return updated
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    )
  }

  @Roles(
    Role.KETUA_WAKIL,
    Role.SEKJEN,
    Role.KADIV_KABINET,
    Role.DIVISI,
    Role.CENDRAWAKU,
    Role.KETUA_WAKIL_CENDRAWAKU,
    Role.KADIV_CENDRAWAKU,
  )
  @Patch(':id/replace-file')
  async replaceFile(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Body() body: ReplaceSuratFileDto,
  ) {
    const existing = await this.prisma.surat.findUnique({ where: { id } })
    if (!existing) throw new NotFoundException('Surat tidak ditemukan')

    assertUnitAccess(user, existing.unitId)
    await assertActivePeriod(this.prisma, existing.periodId)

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

  @Roles(Role.KETUA_WAKIL, Role.SEKJEN, Role.SEKRETARIS_INTI)
  @Patch(':id/nomor')
  async updateNomor(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Body() body: UpdateSuratNomorDto,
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
