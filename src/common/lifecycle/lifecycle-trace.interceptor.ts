import {
  CallHandler,
  ExecutionContext,
  HttpException,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import { Observable, throwError } from 'rxjs';
import { catchError, tap } from 'rxjs/operators';
import { traceStep } from './lifecycle-trace';

/**
 * Method-scoped interceptor bound only to PATCH /api/requests/:id.
 * Runs inside the global ResponseTransformInterceptor (global -> controller -> method),
 * so on the way out it sees the raw handler result before it is wrapped.
 */
@Injectable()
export class LifecycleTraceInterceptor implements NestInterceptor {
  intercept(_context: ExecutionContext, next: CallHandler): Observable<unknown> {
    traceStep(
      '4. Interceptors (entry): global ResponseTransformInterceptor, then method-scoped LifecycleTraceInterceptor',
    );
    return next.handle().pipe(
      tap(() =>
        traceStep(
          '7. Interceptors (return): handler result received; ResponseTransformInterceptor wraps it as { success, data, requestId }',
        ),
      ),
      catchError((err) => {
        const status = err instanceof HttpException ? err.getStatus() : 500;
        traceStep(
          `7. Interceptors (error): ${status} ${err?.constructor?.name ?? 'Error'} passes through unwrapped to the exception filter`,
        );
        return throwError(() => err);
      }),
    );
  }
}
