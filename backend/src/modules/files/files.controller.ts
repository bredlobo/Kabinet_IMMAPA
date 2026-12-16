import {
  BadRequestException,
  Controller,
  Get,
  NotFoundException,
  Param,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common'
import type { FastifyReply, FastifyRequest } from 'fastify'
import * as fs from 'fs/promises'
import * as path from 'path'
import {
  CurrentUser,
  type JwtUser,
} from '../../common/decorators/current-user.decorator'
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard'
import { validateUploadedFile } from '../../common/utils/file-validator'
import { PrismaService } from '../../database/prisma.service'

const PRIVATE_UPLOAD_DIR = path.resolve(process.cwd(), 'uploads')
const SAFE_UUID_FILENAME =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|docx|doc|jpg|jpeg|png|webp)$/i

const MIME_BY_EXT: Record<string, string> = {
  '.pdf': 'application/pdf',
  '.docx':
    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  '.doc': 'application/msword',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
}

@UseGuards(JwtAuthGuard)
@Controller('files')
export class FilesController {
  constructor(private readonly prisma: PrismaService) {}

  // Upload terautentikasi: whitelist ext + validasi magic bytes + nama UUID di folder privat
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

    await fs.mkdir(PRIVATE_UPLOAD_DIR, { recursive: true })
    const destPath = path.join(PRIVATE_UPLOAD_DIR, validated.storedName)
    await fs.writeFile(destPath, buffer)

    await this.prisma.activityLog.create({
      data: {
        periodId: '2027',
        by: user.nama,
        aksi: `Upload file aman: ${validated.originalName} (${validated.storedName})`,
        modul: 'Files',
      },
    })

    return {
      fileName: validated.originalName,
      storedName: validated.storedName,
      fileUrl: `/api/files/${validated.storedName}`,
      size: validated.size,
    }
  }

  // Akses file WAJIB terautentikasi (bukan URL publik statis) + proteksi path traversal
  @Get(':storedName')
  async download(
    @Param('storedName') storedName: string,
    @Res() reply: FastifyReply,
  ) {
    if (!SAFE_UUID_FILENAME.test(storedName)) {
      throw new BadRequestException('Nama file tidak valid')
    }

    const fullPath = path.join(PRIVATE_UPLOAD_DIR, storedName)
    try {
      const data = await fs.readFile(fullPath)
      const ext = path.extname(storedName).toLowerCase()
      reply
        .header('Content-Type', MIME_BY_EXT[ext] || 'application/octet-stream')
        .header('X-Content-Type-Options', 'nosniff')
        .header('Cache-Control', 'private, no-store')
        .send(data)
    } catch {
      throw new NotFoundException('File tidak ditemukan')
    }
  }
}
