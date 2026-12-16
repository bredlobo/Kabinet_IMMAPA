import { Module } from '@nestjs/common'
import { RapatController } from './rapat.controller'

@Module({
  controllers: [RapatController],
})
export class RapatModule {}
