import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { FIXFLOW_STORE } from './storage/storage.constants';
import { IFixFlowStorage } from './storage/storage.interface';
import { seedDemoData, DEMO_PASSWORD } from './seed-data';

async function seed() {
  console.log('--- Starting FixFlow Data Seeding ---');
  const app = await NestFactory.createApplicationContext(AppModule, {
    logger: ['error', 'warn'],
  });

  const storage = app.get<IFixFlowStorage>(FIXFLOW_STORE);
  await storage.clear();

  console.log('Seeding Categories, Users and Representative Requests...');
  await seedDemoData(storage);

  const users = await storage.getAllUsers();
  const categories = await storage.listCategories(false);
  const requests = await storage.getAllRequests();
  const statuses = [...new Set(requests.map((r) => r.status))].join(', ');

  console.log('Seeding completed successfully!');
  console.log(
    `Created ${categories.length} categories, ${users.length} users, ${requests.length} requests (${statuses}).`,
  );
  console.log('----------------------------------------------------');
  console.log(`Demonstration Credentials (Password for all: ${DEMO_PASSWORD})`);
  console.log('Dispatcher:  dispatcher@fixflow.edu');
  console.log('Technician 1: tech.ali@fixflow.edu    (Electrical, IT Support)');
  console.log('Technician 2: tech.hamza@fixflow.edu  (Plumbing, Furniture)');
  console.log('Technician 3: tech.usman@fixflow.edu  (IT Support, Electrical)');
  console.log('Requester 1:  sarah.ahmed@fixflow.edu');
  console.log('Requester 2:  bilal.hassan@fixflow.edu');
  console.log('----------------------------------------------------');
  console.log(
    'Note: storage is in-memory. The API server loads this same demo data',
  );
  console.log('automatically every time it starts (npm run start:dev).');

  await app.close();
}

seed().catch((err) => {
  console.error('Seeding failed:', err);
  process.exit(1);
});
