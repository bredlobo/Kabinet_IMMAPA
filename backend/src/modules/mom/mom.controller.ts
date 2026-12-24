import {
  Body,
  Controller,
  Delete,
  Get,
  NotFoundException,
  Param,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common'
import { Prisma } from '@prisma/client'
import {
  CurrentUser,
  type JwtUser,
} from '../../common/decorators/current-user.decorator'
import {
  CreateMomDto,
  parsePagination,
  UpdateMomDto,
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
@Controller('mom')
export class MomController {
  constructor(private readonly prisma: PrismaService) {}

  private async assertMomAccess(user: JwtUser, unitId: string): Promise<void> {
    try {
      assertUnitAccess(user, unitId)
      return
    } catch {
      const isPanitiaInUnit = await this.prisma.prokerPanitia.findFirst({
        where: {
          nim: user.nim,
          proker: { unitId, status: { not: 'Selesai' } },
        },
      })
      if (isPanitiaInUnit) return
      assertUnitAccess(user, unitId)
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
    return this.prisma.mom.findMany({
      where: {
        periodId,
        ...(unitId && unitId !== 'sekretaris' ? { unitId } : {}),
      },
      include: { tasks: true },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    })
  }

  @Get(':id')
  async findOne(@Param('id') id: string) {
    const mom = await this.prisma.mom.findUnique({
      where: { id },
      include: { tasks: true },
    })
    if (!mom) throw new NotFoundException('MOM tidak ditemukan')
    return mom
  }

  @Post()
  async create(@CurrentUser() user: JwtUser, @Body() body: CreateMomDto) {
    const periodId = await resolvePeriodId(this.prisma, body.periodId)
    const unitId = body.unitId || 'sekretaris'
    await this.assertMomAccess(user, unitId)
    await assertActivePeriod(this.prisma, periodId)

    return this.prisma.$transaction(
      async (tx) => {
        const currentPeriod = await tx.period.findUniqueOrThrow({
          where: { id: periodId },
        })
        await tx.period.update({
          where: { id: periodId },
          data: { nomorMom: { increment: 1 } },
        })

        const dateObj = body.tgl ? new Date(body.tgl) : new Date()
        const validDate = Number.isNaN(dateObj.getTime()) ? new Date() : dateObj
        const seq = String(currentPeriod.nomorMom).padStart(3, '0')
        const autoNomor = `${seq}/MOM/IMMAPA/${ROMAN[validDate.getMonth()]}/${validDate.getFullYear()}`

        const created = await tx.mom.create({
          data: {
            periodId,
            unitId,
            jenis: body.jenis,
            tgl: body.tgl,
            by: body.by?.trim() || user.nama,
            nomor: body.nomor?.trim() || autoNomor,
            tempat: body.tempat || '',
            agenda: `Rapat ${body.jenis}`,
            agendaItems: [''],
            rapatId: body.rapatId || null,
          },
          include: { tasks: true },
        })

        await tx.activityLog.create({
          data: {
            periodId,
            by: user.nama,
            aksi: `Membuat MOM ${created.nomor} (${created.jenis})`,
            modul: 'MOM',
          },
        })

        return created
      },
      { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
    )
  }

  @Patch(':id')
  async update(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Body() body: UpdateMomDto,
  ) {
    const existing = await this.prisma.mom.findUnique({ where: { id } })
    if (!existing) throw new NotFoundException('MOM tidak ditemukan')

    await this.assertMomAccess(user, existing.unitId)
    await assertActivePeriod(this.prisma, existing.periodId)

    return this.prisma.$transaction(async (tx) => {
      if (body.tasks) {
        await tx.momTask.deleteMany({ where: { momId: id } })
      }

      const updated = await tx.mom.update({
        where: { id },
        data: {
          nomor: body.nomor?.trim() || existing.nomor,
          tempat: body.tempat ?? existing.tempat,
          hadir: body.hadir ?? existing.hadir,
          izin: body.izin ?? existing.izin,
          tanpaKeterangan: body.tanpaKeterangan ?? existing.tanpaKeterangan,
          agenda: body.agenda ?? existing.agenda,
          agendaItems: body.agendaItems ?? existing.agendaItems,
          bahas: body.bahas ?? existing.bahas,
          putusan: body.putusan ?? existing.putusan,
          ...(body.tasks
            ? {
                tasks: {
                  create: body.tasks.map((t) => ({
                    nama: t.nama,
                    pj: t.pj,
                    tenggat: t.tenggat,
                    selesai: t.selesai,
                  })),
                },
              }
            : {}),
        },
        include: { tasks: true },
      })

      await tx.activityLog.create({
        data: {
          periodId: existing.periodId,
          by: user.nama,
          aksi: `Memperbarui notulensi MOM ${updated.nomor}`,
          modul: 'MOM',
        },
      })

      return updated
    })
  }

  @Patch('tasks/:taskId/toggle')
  async toggleTask(
    @CurrentUser() user: JwtUser,
    @Param('taskId') taskId: string,
  ) {
    const task = await this.prisma.momTask.findUnique({
      where: { id: taskId },
      include: { mom: true },
    })
    if (!task) throw new NotFoundException('Tugas tidak ditemukan')

    // Ownership > Autentikasi: hanya PJ atau pemilik unit MOM yang boleh toggle
    if (task.pj !== user.nama) {
      assertUnitAccess(user, task.mom.unitId)
    }

    const updated = await this.prisma.momTask.update({
      where: { id: taskId },
      data: { selesai: !task.selesai },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId: task.mom.periodId,
        by: user.nama,
        aksi: `Tugas "${task.nama}" → ${updated.selesai ? 'Selesai' : 'Belum'}`,
        modul: 'MOM',
      },
    })

    return updated
  }

  @Delete(':id')
  async remove(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    const existing = await this.prisma.mom.findUnique({ where: { id } })
    if (!existing) throw new NotFoundException('MOM tidak ditemukan')

    await this.assertMomAccess(user, existing.unitId)
    await assertActivePeriod(this.prisma, existing.periodId)

    await this.prisma.mom.delete({ where: { id } })

    await this.prisma.activityLog.create({
      data: {
        periodId: existing.periodId,
        by: user.nama,
        aksi: `Hapus MOM ${existing.nomor} (${existing.jenis})`,
        modul: 'MOM',
      },
    })

    return { ok: true, id }
  }
}
