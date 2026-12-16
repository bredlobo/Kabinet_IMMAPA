import { Module } from '@nestjs/common'
import { ProkerController } from './proker.controller'

@Module({
  controllers: [ProkerController],
})
export class ProkerModule {}
