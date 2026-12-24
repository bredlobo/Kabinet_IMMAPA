import {
  BadRequestException,
  Body,
  ConflictException,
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
  UpdateSuratDto,
  UpdateSuratNomorDto,
  UpdateSuratStatusDto,
} from '../../common/dto/app.dto'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { assertUnitAccess, RolesGuard } from '../../common/guards/roles.guard'
import {
  assertActivePeriod,
  resolvePeriodId,
} from '../../common/utils/security.utils'
import { PrismaService } from '../../database/prisma.service'

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('surat')
export class SuratController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(
    @Query('period') period?: string,
    @Query('unitId') unitId?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '50',
  ) {
    const periodId = await resolvePeriodId(this.prisma, period)
    const { skip, take } = parsePagination(page, limit)
    return this.prisma.surat.findMany({
      where: {
        periodId,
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
    const periodId = await resolvePeriodId(this.prisma, body.periodId)
    await assertActivePeriod(this.prisma, periodId)

    const created = await this.prisma.surat.create({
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

    await this.prisma.activityLog.create({
      data: {
        periodId,
        by: user.nama,
        aksi: `Mengajukan surat: ${created.perihal}`,
        modul: 'Surat',
      },
    })

    return created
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
          const updatedPeriod = await tx.period.update({
            where: { id: existing.periodId },
            data: { nomorSurat: { increment: 1 } },
          })
          const now = new Date()
          const seq = String(updatedPeriod.nomorSurat).padStart(3, '0')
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
    const existing = await this.prisma.surat.findUnique({ where: { id } })
    if (!existing) throw new NotFoundException('Surat tidak ditemukan')
    await assertActivePeriod(this.prisma, existing.periodId)

    let updated
    try {
      updated = await this.prisma.surat.update({
        where: { id },
        data: { nomor: body.nomor.trim() },
      })
    } catch (err) {
      if (
        err instanceof Prisma.PrismaClientKnownRequestError &&
        err.code === 'P2002'
      ) {
        throw new ConflictException(
          `Nomor surat "${body.nomor.trim()}" sudah digunakan pada periode ini`,
        )
      }
      throw err
    }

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
  @Patch(':id')
  async update(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Body() body: UpdateSuratDto,
  ) {
    const existing = await this.prisma.surat.findUnique({ where: { id } })
    if (!existing) throw new NotFoundException('Surat tidak ditemukan')

    assertUnitAccess(user, existing.unitId)
    await assertActivePeriod(this.prisma, existing.periodId)

    const isPrivileged = user.memberships.some(
      (m) =>
        m.unitId === '*' || m.role === Role.SEKRETARIS_INTI,
    )
    if (existing.status === 'Selesai' && !isPrivileged) {
      throw new ForbiddenException(
        'Surat yang sudah disetujui hanya dapat diubah oleh Sekretaris Inti atau Ketua/Wakil',
      )
    }

    const updated = await this.prisma.surat.update({
      where: { id },
      data: {
        jenis: body.jenis !== undefined ? body.jenis.trim() : existing.jenis,
        perihal:
          body.perihal !== undefined ? body.perihal.trim() : existing.perihal,
        tujuan:
          body.tujuan !== undefined ? body.tujuan.trim() : existing.tujuan,
        ket: body.ket !== undefined ? body.ket.trim() : existing.ket,
      },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId: existing.periodId,
        by: user.nama,
        aksi: `Edit surat: ${updated.perihal} (${existing.unitId})`,
        modul: 'Surat',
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
    Role.CENDRAWAKU,
    Role.KETUA_WAKIL_CENDRAWAKU,
    Role.KADIV_CENDRAWAKU,
  )
  @Delete(':id')
  async remove(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    const existing = await this.prisma.surat.findUnique({ where: { id } })
    if (!existing) throw new NotFoundException('Surat tidak ditemukan')

    assertUnitAccess(user, existing.unitId)
    await assertActivePeriod(this.prisma, existing.periodId)

    const isPrivileged = user.memberships.some(
      (m) => m.unitId === '*' || m.role === Role.SEKRETARIS_INTI,
    )
    if (existing.status === 'Selesai' && !isPrivileged) {
      throw new ForbiddenException(
        'Surat yang sudah disetujui hanya dapat dihapus oleh Sekretaris Inti atau Ketua/Wakil',
      )
    }

    await this.prisma.surat.delete({ where: { id } })

    await this.prisma.activityLog.create({
      data: {
        periodId: existing.periodId,
        by: user.nama,
        aksi: `Hapus surat: ${existing.perihal}${existing.nomor ? ` (${existing.nomor})` : ''}`,
        modul: 'Surat',
      },
    })

    return { ok: true, id }
  }
}
