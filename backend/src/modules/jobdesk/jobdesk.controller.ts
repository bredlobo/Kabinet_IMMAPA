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
import { Role } from '@prisma/client'
import {
  CurrentUser,
  type JwtUser,
} from '../../common/decorators/current-user.decorator'
import { Roles } from '../../common/decorators/roles.decorator'
import {
  CreateJobdeskDto,
  parsePagination,
  UpdateJobdeskStatusDto,
} from '../../common/dto/app.dto'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { assertUnitAccess, RolesGuard } from '../../common/guards/roles.guard'
import {
  assertActivePeriod,
  resolvePeriodId,
} from '../../common/utils/security.utils'
import { PrismaService } from '../../database/prisma.service'

const JOBDESK_ROLES: Role[] = [
  Role.KETUA_WAKIL,
  Role.SEKJEN,
  Role.KETUA_WAKIL_CENDRAWAKU,
  Role.KADIV_CENDRAWAKU,
  Role.CENDRAWAKU,
]

@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('jobdesk')
export class JobdeskController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(
    @Query('period') period?: string,
    @Query('unitId') unitId?: string,
    @Query('page') page = '1',
    @Query('limit') limit = '100',
  ) {
    const periodId = await resolvePeriodId(this.prisma, period)
    const { skip, take } = parsePagination(page, limit)
    return this.prisma.cendrawakuJobdesk.findMany({
      where: {
        periodId,
        ...(unitId ? { unitId } : {}),
      },
      orderBy: { createdAt: 'desc' },
      skip,
      take,
    })
  }

  @Roles(...JOBDESK_ROLES)
  @Post()
  async create(@CurrentUser() user: JwtUser, @Body() body: CreateJobdeskDto) {
    const periodId = await resolvePeriodId(this.prisma, body.periodId)
    await assertActivePeriod(this.prisma, periodId)
    assertUnitAccess(user, body.unitId)

    const created = await this.prisma.cendrawakuJobdesk.create({
      data: {
        periodId,
        unitId: body.unitId,
        judul: body.judul.trim(),
        deskripsi: body.deskripsi?.trim() || '',
        pj: body.pj?.trim() || '',
        tenggat: body.tenggat?.trim() || '',
        status: body.status || 'Belum Dikerjakan',
        by: user.nama,
      },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId,
        by: user.nama,
        aksi: `Tambah job desk "${created.judul}" (${created.unitId})`,
        modul: 'Cendrawaku',
      },
    })

    return created
  }

  @Roles(...JOBDESK_ROLES)
  @Patch(':id/status')
  async updateStatus(
    @CurrentUser() user: JwtUser,
    @Param('id') id: string,
    @Body() body: UpdateJobdeskStatusDto,
  ) {
    const existing = await this.prisma.cendrawakuJobdesk.findUnique({
      where: { id },
    })
    if (!existing) throw new NotFoundException('Job desk tidak ditemukan')

    await assertActivePeriod(this.prisma, existing.periodId)
    assertUnitAccess(user, existing.unitId)

    const updated = await this.prisma.cendrawakuJobdesk.update({
      where: { id },
      data: { status: body.status },
    })

    await this.prisma.activityLog.create({
      data: {
        periodId: existing.periodId,
        by: user.nama,
        aksi: `Status job desk "${existing.judul}" → ${body.status}`,
        modul: 'Cendrawaku',
      },
    })

    return updated
  }

  @Roles(...JOBDESK_ROLES)
  @Delete(':id')
  async remove(@CurrentUser() user: JwtUser, @Param('id') id: string) {
    const existing = await this.prisma.cendrawakuJobdesk.findUnique({
      where: { id },
    })
    if (!existing) throw new NotFoundException('Job desk tidak ditemukan')

    await assertActivePeriod(this.prisma, existing.periodId)
    assertUnitAccess(user, existing.unitId)

    await this.prisma.cendrawakuJobdesk.delete({ where: { id } })

    await this.prisma.activityLog.create({
      data: {
        periodId: existing.periodId,
        by: user.nama,
        aksi: `Hapus job desk "${existing.judul}" (${existing.unitId})`,
        modul: 'Cendrawaku',
      },
    })

    return { ok: true, id }
  }
}
