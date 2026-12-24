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
import * as bcrypt from 'bcryptjs'
import {
  CurrentUser,
  type JwtUser,
} from '../../common/decorators/current-user.decorator'
import { Roles } from '../../common/decorators/roles.decorator'
import {
  AddProkerPanitiaDto,
  CreateProkerDto,
  CreateProkerJobdeskDto,
  parsePagination,
  UpdateJobdeskStatusDto,
  UpdateProkerDto,
  UpdateProkerStatusDto,
} from '../../common/dto/app.dto'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { RolesGuard } from '../../common/guards/roles.guard'
import {
  assertActivePeriod,
  resolvePeriodId,
} from '../../common/utils/security.utils'
import { BCRYPT_COST } from '../../config/env.validation'
import { PrismaService } from '../../database/prisma.service'

@Controller('proker')
export class ProkerController {
  constructor(private readonly prisma: PrismaService) {}

  private async cleanupProkerPanitia(
    tx: Prisma.TransactionClient,
    prokerId: string,
    prokerNama: string,
    periodId: string,
    actorName: string,
  ): Promise<{ removedPanitia: number; deletedTempAccounts: number }> {
    const panitiaList = await tx.prokerPanitia.findMany({
      where: { prokerId },
    })
    if (panitiaList.length === 0) {
      return { removedPanitia: 0, deletedTempAccounts: 0 }
    }

    await tx.prokerPanitia.deleteMany({ where: { prokerId } })

    let deletedTempAccounts = 0
    for (const p of panitiaList) {
      if (!p.isTempAccount || !p.userId) continue
      const stillInOtherProker = await tx.prokerPanitia.count({
        where: { userId: p.userId },
      })
      if (stillInOtherProker === 0) {
        await tx.membership.deleteMany({ where: { userId: p.userId } })
        await tx.user.deleteMany({ where: { id: p.userId } })
        deletedTempAccounts++
      }
    }

    await tx.activityLog.create({
      data: {
        periodId,
        by: actorName,
        aksi: `Proker "${prokerNama}" selesai — ${panitiaList.length} panitia dicabut (${deletedTempAccounts} akun sementara dihapus)`,
        modul: 'Proker',
      },
    })

    return {
      removedPanitia: panitiaList.length,
      deletedTempAccounts,
    }
  }

  private async assertCanManageProkerPanitia(
    user: JwtUser,
    proker: { id: string; unitId: string },
  ): Promise<void> {
    const isAdminOrUnitOwner = user.memberships.some(
      (m) =>
        m.unitId === '*' ||
        m.role === Role.SEKRETARIS_INTI ||
        (m.role === Role.KADIV_KABINET && m.unitId === proker.unitId) ||
        ((m.role === Role.KETUA_WAKIL_CENDRAWAKU ||
          m.role === Role.WAKIL_CENDRAWAKU) &&
          proker.unitId === 'cendrawaku'),
    )
    if (isAdminOrUnitOwner) return

    const isKoordinator = await this.prisma.prokerPanitia.findFirst({
      where: {
        prokerId: proker.id,
        nim: user.nim,
        jabatan: 'Koordinator',
      },
    })
    if (isKoordinator) return

    throw new ForbiddenException(
      'Hanya Ketua/Wakil, Sekjen, Sekretaris, Ketua Divisi pemilik proker, atau Koordinator panitia yang dapat mengelola panitia proker ini',
    )
  }

  private async assertCanEditProkerJobdesk(
    user: JwtUser,
    proker: { id: string; unitId: string },
  ): Promise<void> {
    const isUnitEditor = user.memberships.some(
      (m) =>
        m.unitId === '*' ||
        m.unitId === proker.unitId ||
        m.role === Role.SEKRETARIS_INTI,
    )
    if (isUnitEditor) return

    const isPanitia = await this.prisma.prokerPanitia.findFirst({
      where: { prokerId: proker.id, nim: user.nim },
    })
    if (isPanitia) return

    throw new ForbiddenException(
      'Anda harus terdaftar sebagai panitia proker ini untuk mengelola job desk',
    )
  }

