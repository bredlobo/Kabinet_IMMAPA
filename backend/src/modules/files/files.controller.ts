import {
  BadRequestException,
  Controller,
  Get,
  Param,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common'
import type { FastifyReply, FastifyRequest } from 'fastify'
import * as path from 'path'
import {
  CurrentUser,
  type JwtUser,
} from '../../common/decorators/current-user.decorator'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import {
  MIME_BY_EXT,
  validateUploadedFile,
} from '../../common/utils/file-validator'
import { getActivePeriodId } from '../../common/utils/security.utils'
import { PrismaService } from '../../database/prisma.service'
import { SupabaseStorageService } from './supabase-storage.service'

const SAFE_UUID_FILENAME =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|docx|doc|jpg|jpeg|png|webp|mp4|webm|mov)$/i

@UseGuards(JwtAuthGuard)
@Controller('files')
export class FilesController {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: SupabaseStorageService,
  ) {}

  // Upload terautentikasi: whitelist ext + magic bytes + batas ukuran + simpan ke Supabase Storage (bucket privat)
  @Post('upload')
  async upload(@Req() req: FastifyRequest, @CurrentUser() user: JwtUser) {
    const file = await (
      req as unknown as {
        file: () => Promise<{
          filename: string
          toBuffer: () => Promise<Buffer>
        } | null>
      }
    ).file()

    if (!file) {
      throw new BadRequestException('File upload diperlukan')
    }

    const buffer = await file.toBuffer()
    const validated = validateUploadedFile(file.filename, buffer)

    await this.storage.uploadPrivateObject(
      validated.storedName,
      buffer,
      validated.mimeType,
    )

    const periodId = await getActivePeriodId(this.prisma)
    await this.prisma.activityLog.create({
      data: {
        periodId,
        by: user.nama,
        aksi: `Upload file aman ke object storage: ${validated.originalName} (${validated.storedName})`,
        modul: 'Files',
      },
    })

    return {
      fileName: validated.originalName,
      storedName: validated.storedName,
      fileUrl: `/api/files/${validated.storedName}`,
      mimeType: validated.mimeType,
      size: validated.size,
    }
  }

  // Akses file WAJIB terautentikasi JWT — mengambil dari bucket privat Supabase Storage
  @Get(':storedName')
  async download(
    @Param('storedName') storedName: string,
    @Res() reply: FastifyReply,
  ) {
    if (!SAFE_UUID_FILENAME.test(storedName)) {
      throw new BadRequestException('Nama file tidak valid')
    }

    const { buffer, contentType } =
      await this.storage.downloadPrivateObject(storedName)
    const ext = path.extname(storedName).toLowerCase()

    reply
      .header(
        'Content-Type',
        MIME_BY_EXT[ext] || contentType || 'application/octet-stream',
      )
      .header('X-Content-Type-Options', 'nosniff')
      .header('Cache-Control', 'private, no-store')
      .send(buffer)
  }
}
