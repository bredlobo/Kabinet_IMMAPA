import { Module } from '@nestjs/common'
import { PosterController } from './poster.controller'

@Module({
  controllers: [PosterController],
})
export class PosterModule {}
