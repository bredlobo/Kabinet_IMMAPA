import { createParamDecorator, ExecutionContext } from '@nestjs/common'
import { Role } from '@prisma/client'

export interface JwtUser {
  sub: string
  nim: string
  nama: string
  memberships: Array<{ unitId: string; role: Role }>
}

export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): JwtUser => {
    const request = ctx.switchToHttp().getRequest()
    return request.user
  },
)
