import { Module } from '@nestjs/common'
import { KeuanganController } from './keuangan.controller'

@Module({
  controllers: [KeuanganController],
})
export class KeuanganModule {}
