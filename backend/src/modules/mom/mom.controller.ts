import {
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
import {
  CurrentUser,
  type JwtUser,
} from '../../common/decorators/current-user.decorator'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { assertUnitAccess, RolesGuard } from '../../common/guards/roles.guard'
import { PrismaService } from '../../database/prisma.service'

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII']

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('mom')
export class MomController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list(@Query('period') period = '2027', @Query('unitId') unitId?: string) {
    return this.prisma.mom.findMany({
      where: {
        periodId: period,
        ...(unitId && unitId !== 'sekretaris' ? { unitId } : {}),
      },
      include: { tasks: true },
      orderBy: { createdAt: 'desc' },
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

  // Buat MOM (popup 4 field: jenis, tgl, pembuat/by, nomor) + naikkan counter nomorMom secara atomik
  @Post()
  async create(
    @CurrentUser() user: JwtUser,
    @Body()
    body: {
      periodId?: string
      unitId?: string
      jenis: string
      tgl: string
      by?: string
      nomor?: string
      tempat?: string
      rapatId?: string
    },
  ) {
    const periodId = body.periodId || '2027'
    const unitId = body.unitId || 'sekretaris'
    assertUnitAccess(user, unitId)

    return this.prisma.$transaction(async (tx) => {
      const updatedPeriod = await tx.period.update({
        where: { id: periodId },
        data: { nomorMom: { increment: 1 } },
      })

      const dateObj = body.tgl ? new Date(body.tgl) : new Date()
      const validDate = Number.isNaN(dateObj.getTime()) ? new Date() : dateObj
      const seq = String(updatedPeriod.nomorMom).padStart(3, '0')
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
    })
  }

  // Simpan isi halaman Notulensi (Daftar Hadir [Hadir/Izin/Tanpa Keterangan], Agenda, Pembahasan, Tindak Lanjut)
  @Patch(':id')
  async update(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Body()
    body: {
      nomor?: string
      tempat?: string
      hadir?: string[]
      izin?: string[]
      tanpaKeterangan?: string[]
      agenda?: string
      agendaItems?: string[]
      bahas?: string
      putusan?: string
      tasks?: Array<{
        nama: string
        pj: string
        tenggat: string
        selesai: boolean
      }>
    },
  ) {
    const existing = await this.prisma.mom.findUnique({ where: { id } })
    if (!existing) throw new NotFoundException('MOM tidak ditemukan')

    assertUnitAccess(user, existing.unitId)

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
  async toggleTask(@Param('taskId') taskId: string) {
    const task = await this.prisma.momTask.findUnique({ where: { id: taskId } })
    if (!task) throw new NotFoundException('Tugas tidak ditemukan')

    return this.prisma.momTask.update({
      where: { id: taskId },
      data: { selesai: !task.selesai },
    })
  }
}
