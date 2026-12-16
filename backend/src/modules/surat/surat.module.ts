import { Module } from '@nestjs/common'
import { SuratController } from './surat.controller'

@Module({
  controllers: [SuratController],
})
export class SuratModule {}