  // Publik: dapat diakses tanpa login untuk halaman awal (/), dengan pagination wajib
  @Get()
  async list(
    @Query('period') period?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '50',
  ) {
    const periodId = await resolvePeriodId(this.prisma, period)
    const { skip, take } = parsePagination(page, limit)
    return this.prisma.proker.findMany({
      where: { periodId },
      orderBy: [{ mulai: 'asc' }, { createdAt: 'desc' }],
      skip,
      take,
    })
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Get(':id/detail')
  async getDetail(@Param('id') id: string) {
    const proker = await this.prisma.proker.findUnique({
      where: { id },
      include: {
        panitia: { orderBy: [{ jabatan: 'asc' }, { createdAt: 'asc' }] },
        jobdesks: { orderBy: { createdAt: 'desc' } },
      },
    })
    if (!proker) throw new NotFoundException('Program kerja tidak ditemukan')
    return proker
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.KETUA_WAKIL, Role.SEKRETARIS_INTI)
  @Post()
  async create(@CurrentUser() user: JwtUser, @Body() body: CreateProkerDto) {
    const periodId = await resolvePeriodId(this.prisma, body.periodId)
    await assertActivePeriod(this.prisma, periodId)
    const created = await this.prisma.proker.create({
      data: {
        periodId,
        unitId: body.unitId,
        nama: body.nama.trim(),
        mulai: body.mulai || null,
        selesai: body.selesai || null,
        tempat: body.tempat,
        status: body.status || 'Belum berjalan',
      },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId,
        by: user.nama,
        aksi: `Menambah proker "${created.nama}" (${created.unitId})`,
        modul: 'Proker',
      },
    })

    return created
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.KETUA_WAKIL, Role.KADIV_KABINET, Role.KETUA_WAKIL_CENDRAWAKU)
  @Patch(':id/status')
  async setStatus(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Body() body: UpdateProkerStatusDto,
  ) {
    const before = await this.prisma.proker.findUnique({ where: { id } })
    if (!before) throw new NotFoundException('Program kerja tidak ditemukan')

    const canChangeStatus = user.memberships.some(
      (m) =>
        m.role === Role.KETUA_WAKIL ||
        m.role === Role.WAKIL_KETUA ||
        (m.role === Role.KADIV_KABINET && m.unitId === before.unitId) ||
        ((m.role === Role.KETUA_WAKIL_CENDRAWAKU ||
          m.role === Role.WAKIL_CENDRAWAKU) &&
          before.unitId === 'cendrawaku'),
    )
    if (!canChangeStatus) {
      throw new ForbiddenException(
        'Anda hanya dapat mengubah status program kerja milik divisi Anda sendiri',
      )
    }

    await assertActivePeriod(this.prisma, before.periodId)

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.proker.update({
        where: { id },
        data: { status: body.status },
      })

      await tx.activityLog.create({
        data: {
          periodId: updated.periodId,
          by: user.nama,
          aksi: `Ubah status proker "${updated.nama}": ${before.status} → ${body.status}`,
          modul: 'Proker',
        },
      })

      if (body.status === 'Selesai') {
        await this.cleanupProkerPanitia(
          tx,
          updated.id,
          updated.nama,
          updated.periodId,
          user.nama,
        )
      }

      return updated
    })
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.KETUA_WAKIL)
  @Patch(':id')
  async update(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Body() body: UpdateProkerDto,
  ) {
    const before = await this.prisma.proker.findUnique({ where: { id } })
    if (!before) throw new NotFoundException('Program kerja tidak ditemukan')
    await assertActivePeriod(this.prisma, before.periodId)

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.proker.update({
        where: { id },
        data: {
          ...(body.unitId !== undefined ? { unitId: body.unitId } : {}),
          ...(body.nama !== undefined ? { nama: body.nama.trim() } : {}),
          ...(body.mulai !== undefined ? { mulai: body.mulai || null } : {}),
          ...(body.selesai !== undefined
            ? { selesai: body.selesai || null }
            : {}),
          ...(body.tempat !== undefined ? { tempat: body.tempat } : {}),
          ...(body.status !== undefined ? { status: body.status } : {}),
        },
      })

      await tx.activityLog.create({
        data: {
          periodId: updated.periodId,
          by: user.nama,
          aksi: `Mengedit proker "${updated.nama}" (${updated.unitId})`,
          modul: 'Proker',
        },
      })

      if (body.status === 'Selesai' && before.status !== 'Selesai') {
        await this.cleanupProkerPanitia(
          tx,
          updated.id,
          updated.nama,
          updated.periodId,
          user.nama,
        )
      }

      return updated
    })
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(Role.KETUA_WAKIL)
  @Delete(':id')
  async remove(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    const existing = await this.prisma.proker.findUnique({ where: { id } })
    if (!existing) throw new NotFoundException('Program kerja tidak ditemukan')
    await assertActivePeriod(this.prisma, existing.periodId)

    await this.prisma.$transaction(async (tx) => {
      await this.cleanupProkerPanitia(
        tx,
        existing.id,
        existing.nama,
        existing.periodId,
        user.nama,
      )
      await tx.transaksi.updateMany({
        where: { prokerId: id },
        data: { prokerId: null },
      })
      await tx.proker.delete({ where: { id } })
    })

    await this.prisma.activityLog.create({
      data: {
        periodId: existing.periodId,
        by: user.nama,
        aksi: `Menghapus proker "${existing.nama}" (${existing.unitId})`,
        modul: 'Proker',
      },
    })

    return { ok: true, id }
  }

  // ===== PANITIA PER PROKER (Logistik, Acara, Sponsor, PDD) =====
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post(':id/panitia')
  async addPanitia(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Body() body: AddProkerPanitiaDto,
  ) {
    const proker = await this.prisma.proker.findUnique({ where: { id } })
    if (!proker) throw new NotFoundException('Program kerja tidak ditemukan')
    if (proker.status === 'Selesai') {
      throw new BadRequestException(
        'Proker sudah selesai — tidak dapat menambahkan panitia baru',
      )
    }
    await assertActivePeriod(this.prisma, proker.periodId)
    await this.assertCanManageProkerPanitia(user, proker)

    const nim = body.nim.trim()
    const nama = body.nama.trim()

    const alreadyInProker = await this.prisma.prokerPanitia.findUnique({
      where: { prokerId_nim: { prokerId: id, nim } },
    })
    if (alreadyInProker) {
      throw new ConflictException(
        `NIM ${nim} sudah terdaftar di proker ini (Divisi ${alreadyInProker.divisi})`,
      )
    }

    const existingUser = await this.prisma.user.findUnique({ where: { nim } })
    let userId: string
    let isTempAccount = false
    let tempPassword: string | undefined

    if (existingUser) {
      userId = existingUser.id
      isTempAccount = false
    } else {
      tempPassword = '12345678'
      const passwordHash = await bcrypt.hash(tempPassword, BCRYPT_COST)
      const createdUser = await this.prisma.user.create({
        data: {
          nim,
          nama,
          passwordHash,
          mustChangePassword: true,
          aktif: true,
          memberships: {
            create: {
              unitId: proker.unitId,
              role:
                proker.unitId === 'cendrawaku'
                  ? Role.CENDRAWAKU
                  : Role.DIVISI,
            },
          },
        },
      })
      userId = createdUser.id
      isTempAccount = true
    }

    const panitia = await this.prisma.prokerPanitia.create({
      data: {
        prokerId: id,
        divisi: body.divisi,
        userId,
        nim,
        nama: existingUser ? existingUser.nama : nama,
        jabatan: body.jabatan || 'Staf',
        isTempAccount,
        by: user.nama,
      },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId: proker.periodId,
        by: user.nama,
        aksi: `Tambah panitia ${panitia.nama} (${panitia.divisi}) di proker "${proker.nama}"`,
        modul: 'Proker',
      },
    })

    return { ...panitia, tempPassword }
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Delete(':id/panitia/:panitiaId')
  async removePanitia(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Param('panitiaId') panitiaId: string,
  ) {
    const proker = await this.prisma.proker.findUnique({ where: { id } })
    if (!proker) throw new NotFoundException('Program kerja tidak ditemukan')
    await assertActivePeriod(this.prisma, proker.periodId)
    await this.assertCanManageProkerPanitia(user, proker)

    const existing = await this.prisma.prokerPanitia.findUnique({
      where: { id: panitiaId },
    })
    if (!existing || existing.prokerId !== id) {
      throw new NotFoundException('Data panitia tidak ditemukan')
    }

    await this.prisma.$transaction(async (tx) => {
      await tx.prokerPanitia.delete({ where: { id: panitiaId } })
      if (existing.isTempAccount && existing.userId) {
        const stillInOtherProker = await tx.prokerPanitia.count({
          where: { userId: existing.userId },
        })
        if (stillInOtherProker === 0) {
          await tx.membership.deleteMany({ where: { userId: existing.userId } })
          await tx.user.deleteMany({ where: { id: existing.userId } })
        }
      }
    })

    await this.prisma.activityLog.create({
      data: {
        periodId: proker.periodId,
        by: user.nama,
        aksi: `Hapus panitia ${existing.nama} (${existing.divisi}) dari proker "${proker.nama}"`,
        modul: 'Proker',
      },
    })

    return { ok: true, id: panitiaId }
  }

  // ===== JOB DESK PER DIVISI DI DALAM PROKER =====
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Post(':id/jobdesk')
  async addProkerJobdesk(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Body() body: CreateProkerJobdeskDto,
  ) {
    const proker = await this.prisma.proker.findUnique({ where: { id } })
    if (!proker) throw new NotFoundException('Program kerja tidak ditemukan')
    await assertActivePeriod(this.prisma, proker.periodId)
    await this.assertCanEditProkerJobdesk(user, proker)

    const created = await this.prisma.prokerJobdesk.create({
      data: {
        prokerId: id,
        divisi: body.divisi,
        judul: body.judul.trim(),
        deskripsi: body.deskripsi?.trim() || '',
        pj: body.pj?.trim() || '',
        tenggat: body.tenggat?.trim() || '',
        status: body.status || 'Belum Dikerjakan',
        by: user.nama,
      },
    })

    return created
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Patch(':id/jobdesk/:jobdeskId')
  async updateProkerJobdeskStatus(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Param('jobdeskId') jobdeskId: string,
    @Body() body: UpdateJobdeskStatusDto,
  ) {
    const proker = await this.prisma.proker.findUnique({ where: { id } })
    if (!proker) throw new NotFoundException('Program kerja tidak ditemukan')
    await assertActivePeriod(this.prisma, proker.periodId)
    await this.assertCanEditProkerJobdesk(user, proker)

    const existing = await this.prisma.prokerJobdesk.findUnique({
      where: { id: jobdeskId },
    })
    if (!existing || existing.prokerId !== id) {
      throw new NotFoundException('Job desk proker tidak ditemukan')
    }

    return this.prisma.prokerJobdesk.update({
      where: { id: jobdeskId },
      data: { status: body.status },
    })
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @Delete(':id/jobdesk/:jobdeskId')
  async removeProkerJobdesk(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Param('jobdeskId') jobdeskId: string,
  ) {
    const proker = await this.prisma.proker.findUnique({ where: { id } })
    if (!proker) throw new NotFoundException('Program kerja tidak ditemukan')
    await assertActivePeriod(this.prisma, proker.periodId)
    await this.assertCanEditProkerJobdesk(user, proker)

    const existing = await this.prisma.prokerJobdesk.findUnique({
      where: { id: jobdeskId },
    })
    if (!existing || existing.prokerId !== id) {
      throw new NotFoundException('Job desk proker tidak ditemukan')
    }

    await this.prisma.prokerJobdesk.delete({ where: { id: jobdeskId } })
    return { ok: true, id: jobdeskId }
  }
}
