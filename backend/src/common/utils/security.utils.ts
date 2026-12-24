import { ForbiddenException, NotFoundException } from '@nestjs/common'
import type { PrismaClient } from '@prisma/client'

export async function getActivePeriodId(
  prisma: Pick<PrismaClient, 'period'>,
): Promise<string> {
  const active = await prisma.period.findFirst({
    where: { active: true },
    orderBy: { createdAt: 'desc' },
  })
  if (active) return active.id

  const latest = await prisma.period.findFirst({
    orderBy: { createdAt: 'desc' },
  })
  if (latest) return latest.id

  throw new NotFoundException('Belum ada periode yang terdaftar di database.')
}

export async function resolvePeriodId(
  prisma: Pick<PrismaClient, 'period'>,
  periodId?: string,
): Promise<string> {
  const trimmed = periodId?.trim()
  if (trimmed) return trimmed
  return getActivePeriodId(prisma)
}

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

// Hanya izinkan path upload terautentikasi internal (/api/files/<uuid>.<ext>) — TOLAK blob:, data:, dan URL eksternal
export const SAFE_FILE_URL_REGEX =
  /^\/api\/files\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(pdf|docx|doc|jpg|jpeg|png|webp|mp4|webm|mov)$/i

export function isSafeFileUrl(url: string): boolean {
  return SAFE_FILE_URL_REGEX.test(url.trim())
}
