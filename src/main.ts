import { NestFactory } from '@nestjs/core';
import { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module';
import { configureApp } from './app.setup';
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

  // Prefix, root redirect, global ValidationPipe, interceptor and filter
  configureApp(app);

  // Ensure default demo data is populated in memory
  const storage = app.get<IFixFlowStorage>(FIXFLOW_STORE);
  await autoSeedOnStartup(storage);

  const port = process.env.PORT || 3000;
  await app.listen(port);
  console.log(`FixFlow Application is running on: http://localhost:${port}/api`);
}

bootstrap();
