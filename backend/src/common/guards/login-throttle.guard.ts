import {
  CanActivate,
  ExecutionContext,
  HttpException,
  HttpStatus,
  Injectable,
} from '@nestjs/common'

interface Bucket {
  count: number
  resetAt: number
}

const WINDOW_MS = 15 * 60 * 1000 // 15 menit
const MAX_ATTEMPTS = 5

@Injectable()
export class LoginThrottleGuard implements CanActivate {
  private readonly buckets = new Map<string, Bucket>()

  checkKey(key: string, now = Date.now()): void {
    const existing = this.buckets.get(key)
    if (!existing || now > existing.resetAt) {
      this.buckets.set(key, { count: 1, resetAt: now + WINDOW_MS })
      return
    }

    if (existing.count >= MAX_ATTEMPTS) {
      const waitMinutes = Math.ceil((existing.resetAt - now) / 60000)
      throw new HttpException(
        `Terlalu banyak percobaan login. Coba lagi dalam ${waitMinutes} menit.`,
        HttpStatus.TOO_MANY_REQUESTS,
      )
    }

    existing.count += 1
  }

  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest()
    const ip =
      req.ip ||
      req.headers?.['x-forwarded-for'] ||
      req.socket?.remoteAddress ||
      'unknown'
    const nim = typeof req.body?.nim === 'string' ? req.body.nim.trim() : ''
    const key = `${ip}:${nim}`
    this.checkKey(key)
    return true
  }
}
