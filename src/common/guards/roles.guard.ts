import { Injectable, CanActivate, ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ROLES_KEY } from '../decorators/roles.decorator';
import { UserRole } from '../enums';
import { traceStep } from '../lifecycle/lifecycle-trace';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<UserRole[]>(
      ROLES_KEY,
      [context.getHandler(), context.getClass()],
    );

    if (!requiredRoles || requiredRoles.length === 0) {
      traceStep('3. RolesGuard (controller-scoped): no @Roles() metadata, allowed');
      return true;
    }

    const { user } = context.switchToHttp().getRequest();
    const allowed = !!user && requiredRoles.includes(user.role);
    traceStep(
      `3. RolesGuard (controller-scoped): requires [${requiredRoles.join(', ')}], user is ${user?.role} -> ${allowed ? 'allowed' : 'DENIED (403)'}`,
    );
    return allowed;
  }
}
