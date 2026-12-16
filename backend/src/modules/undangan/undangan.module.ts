import { Module } from '@nestjs/common'
import { UndanganController } from './undangan.controller'

@Module({
  controllers: [UndanganController],
})
export class UndanganModule {}
