import { Logger } from '@nestjs/common';
import { AsyncLocalStorage } from 'async_hooks';

/**
 * Lifecycle evidence (Section 6): ONE protected route is instrumented,
 * PATCH /api/requests/:id. Every stage it passes through writes a numbered
 * "Lifecycle" log line, so the logs show the real execution order for a
 * successful request, an authentication failure (401) and a validation failure (400).
 *
 * The request context (request ID + "is this the traced route?") is carried with
 * AsyncLocalStorage, which the middleware starts for every request. Nothing
 * request-specific is stored in singleton fields.
 */
export interface RequestContext {
  requestId: string;
  traced: boolean;
}

export const requestContext = new AsyncLocalStorage<RequestContext>();
export const lifecycleLogger = new Logger('Lifecycle');

/** The instrumented route: PATCH /api/requests/:id (edit own OPEN request). */
export function isTracedRoute(method: string, url: string): boolean {
  const path = url.split('?')[0];
  return method === 'PATCH' && /^\/api\/requests\/[^/]+\/?$/.test(path);
}

/** Log one lifecycle stage, only for the instrumented route. */
export function traceStep(step: string): void {
  const ctx = requestContext.getStore();
  if (ctx?.traced) {
    lifecycleLogger.log(`[${ctx.requestId}] ${step}`);
  }
}
