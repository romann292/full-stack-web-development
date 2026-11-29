import { INestApplication } from '@nestjs/common';
import { StrictValidationPipe } from './common/pipes/strict-validation.pipe';
import { ResponseTransformInterceptor } from './common/interceptors/response-transform.interceptor';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';

/**
 * Global application configuration, shared by main.ts and the e2e tests so the
 * tests exercise exactly the same pipeline as the running server.
 */
export function configureApp(app: INestApplication): void {
  // Global API prefix as required by API contract
  app.setGlobalPrefix('api');

  // Every route lives under /api, so opening http://localhost:<port>/ in a
  // browser used to return 404 "Cannot GET /". Send visitors to /api instead.
  const httpAdapter = app.getHttpAdapter();
  httpAdapter.get('/', (_req, res) => httpAdapter.redirect(res, 302, '/api'));

  // Global ValidationPipe strictly configured according to Section 5
  // (StrictValidationPipe = ValidationPipe that leaves route params to ParseIntPipe)
  app.useGlobalPipes(
    new StrictValidationPipe({
      transform: true,
      whitelist: true,
      forbidNonWhitelisted: true,
      transformOptions: {
        enableImplicitConversion: false,
      },
    }),
  );

  // Global Interceptor: wrap success responses as { success: true, data, requestId }
  app.useGlobalInterceptors(new ResponseTransformInterceptor());

  // Global Filter: clean error outputs with requestId and status code
  app.useGlobalFilters(new AllExceptionsFilter());
}
