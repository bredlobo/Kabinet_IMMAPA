import { Controller, Get, Query, UseGuards } from '@nestjs/common'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { PrismaService } from '../../database/prisma.service'

@UseGuards(JwtAuthGuard)
@Controller('activity-log')
export class ActivityLogController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  list(@Query('period') period = '2027', @Query('modul') modul?: string) {
    return this.prisma.activityLog.findMany({
      where: {
        periodId: period,
        ...(modul ? { modul } : {}),
      },
      orderBy: { createdAt: 'desc' },
      take: 100,
    })
  }
}
