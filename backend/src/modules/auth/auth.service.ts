import {
  BadRequestException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import * as bcrypt from 'bcryptjs'
import { PrismaService } from '../../database/prisma.service'
import type { JwtUser } from '../../common/decorators/current-user.decorator'

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwtService: JwtService,
  ) {}

  async login(nim: string, password: string) {
    const user = await this.prisma.user.findUnique({
      where: { nim },
      include: { memberships: true },
    })

    if (!user || !user.aktif) {
      throw new UnauthorizedException(
        'NIM tidak terdaftar atau akun nonaktif. Hanya NIM terdaftar yang bisa masuk.',
      )
    }

    const valid = await bcrypt.compare(password, user.passwordHash)
    if (!valid) {
      throw new UnauthorizedException('Password salah.')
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

    const accessToken = await this.jwtService.signAsync(payload)

    return {
      accessToken,
      user: {
        nim: user.nim,
        nama: user.nama,
        mustChangePassword: user.mustChangePassword,
        memberships: payload.memberships,
      },
    }
  }

  async changePassword(userId: string, newPassword: string) {
    if (!newPassword || newPassword.length < 8) {
      throw new BadRequestException('Password baru minimal 8 karakter')
    }

    const passwordHash = await bcrypt.hash(newPassword, 10)
    await this.prisma.user.update({
      where: { id: userId },
      data: { passwordHash, mustChangePassword: false },
    })

    return { ok: true }
  }
}
