import { Injectable, UnauthorizedException } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { traceStep } from '../lifecycle/lifecycle-trace';

@Injectable()
export class JwtAuthGuard extends AuthGuard('jwt') {
  handleRequest(err: any, user: any) {
    if (err || !user) {
      traceStep(
        '2. JwtAuthGuard (controller-scoped): REJECTED - missing, invalid or expired token -> 401. RolesGuard, interceptors, pipes and the controller are skipped',
      );
      throw err || new UnauthorizedException('Authentication token missing, invalid, or expired');
    }
    traceStep(
      `2. JwtAuthGuard (controller-scoped): token valid, user #${user.id} (${user.role}) attached to the request`,
    );
    return user;
  }
}
