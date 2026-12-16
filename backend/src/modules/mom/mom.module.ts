import { Module } from '@nestjs/common'
import { MomController } from './mom.controller'

@Module({
  controllers: [MomController],
})
export class MomModule {}
