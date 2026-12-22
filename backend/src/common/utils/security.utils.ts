import { ForbiddenException } from '@nestjs/common'
import type { PrismaClient } from '@prisma/client'

export async function assertActivePeriod(
  prisma: Pick<PrismaClient, 'period'>,
  periodId: string,
): Promise<void> {
  const period = await prisma.period.findUnique({ where: { id: periodId } })
  if (!period || !period.active) {
    throw new ForbiddenException(
      `Periode "${periodId}" sudah diarsipkan (hanya baca) atau tidak valid.`,
    )
  }
}

// Hanya izinkan path upload terautentikasi internal (/api/files/<uuid>.<ext>) atau blob: untuk dev lokal
export const SAFE_FILE_URL_REGEX =
  /^(\/api\/files\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|docx|doc|jpg|jpeg|png|webp)|blob:https?:\/\/localhost:\d+\/[0-9a-f-]+)$/i

export function isSafeFileUrl(url: string): boolean {
  return SAFE_FILE_URL_REGEX.test(url.trim())
}
