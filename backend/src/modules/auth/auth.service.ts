import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { ConfigService } from '@nestjs/config'
import { JwtService } from '@nestjs/jwt'
import * as bcrypt from 'bcryptjs'
import { BCRYPT_COST, getRequiredJwtSecret } from '../../config/env.validation'
import { getActivePeriodId } from '../../common/utils/security.utils'
import { PrismaService } from '../../database/prisma.service'
import type { JwtUser } from '../../common/decorators/current-user.decorator'

const GENERIC_LOGIN_ERROR = 'NIM atau password salah.'

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  private async issueTokens(payload: JwtUser) {
    const secret = getRequiredJwtSecret(this.config.get<string>('JWT_SECRET'))
    const accessToken = await this.jwtService.signAsync(payload, {
      secret,
      expiresIn: this.config.get<string>('JWT_ACCESS_EXPIRES_IN', '15m'),
    })
    const refreshToken = await this.jwtService.signAsync(
      { sub: payload.sub, type: 'refresh' },
      {
        secret,
        expiresIn: this.config.get<string>('JWT_REFRESH_EXPIRES_IN', '7d'),
      },
    )
    return { accessToken, refreshToken }
  }

  async login(nim: string, password: string) {
    const cleanNim = nim.trim()
    const user = await this.prisma.user.findUnique({
      where: { nim: cleanNim },
      include: { memberships: true },
    })

    if (!user || !user.aktif) {
      await this.logFailedLogin(cleanNim)
      throw new UnauthorizedException(GENERIC_LOGIN_ERROR)
    }

    const valid = await bcrypt.compare(password, user.passwordHash)
    if (!valid) {
      await this.logFailedLogin(cleanNim)
      throw new UnauthorizedException(GENERIC_LOGIN_ERROR)
    }

    const payload: JwtUser = {
      sub: user.id,
      nim: user.nim,
      nama: user.nama,
      memberships: user.memberships.map((m) => ({
        unitId: m.unitId,
        role: m.role,
      })),
    }

    const { accessToken, refreshToken } = await this.issueTokens(payload)

    return {
      accessToken,
      refreshToken,
      user: {
        nim: user.nim,
        nama: user.nama,
        mustChangePassword: user.mustChangePassword,
        memberships: payload.memberships,
      },
    }
  }

  async refresh(refreshToken: string) {
    if (!refreshToken) {
      throw new UnauthorizedException('Refresh token diperlukan')
    }

    try {
      const secret = getRequiredJwtSecret(this.config.get<string>('JWT_SECRET'))
      const decoded = await this.jwtService.verifyAsync<{
        sub: string
        type?: string
      }>(refreshToken, { secret })

      if (decoded.type !== 'refresh') {
        throw new UnauthorizedException('Token bukan refresh token')
      }

      const user = await this.prisma.user.findUnique({
        where: { id: decoded.sub },
        include: { memberships: true },
      })
      if (!user || !user.aktif) {
        throw new UnauthorizedException('Akun nonaktif atau tidak ditemukan')
      }

      const payload: JwtUser = {
        sub: user.id,
        nim: user.nim,
        nama: user.nama,
        memberships: user.memberships.map((m) => ({
          unitId: m.unitId,
          role: m.role,
        })),
      }

      return this.issueTokens(payload)
    } catch {
      throw new UnauthorizedException('Refresh token tidak valid atau kedaluwarsa')
    }
  }

  async changePassword(userId: string, newPassword: string) {
    if (!newPassword || newPassword.length < 8) {
      throw new BadRequestException('Password baru minimal 8 karakter')
    }

    const passwordHash = await bcrypt.hash(newPassword, BCRYPT_COST)
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash, mustChangePassword: false },
    })

    return { ok: true }
  }

  private async logFailedLogin(nim: string) {
    try {
      const periodId = await getActivePeriodId(this.prisma)
      await this.prisma.activityLog.create({
        data: {
          periodId,
          by: nim || 'unknown',
          aksi: 'Percobaan login gagal',
          modul: 'Security',
        },
      })
    } catch {
      // Abaikan jika period belum ada
    }
  }
}
