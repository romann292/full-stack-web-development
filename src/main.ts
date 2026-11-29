import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { ValidationPipe } from '@nestjs/common';
import { AppModule } from './app.module';
import { ResponseTransformInterceptor } from './common/interceptors/response-transform.interceptor';
import { AllExceptionsFilter } from './common/filters/http-exception.filter';
import { FIXFLOW_STORE } from './storage/storage.constants';
import { IFixFlowStorage } from './storage/storage.interface';
import { seedDemoData } from './seed-data';

// Storage is in-memory, so the server loads the same demo data as `npm run seed`
// every time it starts (only when the store is empty).
async function autoSeedOnStartup(storage: IFixFlowStorage) {
  const existingUsers = await storage.getAllUsers();
  if (existingUsers.length > 0) return;
  await seedDemoData(storage);
}

async function bootstrap() {
  const app = await NestFactory.create<NestExpressApplication>(AppModule);

  // Global API prefix as required by API contract
  app.setGlobalPrefix('api');

  // Every route lives under /api, so opening http://localhost:<port>/ in a
  // browser used to return 404 "Cannot GET /". Send visitors to /api instead.
  const httpAdapter = app.getHttpAdapter();
  httpAdapter.get('/', (_req, res) => httpAdapter.redirect(res, 302, '/api'));

  // Global ValidationPipe strictly configured according to Section 5
  app.useGlobalPipes(
    new ValidationPipe({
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

  // Ensure default demo data is populated in memory
  const storage = app.get<IFixFlowStorage>(FIXFLOW_STORE);
  await autoSeedOnStartup(storage);

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`FixFlow Application is running on: http://localhost:${port}/api`);
}

bootstrap();
