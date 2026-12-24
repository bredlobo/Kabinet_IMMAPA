import { Module } from '@nestjs/common'
import { FilesController } from './files.controller'
import { SupabaseStorageService } from './supabase-storage.service'

@Module({
  controllers: [FilesController],
  providers: [SupabaseStorageService],
  exports: [SupabaseStorageService],
})
export class FilesModule {}
