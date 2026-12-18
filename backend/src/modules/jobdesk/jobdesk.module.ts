import { Module } from '@nestjs/common'
import { JobdeskController } from './jobdesk.controller'

@Module({
  controllers: [JobdeskController],
})
export class JobdeskModule {}
