import { Controller, Get, Query, UseGuards } from '@nestjs/common'
import { Role } from '@prisma/client'
import { Roles } from '../../common/decorators/roles.decorator'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { RolesGuard } from '../../common/guards/roles.guard'
import { resolvePeriodId } from '../../common/utils/security.utils'
import { PrismaService } from '../../database/prisma.service'

// Append-only ActivityLog: hanya menyediakan GET (tidak ada endpoint UPDATE / DELETE)
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('activity-log')
export class ActivityLogController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async list(
    @Query('period') period?: string,
    @Query('modul') modul?: string,
    @Query('page') pageRaw = '1',
    @Query('limit') limitRaw = '50',
  ) {
    const periodId = await resolvePeriodId(this.prisma, period)
    const page = Math.max(1, parseInt(pageRaw, 10) || 1)
    const limit = Math.min(100, Math.max(1, parseInt(limitRaw, 10) || 50))

    return this.prisma.activityLog.findMany({
      where: {
        periodId,
        ...(modul ? { modul } : {}),
      },
      orderBy: { createdAt: 'desc' },
      skip: (page - 1) * limit,
      take: limit,
    })
  }

  // Dashboard deteksi anomali keamanan & operasional (khusus Ketua/Wakil & Sekretaris Inti)
  @Roles(Role.KETUA_WAKIL, Role.SEKJEN, Role.SEKRETARIS_INTI)
  @Get('anomalies')
  async anomalies(@Query('period') period?: string) {
    const periodId = await resolvePeriodId(this.prisma, period)
    const since24h = new Date(Date.now() - 24 * 60 * 60 * 1000)

    const [failedLogins, recentWrites, highValueTrx] = await Promise.all([
      this.prisma.activityLog.findMany({
        where: {
          periodId,
          modul: 'Security',
          createdAt: { gte: since24h },
        },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      this.prisma.activityLog.groupBy({
        by: ['by'],
        where: {
          periodId,
          createdAt: { gte: since24h },
        },
        _count: { id: true },
      }),
      this.prisma.transaksi.findMany({
        where: {
          periodId,
          dibatalkan: false,
          nominal: { gte: 5_000_000 },
        },
        orderBy: { createdAt: 'desc' },
        take: 20,
      }),
    ])

    const burstActors = recentWrites.filter((g) => g._count.id >= 20)

    return {
      generatedAt: new Date().toISOString(),
      failedLoginCount24h: failedLogins.length,
      failedLogins: failedLogins.slice(0, 10),
      burstActors: burstActors.map((a) => ({
        by: a.by,
        actions24h: a._count.id,
      })),
      highValueTransactions: highValueTrx.map((t) => ({
        id: t.id,
        unitId: t.unitId,
        tipe: t.tipe,
        nominal: t.nominal,
        ket: t.ket,
        tgl: t.tgl,
      })),
    }
  }
}
