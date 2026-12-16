import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common'
import { JwtService } from '@nestjs/jwt'
import { ConfigService } from '@nestjs/config'
import { getRequiredJwtSecret } from '../../config/env.validation'

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwtService: JwtService,
    private readonly config: ConfigService,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest()
    const authHeader: string | undefined = request.headers?.authorization

    if (!authHeader?.startsWith('Bearer ')) {
      throw new UnauthorizedException('Token autentikasi diperlukan')
    }

    const token = authHeader.slice(7)
    try {
      const secret = getRequiredJwtSecret(this.config.get<string>('JWT_SECRET'))
      const payload = await this.jwtService.verifyAsync(token, { secret })
      request.user = payload
      return true
    } catch {
      throw new UnauthorizedException('Token tidak valid atau kedaluwarsa')
    }
  }
}
