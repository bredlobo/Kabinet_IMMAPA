import { Module } from '@nestjs/common'
import { ConfigModule } from '@nestjs/config'
import { PrismaModule } from './database/prisma.module'
import { ActivityLogModule } from './modules/activity-log/activity-log.module'
import { AuthModule } from './modules/auth/auth.module'
import { KeuanganModule } from './modules/keuangan/keuangan.module'
import { MasterModule } from './modules/master/master.module'
import { MembersModule } from './modules/members/members.module'
import { MomModule } from './modules/mom/mom.module'
import { ProkerModule } from './modules/proker/proker.module'
import { RapatModule } from './modules/rapat/rapat.module'
import { SuratModule } from './modules/surat/surat.module'

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true }),
    PrismaModule,
    AuthModule,
    ProkerModule,
    SuratModule,
    MomModule,
    RapatModule,
    KeuanganModule,
    MembersModule,
    MasterModule,
    ActivityLogModule,
  ],
})
export class AppModule {}
