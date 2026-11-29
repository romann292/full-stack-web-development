/**
 * Required scenario 10 (part): storage-provider replacement.
 * Kept in its own file because Passport registers the 'jwt' strategy globally,
 * so two Nest apps in one test file would share (and overwrite) that strategy.
 */
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import * as request from 'supertest';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { FIXFLOW_STORE } from '../src/storage/storage.constants';
import { InMemoryStorageService } from '../src/storage/in-memory-storage.service';
import { FakeAlternativeStorageService } from './fake-storage.service';

describe('10. Storage-provider replacement: FIXFLOW_STORE bound to a fake implementation', () => {
  let app: INestApplication;
  let fake: FakeAlternativeStorageService;

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
      .overrideProvider(FIXFLOW_STORE) // only the token binding changes
      .useClass(FakeAlternativeStorageService)
      .compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
    fake = app.get<FakeAlternativeStorageService>(FIXFLOW_STORE);
  });

  afterAll(async () => {
    await app.close();
  });

  it('injects the fake implementation everywhere FIXFLOW_STORE is used, without editing business services', async () => {
    expect(fake).toBeInstanceOf(FakeAlternativeStorageService);
    const http = () => request(app.getHttpServer());

    // AuthService -> UsersService -> FIXFLOW_STORE (fake)
    await http()
      .post('/api/auth/register')
      .send({ fullName: 'Fake Store User', email: 'fake@campus.edu', password: 'Password123' })
      .expect(201);
    const token = (
      await http().post('/api/auth/login').send({ email: 'fake@campus.edu', password: 'Password123' }).expect(200)
    ).body.data.accessToken;

    // RequestsService -> FIXFLOW_STORE (fake)
    const cat = await fake.createCategory({ name: 'Electrical', description: 'Electrical work', active: true });
    const created = await http()
      .post('/api/requests')
      .set('Authorization', `Bearer ${token}`)
      .send({
        title: 'Projector not turning on',
        description: 'The ceiling projector in the lecture hall does not power on at all.',
        categoryId: cat.id,
        building: 'CS Block',
        room: 'Room-101',
        priority: 'MEDIUM',
      })
      .expect(201);

    expect(created.body.data.storageProvider).toBe('FakeAlternativeStorageService');
    expect(fake.calls).toEqual(['createUser:fake@campus.edu', 'createRequest:Projector not turning on']);
  });

  it('the default binding is the in-memory implementation', async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    expect(moduleRef.get(FIXFLOW_STORE)).toBeInstanceOf(InMemoryStorageService);
    expect(moduleRef.get(FIXFLOW_STORE)).not.toBeInstanceOf(FakeAlternativeStorageService);
    await moduleRef.close();
  });
});
