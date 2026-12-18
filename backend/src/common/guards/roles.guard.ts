import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
} from '@nestjs/common'
import { Reflector } from '@nestjs/core'
import { Role } from '@prisma/client'
import { ROLES_KEY } from '../decorators/roles.decorator'
import type { JwtUser } from '../decorators/current-user.decorator'

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ])
    if (!requiredRoles || requiredRoles.length === 0) return true

    const request = context.switchToHttp().getRequest()
    const user: JwtUser | undefined = request.user
    if (!user) throw new ForbiddenException('Akses ditolak')

    const hasRole = user.memberships.some((m) =>
      requiredRoles.includes(m.role),
    )
    if (!hasRole) {
      throw new ForbiddenException('Peran Anda tidak memiliki izin untuk aksi ini')
    }
    return true
  }
}

export function assertUnitAccess(user: JwtUser, targetUnitId: string): void {
  const allowed = user.memberships.some(
    (m) =>
      m.unitId === '*' ||
      m.role === Role.SEKRETARIS_INTI ||
      m.unitId === targetUnitId ||
      ((m.role === Role.CENDRAWAKU || m.role === Role.KETUA_WAKIL_CENDRAWAKU) &&
        m.unitId === 'cendrawaku' &&
        (targetUnitId === 'cendrawaku' ||
          targetUnitId.startsWith('cendrawaku-'))),
  )
  if (!allowed) {
    throw new ForbiddenException(
      'Anda hanya dapat mengedit data pada divisi/unit Anda sendiri',
    )
  }
}
