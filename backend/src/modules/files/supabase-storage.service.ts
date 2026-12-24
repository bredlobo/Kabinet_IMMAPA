import {
  Injectable,
  InternalServerErrorException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'

@Injectable()
export class SupabaseStorageService {
  constructor(private readonly config: ConfigService) {}

  private getConfig() {
    const url = this.config.get<string>('SUPABASE_URL')?.replace(/\/$/, '')
    const serviceKey = this.config.get<string>('SUPABASE_SERVICE_ROLE_KEY')
    const bucket =
      this.config.get<string>('SUPABASE_STORAGE_BUCKET') || 'immapa-files'

    if (!url || !serviceKey) {
      throw new ServiceUnavailableException(
        'Object storage belum dikonfigurasi. Isi SUPABASE_URL dan SUPABASE_SERVICE_ROLE_KEY di backend/.env',
      )
    }

    return { url, serviceKey, bucket }
  }

  async uploadPrivateObject(
    storedName: string,
    buffer: Buffer,
    contentType: string,
  ): Promise<void> {
    const { url, serviceKey, bucket } = this.getConfig()
    const endpoint = `${url}/storage/v1/object/${encodeURIComponent(bucket)}/${encodeURIComponent(storedName)}`

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        apikey: serviceKey,
        'Content-Type': contentType,
        'x-upsert': 'false',
      },
      body: new Uint8Array(buffer),
    })

    if (!res.ok) {
      const detail = await res.text().catch(() => res.statusText)
      throw new InternalServerErrorException(
        `Gagal mengunggah file ke Supabase Storage (${res.status}): ${detail}`,
      )
    }
  }

  async downloadPrivateObject(
    storedName: string,
  ): Promise<{ buffer: Buffer; contentType: string }> {
    const { url, serviceKey, bucket } = this.getConfig()
    const endpoint = `${url}/storage/v1/object/authenticated/${encodeURIComponent(bucket)}/${encodeURIComponent(storedName)}`

    const res = await fetch(endpoint, {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${serviceKey}`,
        apikey: serviceKey,
      },
    })

    if (res.status === 404 || res.status === 400) {
      throw new NotFoundException('File tidak ditemukan di object storage')
    }
    if (!res.ok) {
      const detail = await res.text().catch(() => res.statusText)
      throw new InternalServerErrorException(
        `Gagal mengunduh file dari Supabase Storage (${res.status}): ${detail}`,
      )
    }

    const arrayBuffer = await res.arrayBuffer()
    return {
      buffer: Buffer.from(arrayBuffer),
      contentType:
        res.headers.get('content-type') || 'application/octet-stream',
    }
  }
}
