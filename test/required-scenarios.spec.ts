/**
 * Required acceptance scenarios from the assignment brief (Section "Required acceptance scenarios").
 * Each describe() block is named after one scenario, so `npm test` output doubles as evidence.
 * The app is configured with configureApp(), i.e. exactly the same pipeline as the running server.
 */
import { Test } from '@nestjs/testing';
import { INestApplication } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as request from 'supertest';
import * as bcrypt from 'bcryptjs';
import * as jwt from 'jsonwebtoken';
import { AppModule } from '../src/app.module';
import { configureApp } from '../src/app.setup';
import { FIXFLOW_STORE } from '../src/storage/storage.constants';
import { IFixFlowStorage } from '../src/storage/storage.interface';
import { seedDemoData } from '../src/seed-data';
import { lifecycleLogger } from '../src/common/lifecycle/lifecycle-trace';
import { User, UserRole, Category } from '../src/common/enums';

const PASSWORD = 'Password123';

describe('FixFlow - required acceptance scenarios (assignment brief)', () => {
  let app: INestApplication;
  let storage: IFixFlowStorage;

  const api = () => request(app.getHttpServer());
  const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleRef.createNestApplication({ logger: false });
    configureApp(app);
    await app.init();
    storage = app.get<IFixFlowStorage>(FIXFLOW_STORE);
  });

  afterAll(async () => {
    await app.close();
  });

  interface Env {
    cat: { elec: Category; plumb: Category; it: Category; furn: Category };
    dispatcher: User;
    ali: User; // Electrical + IT
    hamza: User; // Plumbing + Furniture
    usman: User; // IT + Electrical
    alice: User;
    bob: User;
    t: Record<'disp' | 'ali' | 'hamza' | 'usman' | 'alice' | 'bob', string>;
  }

  async function freshEnv(): Promise<Env> {
    await storage.clear();
    const hash = await bcrypt.hash(PASSWORD, 10);
    const mkCat = (name: string) =>
      storage.createCategory({ name, description: `${name} maintenance work`, active: true });
    const elec = await mkCat('Electrical');
    const plumb = await mkCat('Plumbing');
    const it = await mkCat('IT Support');
    const furn = await mkCat('Furniture');
    const mkUser = (fullName: string, email: string, role: UserRole, supportedCategoryIds?: number[]) =>
      storage.createUser({ fullName, email, passwordHash: hash, role, supportedCategoryIds });
    const dispatcher = await mkUser('Dispatcher One', 'disp@campus.edu', UserRole.DISPATCHER);
    const ali = await mkUser('Ali Tech', 'ali@campus.edu', UserRole.TECHNICIAN, [elec.id, it.id]);
    const hamza = await mkUser('Hamza Tech', 'hamza@campus.edu', UserRole.TECHNICIAN, [plumb.id, furn.id]);
    const usman = await mkUser('Usman Tech', 'usman@campus.edu', UserRole.TECHNICIAN, [it.id, elec.id]);
    const alice = await mkUser('Alice Requester', 'alice@campus.edu', UserRole.REQUESTER);
    const bob = await mkUser('Bob Requester', 'bob@campus.edu', UserRole.REQUESTER);
    const login = async (email: string) =>
      (await api().post('/api/auth/login').send({ email, password: PASSWORD }).expect(200)).body.data
        .accessToken as string;
    return {
      cat: { elec, plumb, it, furn },
      dispatcher, ali, hamza, usman, alice, bob,
      t: {
        disp: await login('disp@campus.edu'),
        ali: await login('ali@campus.edu'),
        hamza: await login('hamza@campus.edu'),
        usman: await login('usman@campus.edu'),
        alice: await login('alice@campus.edu'),
        bob: await login('bob@campus.edu'),
      },
    };
  }

  const validRequest = (categoryId: number, overrides: Record<string, unknown> = {}) => ({
    title: 'Projector not turning on',
    description: 'The ceiling projector in the lecture hall does not power on at all.',
    categoryId,
    building: 'CS Block',
    room: 'Room-101',
    priority: 'MEDIUM',
    ...overrides,
  });

  async function createRequest(token: string, categoryId: number, overrides: Record<string, unknown> = {}) {
    const res = await api().post('/api/requests').set(bearer(token)).send(validRequest(categoryId, overrides)).expect(201);
    return res.body.data.id as number;
  }

  async function assign(env: Env, id: number, technicianId: number, expected = 200) {
    return api().post(`/api/requests/${id}/assign`).set(bearer(env.t.disp)).send({ technicianId }).expect(expected);
  }

  const RESOLUTION = 'Replaced the faulty part and tested it with the lab staff.';

  /** Drive a request through ASSIGNED -> IN_PROGRESS -> RESOLVED with the given technician. */
  async function resolveWith(env: Env, id: number, tech: User, techToken: string) {
    await assign(env, id, tech.id);
    await api().post(`/api/requests/${id}/start`).set(bearer(techToken)).expect(200);
    await api().post(`/api/requests/${id}/resolve`).set(bearer(techToken)).send({ resolutionNote: RESOLUTION }).expect(200);
  }

  async function history(id: number) {
    return storage.getRequestHistory(id);
  }

  // ---------------------------------------------------------------------------------------------
  describe('1. Register and log in; reject duplicate email, incorrect password, and an attempted role escalation', () => {
    beforeAll(async () => {
      await storage.clear();
    });

    it('registers a REQUESTER with a normalized email and never returns the password hash (201)', async () => {
      const res = await api()
        .post('/api/auth/register')
        .send({ fullName: '  New Student  ', email: '  New.Student@Campus.EDU ', password: PASSWORD })
        .expect(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toMatchObject({ fullName: 'New Student', email: 'new.student@campus.edu', role: 'REQUESTER' });
      expect(res.body.data.passwordHash).toBeUndefined();
      expect(res.body.data.password).toBeUndefined();
      const stored = await storage.findUserByEmail('new.student@campus.edu');
      expect(stored!.passwordHash).not.toBe(PASSWORD);
      expect(await bcrypt.compare(PASSWORD, stored!.passwordHash)).toBe(true);
    });

    it('rejects a duplicate email in different case (409)', async () => {
      await api()
        .post('/api/auth/register')
        .send({ fullName: 'Copy Student', email: 'NEW.STUDENT@campus.edu', password: PASSWORD })
        .expect(409);
    });

    it('logs in with valid credentials and issues a JWT with an expiry (200)', async () => {
      const res = await api().post('/api/auth/login').send({ email: 'new.student@campus.edu', password: PASSWORD }).expect(200);
      const decoded = jwt.decode(res.body.data.accessToken) as jwt.JwtPayload;
      expect(decoded.exp).toBeGreaterThan(decoded.iat!);
      expect(res.body.data.user.passwordHash).toBeUndefined();
    });

    it('rejects an incorrect password (401)', async () => {
      await api().post('/api/auth/login').send({ email: 'new.student@campus.edu', password: 'WrongPass999' }).expect(401);
    });

    it('rejects role escalation, a supplied user ID, and unknown fields (400)', async () => {
      for (const extra of [{ role: 'DISPATCHER' }, { id: 99 }, { isAdmin: true }]) {
        await api()
          .post('/api/auth/register')
          .send({ fullName: 'Sneaky User', email: 'sneaky@campus.edu', password: PASSWORD, ...extra })
          .expect(400);
      }
      expect(await storage.findUserByEmail('sneaky@campus.edu')).toBeNull();
    });

    it('validates password rules and does not trim passwords', async () => {
      await api().post('/api/auth/register').send({ fullName: 'Weak Pass', email: 'weak@campus.edu', password: 'onlyletters' }).expect(400);
      await api().post('/api/auth/register').send({ fullName: 'Space Pass', email: 'space@campus.edu', password: ' Password1 ' }).expect(201);
      await api().post('/api/auth/login').send({ email: 'space@campus.edu', password: 'Password1' }).expect(401);
      await api().post('/api/auth/login').send({ email: 'space@campus.edu', password: ' Password1 ' }).expect(200);
    });
  });

  // ---------------------------------------------------------------------------------------------
  describe("2. Reject missing/invalid/expired tokens and cross-role operations; prevent access to another requester's record", () => {
    let env: Env;
    let aliceReq: number;

    beforeAll(async () => {
      env = await freshEnv();
      aliceReq = await createRequest(env.t.alice, env.cat.elec.id);
    });

    it('rejects a missing, an invalid and an expired token (401)', async () => {
      await api().get('/api/requests').expect(401);
      await api().get('/api/requests').set(bearer('not.a.real.token')).expect(401);
      const secret = app.get(ConfigService).getOrThrow<string>('JWT_SECRET');
      const expired = jwt.sign(
        { sub: env.alice.id, email: env.alice.email, role: env.alice.role, exp: Math.floor(Date.now() / 1000) - 60 },
        secret,
      );
      await api().get('/api/requests').set(bearer(expired)).expect(401);
    });

    it('rejects cross-role operations (403)', async () => {
      await api().post(`/api/requests/${aliceReq}/assign`).set(bearer(env.t.ali)).send({ technicianId: env.ali.id }).expect(403);
      await api().post('/api/categories').set(bearer(env.t.alice)).send({ name: 'HVAC', description: 'Air conditioning units', active: true }).expect(403);
      await api().post('/api/requests').set(bearer(env.t.disp)).send(validRequest(env.cat.elec.id)).expect(403);
      await api().post(`/api/requests/${aliceReq}/close`).set(bearer(env.t.ali)).expect(403);
      await api().post(`/api/requests/${aliceReq}/start`).set(bearer(env.t.alice)).expect(403);
    });

    it("prevents a requester from reading or changing another requester's record (403)", async () => {
      await api().get(`/api/requests/${aliceReq}`).set(bearer(env.t.bob)).expect(403);
      await api().patch(`/api/requests/${aliceReq}`).set(bearer(env.t.bob)).send({ room: 'Room-999' }).expect(403);
      await api().post(`/api/requests/${aliceReq}/cancel`).set(bearer(env.t.bob)).expect(403);
      const list = await api().get('/api/requests').set(bearer(env.t.bob)).expect(200);
      expect(list.body.data.total).toBe(0);
    });

    it('prevents a technician from reading a request that is not assigned to them (403)', async () => {
      await api().get(`/api/requests/${aliceReq}`).set(bearer(env.t.usman)).expect(403);
    });
  });

  // ---------------------------------------------------------------------------------------------
  describe('3. Complete OPEN -> ASSIGNED -> IN_PROGRESS -> RESOLVED -> CLOSED, then submit feedback and verify dashboard counts', () => {
    it('runs the full workflow with correct status codes, history and dashboards', async () => {
      const env = await freshEnv();
      const id = await createRequest(env.t.alice, env.cat.elec.id);

      expect((await assign(env, id, env.ali.id)).body.data.status).toBe('ASSIGNED');
      expect((await api().post(`/api/requests/${id}/start`).set(bearer(env.t.ali)).expect(200)).body.data.status).toBe('IN_PROGRESS');
      expect(
        (await api().post(`/api/requests/${id}/resolve`).set(bearer(env.t.ali)).send({ resolutionNote: RESOLUTION }).expect(200)).body.data.status,
      ).toBe('RESOLVED');
      expect((await api().post(`/api/requests/${id}/close`).set(bearer(env.t.alice)).expect(200)).body.data.status).toBe('CLOSED');

      const fb = await api().post(`/api/requests/${id}/feedback`).set(bearer(env.t.alice)).send({ rating: 4, comment: 'Quick and clean repair.' }).expect(201);
      expect(fb.body.data).toMatchObject({ rating: 4, technicianId: env.ali.id, requesterId: env.alice.id });

      // Details: request, assignment and chronological history with a creation event
      const details = await api().get(`/api/requests/${id}`).set(bearer(env.t.alice)).expect(200);
      expect(details.body.data.assignedTechnician.id).toBe(env.ali.id);
      expect(details.body.data.assignedTechnician.passwordHash).toBeUndefined();
      const h = details.body.data.history;
      expect(h.map((e: any) => [e.oldStatus, e.newStatus])).toEqual([
        [null, 'OPEN'],
        ['OPEN', 'ASSIGNED'],
        ['ASSIGNED', 'IN_PROGRESS'],
        ['IN_PROGRESS', 'RESOLVED'],
        ['RESOLVED', 'CLOSED'],
      ]);
      expect(h.map((e: any) => e.actorId)).toEqual([env.alice.id, env.dispatcher.id, env.ali.id, env.ali.id, env.alice.id]);
      expect(h[3].note).toBe(RESOLUTION);
      h.forEach((e: any) => expect(e.timestamp).toBeDefined());

      const reqDash = await api().get('/api/dashboard').set(bearer(env.t.alice)).expect(200);
      expect(reqDash.body.data.countsByStatus).toMatchObject({ CLOSED: 1, OPEN: 0 });

      const techDash = await api().get('/api/dashboard').set(bearer(env.t.ali)).expect(200);
      expect(techDash.body.data).toMatchObject({ currentWorkload: 0, feedbackCount: 1, averageRating: 4 });
      expect(techDash.body.data.countsByStatus.CLOSED).toBe(1);

      const dispDash = await api().get('/api/dashboard').set(bearer(env.t.disp)).expect(200);
      expect(dispDash.body.data.countsByStatus.CLOSED).toBe(1);
      expect(dispDash.body.data.categories.find((c: any) => c.id === env.cat.elec.id).requestCount).toBe(1);
      expect(dispDash.body.data.technicians.find((t: any) => t.id === env.ali.id)).toMatchObject({
        activeWorkload: 0, feedbackCount: 1, averageRating: 4,
      });
    });
  });

  // ---------------------------------------------------------------------------------------------
  describe('4. Reject short descriptions, unknown body fields, malformed IDs, invalid enum values, and invalid pagination', () => {
    let env: Env;
    let id: number;

    beforeAll(async () => {
      env = await freshEnv();
      id = await createRequest(env.t.alice, env.cat.elec.id);
    });

    it('rejects short descriptions and whitespace-only text (400)', async () => {
      await api().post('/api/requests').set(bearer(env.t.alice)).send(validRequest(env.cat.elec.id, { description: 'Too short' })).expect(400);
      await api().post('/api/requests').set(bearer(env.t.alice)).send(validRequest(env.cat.elec.id, { title: '        ' })).expect(400);
      await api().post('/api/requests').set(bearer(env.t.alice)).send(validRequest(env.cat.elec.id, { room: '   ' })).expect(400);
    });

    it('rejects unknown and prohibited body fields (400)', async () => {
      await api().post('/api/requests').set(bearer(env.t.alice)).send(validRequest(env.cat.elec.id, { urgency: 'now' })).expect(400);
      for (const field of [{ status: 'CLOSED' }, { requesterId: 2 }, { assignedTechnicianId: 2 }, { createdAt: '2026-01-01' }, { history: [] }]) {
        await api().patch(`/api/requests/${id}`).set(bearer(env.t.alice)).send({ title: 'A valid new title', ...field }).expect(400);
      }
      await api().patch(`/api/requests/${id}`).set(bearer(env.t.alice)).send({}).expect(400);
    });

    it('rejects malformed IDs in routes and bodies (400)', async () => {
      for (const bad of ['abc', '1.5', '1e1']) {
        await api().get(`/api/requests/${bad}`).set(bearer(env.t.alice)).expect(400);
      }
      for (const categoryId of ['1', true, 1.5, 0, -3]) {
        await api().post('/api/requests').set(bearer(env.t.alice)).send(validRequest(env.cat.elec.id, { categoryId })).expect(400);
      }
      await assign(env, id, '2' as any, 400);
    });

    it('rejects invalid enum values (400)', async () => {
      await api().post('/api/requests').set(bearer(env.t.alice)).send(validRequest(env.cat.elec.id, { priority: 'URGENT' })).expect(400);
      await api().get('/api/requests?status=DONE').set(bearer(env.t.alice)).expect(400);
      await api().get('/api/requests?priority=low').set(bearer(env.t.alice)).expect(400);
    });

    it('rejects invalid pagination and malformed numeric filters (400)', async () => {
      for (const q of ['page=0', 'page=-1', 'page=1.5', 'page=abc', 'limit=0', 'limit=51', 'limit=1e1', 'categoryId=abc', 'categoryId=2.5']) {
        await api().get(`/api/requests?${q}`).set(bearer(env.t.alice)).expect(400);
      }
      const ok = await api().get('/api/requests?page=1&limit=50').set(bearer(env.t.alice)).expect(200);
      expect(ok.body.data).toMatchObject({ page: 1, limit: 50 });
    });

    it('rejects invalid feedback ratings and whitespace-only comments before any service code runs (400)', async () => {
      for (const body of [{ rating: '5' }, { rating: 6 }, { rating: 0 }, { rating: 4.5 }, { rating: 5, comment: '    ' }]) {
        await api().post(`/api/requests/${id}/feedback`).set(bearer(env.t.alice)).send(body).expect(400);
      }
    });
  });

  // ---------------------------------------------------------------------------------------------
  describe('5. Reject a sixth active request and a fourth concurrent active job for one technician; reject an unsupported category assignment', () => {
    it('enforces the requester limit of five active requests (409)', async () => {
      const env = await freshEnv();
      for (let i = 0; i < 5; i++) await createRequest(env.t.alice, env.cat.elec.id, { room: `R-${i}` });
      await api().post('/api/requests').set(bearer(env.t.alice)).send(validRequest(env.cat.elec.id)).expect(409);
      expect(await storage.countActiveRequestsForRequester(env.alice.id)).toBe(5);
    });

    it('enforces the technician limit of three ASSIGNED/IN_PROGRESS jobs (409)', async () => {
      const env = await freshEnv();
      const ids: number[] = [];
      for (let i = 0; i < 4; i++) ids.push(await createRequest(env.t.bob, env.cat.it.id, { room: `R-${i}` }));
      await assign(env, ids[0], env.ali.id);
      await assign(env, ids[1], env.ali.id);
      await assign(env, ids[2], env.ali.id);
      await api().post(`/api/requests/${ids[0]}/start`).set(bearer(env.t.ali)).expect(200); // IN_PROGRESS still counts
      await assign(env, ids[3], env.ali.id, 409);
      expect((await storage.findRequestById(ids[3]))!.status).toBe('OPEN');
    });

    it('rejects an unsupported category, a non-technician and an unknown technician (400)', async () => {
      const env = await freshEnv();
      const plumbing = await createRequest(env.t.bob, env.cat.plumb.id);
      await assign(env, plumbing, env.ali.id, 400); // Ali: Electrical + IT only
      await assign(env, plumbing, env.alice.id, 400); // wrong role
      await assign(env, plumbing, 999, 400); // does not exist
      await assign(env, plumbing, env.hamza.id, 200);
    });
  });

  // ---------------------------------------------------------------------------------------------
  describe('6. Reject completion before starting, actions by an unassigned technician, and edits/cancellation after assignment', () => {
    it('rejects out-of-order and unauthorized actions and leaves the request unchanged', async () => {
      const env = await freshEnv();
      const id = await createRequest(env.t.alice, env.cat.elec.id);
      await assign(env, id, env.ali.id);
      const before = await history(id);

      await api().post(`/api/requests/${id}/resolve`).set(bearer(env.t.ali)).send({ resolutionNote: RESOLUTION }).expect(409);
      await api().post(`/api/requests/${id}/start`).set(bearer(env.t.usman)).expect(403);
      await api().post(`/api/requests/${id}/resolve`).set(bearer(env.t.usman)).send({ resolutionNote: RESOLUTION }).expect(403);
      await api().patch(`/api/requests/${id}`).set(bearer(env.t.alice)).send({ title: 'Changed after assignment' }).expect(409);
      await api().post(`/api/requests/${id}/cancel`).set(bearer(env.t.alice)).expect(409);
      await api().post(`/api/requests/${id}/close`).set(bearer(env.t.alice)).expect(409);
      await api().post(`/api/requests/${id}/start`).set(bearer(env.t.ali)).expect(200);
      await api().post(`/api/requests/${id}/resolve`).set(bearer(env.t.ali)).send({ resolutionNote: 'too short' }).expect(400);

      const req = await storage.findRequestById(id);
      expect(req).toMatchObject({ status: 'IN_PROGRESS', assignedTechnicianId: env.ali.id, title: 'Projector not turning on' });
      expect((await history(id)).length).toBe(before.length + 1); // only the successful start was recorded
    });

    it('allows the owner to edit and cancel while OPEN; CANCELLED is terminal', async () => {
      const env = await freshEnv();
      const id = await createRequest(env.t.alice, env.cat.elec.id);
      const edited = await api().patch(`/api/requests/${id}`).set(bearer(env.t.alice)).send({ room: 'Room-202', priority: 'HIGH' }).expect(200);
      expect(edited.body.data).toMatchObject({ room: 'Room-202', priority: 'HIGH', status: 'OPEN', requesterId: env.alice.id });
      expect((await history(id)).length).toBe(1); // editing does not touch history
      await api().post(`/api/requests/${id}/cancel`).set(bearer(env.t.alice)).expect(200);
      await api().post(`/api/requests/${id}/cancel`).set(bearer(env.t.alice)).expect(409);
      await assign(env, id, env.ali.id, 409);
    });
  });

  // ---------------------------------------------------------------------------------------------
  describe("7. Reopen RESOLVED work with a reason; verify assignment clearing and retained history; reject a reopen that exceeds the owner's limit", () => {
    it('reopens with a reason, clears the assignment and keeps the full history', async () => {
      const env = await freshEnv();
      const id = await createRequest(env.t.bob, env.cat.elec.id);
      await resolveWith(env, id, env.ali, env.t.ali);

      await api().post(`/api/requests/${id}/reopen`).set(bearer(env.t.bob)).send({ reason: 'short' }).expect(400);
      await api().post(`/api/requests/${id}/reopen`).set(bearer(env.t.alice)).send({ reason: 'The projector failed again.' }).expect(403);
      const res = await api().post(`/api/requests/${id}/reopen`).set(bearer(env.t.bob)).send({ reason: 'The projector failed again.' }).expect(200);
      expect(res.body.data).toMatchObject({ status: 'OPEN', assignedTechnicianId: null });

      const h = await history(id);
      expect(h.map((e) => e.newStatus)).toEqual(['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'OPEN']);
      expect(h[4]).toMatchObject({ oldStatus: 'RESOLVED', actorId: env.bob.id });
      expect(h[4].note).toContain('The projector failed again.');

      const dash = await api().get('/api/dashboard').set(bearer(env.t.disp)).expect(200);
      expect(dash.body.data.technicians.find((t: any) => t.id === env.ali.id).activeWorkload).toBe(0);
    });

    it('rejects a reopen when the owner already has five active requests (409) and changes nothing', async () => {
      const env = await freshEnv();
      const resolved = await createRequest(env.t.bob, env.cat.elec.id);
      await resolveWith(env, resolved, env.ali, env.t.ali);
      for (let i = 0; i < 4; i++) await createRequest(env.t.bob, env.cat.it.id, { room: `R-${i}` });
      expect(await storage.countActiveRequestsForRequester(env.bob.id)).toBe(5);
      const before = await history(resolved);

      await api().post(`/api/requests/${resolved}/reopen`).set(bearer(env.t.bob)).send({ reason: 'The projector failed again.' }).expect(409);
      expect(await storage.findRequestById(resolved)).toMatchObject({ status: 'RESOLVED', assignedTechnicianId: env.ali.id });
      expect(await history(resolved)).toEqual(before);
    });
  });

  // ---------------------------------------------------------------------------------------------
  describe('8. Reject early or duplicate feedback; verify average rating and correct attribution after a reopened request is reassigned', () => {
    it('rejects early, foreign and duplicate feedback', async () => {
      const env = await freshEnv();
      const id = await createRequest(env.t.alice, env.cat.elec.id);
      await api().post(`/api/requests/${id}/feedback`).set(bearer(env.t.alice)).send({ rating: 5 }).expect(409); // OPEN
      await resolveWith(env, id, env.ali, env.t.ali);
      await api().post(`/api/requests/${id}/feedback`).set(bearer(env.t.alice)).send({ rating: 5 }).expect(409); // RESOLVED
      await api().post(`/api/requests/${id}/close`).set(bearer(env.t.alice)).expect(200);
      await api().post(`/api/requests/${id}/feedback`).set(bearer(env.t.bob)).send({ rating: 1 }).expect(403);
      await api().post(`/api/requests/${id}/feedback`).set(bearer(env.t.alice)).send({ rating: 5 }).expect(201);
      await api().post(`/api/requests/${id}/feedback`).set(bearer(env.t.alice)).send({ rating: 3 }).expect(409);
      expect((await storage.getAllFeedbacks()).length).toBe(1);
    });

    it('attributes feedback to the technician who completed the final repair after a reopen and reassignment', async () => {
      const env = await freshEnv();
      const id = await createRequest(env.t.alice, env.cat.elec.id);
      await resolveWith(env, id, env.ali, env.t.ali);
      await api().post(`/api/requests/${id}/reopen`).set(bearer(env.t.alice)).send({ reason: 'Still flickering after the repair.' }).expect(200);
      await resolveWith(env, id, env.usman, env.t.usman);
      await api().post(`/api/requests/${id}/close`).set(bearer(env.t.alice)).expect(200);
      const fb = await api().post(`/api/requests/${id}/feedback`).set(bearer(env.t.alice)).send({ rating: 4 }).expect(201);
      expect(fb.body.data.technicianId).toBe(env.usman.id);

      const dash = await api().get('/api/dashboard').set(bearer(env.t.disp)).expect(200);
      const tech = (u: User) => dash.body.data.technicians.find((t: any) => t.id === u.id);
      expect(tech(env.usman)).toMatchObject({ feedbackCount: 1, averageRating: 4 });
      expect(tech(env.ali)).toMatchObject({ feedbackCount: 0, averageRating: null });
    });

    it('rounds the average rating to two decimal places', async () => {
      const env = await freshEnv();
      for (const rating of [5, 4, 4]) {
        const id = await createRequest(env.t.bob, env.cat.plumb.id);
        await resolveWith(env, id, env.hamza, env.t.hamza);
        await api().post(`/api/requests/${id}/close`).set(bearer(env.t.bob)).expect(200);
        await api().post(`/api/requests/${id}/feedback`).set(bearer(env.t.bob)).send({ rating }).expect(201);
      }
      const dash = await api().get('/api/dashboard').set(bearer(env.t.disp)).expect(200);
      expect(dash.body.data.technicians.find((t: any) => t.id === env.hamza.id)).toMatchObject({ feedbackCount: 3, averageRating: 4.33 });
    });
  });

  // ---------------------------------------------------------------------------------------------
  describe('9. Combine search, filters, and pagination; verify user scoping, totals, category deactivation, and seeded data reset', () => {
    let env: Env;
    let ids: Record<string, number>;

    beforeAll(async () => {
      env = await freshEnv();
      ids = {
        aliceHall: await createRequest(env.t.alice, env.cat.it.id, { title: 'Projector broken in Hall A', priority: 'HIGH' }),
        aliceCable: await createRequest(env.t.alice, env.cat.it.id, { title: 'projector cable missing', priority: 'LOW' }),
        alicePipe: await createRequest(env.t.alice, env.cat.plumb.id, { title: 'Leaking pipe in washroom', priority: 'HIGH' }),
        bobRemote: await createRequest(env.t.bob, env.cat.it.id, { title: 'PROJECTOR remote lost', priority: 'HIGH' }),
        bobChair: await createRequest(env.t.bob, env.cat.furn.id, { title: 'Broken chair in Room 5', priority: 'LOW' }),
      };
      await assign(env, ids.bobRemote, env.ali.id);
    });

    const list = async (token: string, query: string) =>
      (await api().get(`/api/requests?${query}`).set(bearer(token)).expect(200)).body.data;

    it('searches titles case-insensitively and applies filters together', async () => {
      expect((await list(env.t.disp, 'search=projector')).total).toBe(3);
      const combined = await list(env.t.disp, `search=PROJECTOR&priority=HIGH&categoryId=${env.cat.it.id}`);
      expect(combined.items.map((r: any) => r.id).sort()).toEqual([ids.aliceHall, ids.bobRemote].sort());
      expect((await list(env.t.disp, 'search=projector&status=ASSIGNED')).items.map((r: any) => r.id)).toEqual([ids.bobRemote]);
    });

    it('scopes requesters to their own records and technicians to assigned records before counting', async () => {
      const alice = await list(env.t.alice, 'search=projector');
      expect(alice.total).toBe(2);
      expect(alice.items.every((r: any) => r.requesterId === env.alice.id)).toBe(true);
      expect((await list(env.t.alice, 'search=projector&priority=HIGH')).items.map((r: any) => r.id)).toEqual([ids.aliceHall]);
      const ali = await list(env.t.ali, '');
      expect(ali.total).toBe(1);
      expect(ali.items[0].id).toBe(ids.bobRemote);
      expect((await list(env.t.usman, '')).total).toBe(0);
    });

    it('paginates newest first with defaults 1 and 10 and correct totals', async () => {
      const all = await list(env.t.disp, '');
      expect(all).toMatchObject({ page: 1, limit: 10, total: 5, totalPages: 1 });
      expect(all.items.map((r: any) => r.id)).toEqual(Object.values(ids).sort((a, b) => b - a));
      const p1 = await list(env.t.disp, 'page=1&limit=2');
      const p3 = await list(env.t.disp, 'page=3&limit=2');
      expect(p1).toMatchObject({ total: 5, totalPages: 3 });
      expect(p1.items.map((r: any) => r.id)).toEqual([ids.bobChair, ids.bobRemote]);
      expect(p3.items.map((r: any) => r.id)).toEqual([ids.aliceHall]);
    });

    it('deactivating a category blocks new requests but keeps historical ones', async () => {
      await api().patch(`/api/categories/${env.cat.furn.id}`).set(bearer(env.t.disp)).send({ active: false }).expect(200);
      const cats = (await api().get('/api/categories').set(bearer(env.t.bob)).expect(200)).body.data;
      expect(cats.map((c: any) => c.id)).not.toContain(env.cat.furn.id);
      await api().post('/api/requests').set(bearer(env.t.bob)).send(validRequest(env.cat.furn.id)).expect(400);
      expect((await list(env.t.disp, `categoryId=${env.cat.furn.id}`)).items.map((r: any) => r.id)).toEqual([ids.bobChair]);
    });

    it('category rules: unique names (409), real boolean active flag (400), dispatcher only (403)', async () => {
      await api().post('/api/categories').set(bearer(env.t.disp)).send({ name: 'electrical', description: 'Duplicate name test', active: true }).expect(409);
      await api().post('/api/categories').set(bearer(env.t.disp)).send({ name: 'HVAC', description: 'Air conditioning units', active: 'yes' }).expect(400);
      await api().patch(`/api/categories/${env.cat.it.id}`).set(bearer(env.t.disp)).send({}).expect(400);
      await api().patch(`/api/categories/${env.cat.it.id}`).set(bearer(env.t.ali)).send({ active: false }).expect(403);
      await api().patch('/api/categories/999').set(bearer(env.t.disp)).send({ active: false }).expect(404);
      const created = await api().post('/api/categories').set(bearer(env.t.disp)).send({ name: 'HVAC', description: 'Air conditioning units', active: true }).expect(201);
      expect(created.body.data).toMatchObject({ id: 5, name: 'HVAC', active: true });
    });

    it('resets to the same reproducible seed data (same IDs and states)', async () => {
      const snapshot = async () => {
        await storage.clear();
        await seedDemoData(storage);
        const requests = await storage.getAllRequests();
        return {
          users: (await storage.getAllUsers()).map((u) => [u.id, u.email, u.role]),
          categories: (await storage.listCategories()).map((c) => [c.id, c.name]),
          requests: requests.map((r) => [r.id, r.status, r.requesterId, r.assignedTechnicianId]),
        };
      };
      const first = await snapshot();
      const second = await snapshot();
      expect(second).toEqual(first);
      expect(first.categories.map((c) => c[1])).toEqual(['Electrical', 'Plumbing', 'IT Support', 'Furniture']);
      expect(first.users.filter((u) => u[2] === 'TECHNICIAN').length).toBe(3);
      expect(first.users.filter((u) => u[2] === 'REQUESTER').length).toBe(2);
      expect(first.users.filter((u) => u[2] === 'DISPATCHER').length).toBe(1);
      expect(first.requests.map((r) => r[1])).toEqual(['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'RESOLVED', 'CLOSED']);
    });
  });

  // ---------------------------------------------------------------------------------------------
  describe('10. Show request IDs, success wrapping, lifecycle logs for success/401/400 (storage-provider replacement: see storage-replacement.spec.ts)', () => {
    let env: Env;

    beforeAll(async () => {
      env = await freshEnv();
    });

    it('returns a generated X-Request-Id on success and error responses, and wraps successes once', async () => {
      const uuid = /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
      const ok = await api().get('/api/categories').set(bearer(env.t.alice)).expect(200);
      expect(ok.headers['x-request-id']).toMatch(uuid);
      expect(ok.body).toEqual({ success: true, data: expect.any(Array), requestId: ok.headers['x-request-id'] });

      const created = await api().post('/api/requests').set(bearer(env.t.alice)).send(validRequest(env.cat.elec.id)).expect(201);
      expect(created.body.success).toBe(true);
      expect(created.body.data.success).toBeUndefined(); // not wrapped twice

      const denied = await api().get('/api/categories').set('X-Request-Id', 'client-chosen-id').expect(401);
      expect(denied.headers['x-request-id']).toMatch(uuid); // always generated by the server
      expect(denied.body.success).toBeUndefined(); // errors are never converted into successes
      expect(denied.body).toMatchObject({ statusCode: 401, requestId: denied.headers['x-request-id'] });
      expect(JSON.stringify(denied.body)).not.toMatch(/stack|passwordHash/);
    });

    describe('lifecycle logs on the instrumented route PATCH /api/requests/:id', () => {
      let id: number;
      let logSpy: jest.SpyInstance;

      beforeAll(async () => {
        id = await createRequest(env.t.alice, env.cat.elec.id);
      });

      beforeEach(() => {
        logSpy = jest.spyOn(lifecycleLogger, 'log').mockImplementation(() => undefined);
      });

      afterEach(() => logSpy.mockRestore());

      /** Stage numbers logged for one request, e.g. ['1', '2', '3', ...]. */
      const stages = async (requestId: string) => {
        await new Promise((resolve) => setImmediate(resolve)); // let the 'finish' log run
        return logSpy.mock.calls
          .map((c) => String(c[0]))
          .filter((line) => line.startsWith(`[${requestId}]`))
          .map((line) => line.slice(requestId.length + 3).split('.')[0]);
      };

      it('success (200): middleware, guards, interceptor, pipes, controller, service, interceptor return, finish', async () => {
        const res = await api().patch(`/api/requests/${id}`).set(bearer(env.t.alice)).send({ room: 'Room-303' }).expect(200);
        expect(await stages(res.headers['x-request-id'])).toEqual(['1', '2', '3', '4', '5', '5', '6a', '6b', '7', '9']);
      });

      it('authentication failure (401): stops at JwtAuthGuard; interceptors, pipes and controller are skipped', async () => {
        const res = await api().patch(`/api/requests/${id}`).send({ room: 'Room-303' }).expect(401);
        expect(await stages(res.headers['x-request-id'])).toEqual(['1', '2', '8', '9']);
      });

      it('validation failure (400): passes guards and interceptor entry, fails in ValidationPipe; controller is skipped', async () => {
        const res = await api().patch(`/api/requests/${id}`).set(bearer(env.t.alice)).send({ title: 'abc' }).expect(400);
        expect(await stages(res.headers['x-request-id'])).toEqual(['1', '2', '3', '4', '5', '7', '8', '9']);
      });

      it('other routes are not instrumented', async () => {
        const res = await api().get(`/api/requests/${id}`).set(bearer(env.t.alice)).expect(200);
        expect(await stages(res.headers['x-request-id'])).toEqual([]);
      });
    });

  });

  // ---------------------------------------------------------------------------------------------
  describe('11. Send competing assignment or creation requests near a capacity limit; verify the limit holds and failed operations add no history', () => {
    it('competing creations: only one of three succeeds when the requester has four active requests', async () => {
      const env = await freshEnv();
      for (let i = 0; i < 4; i++) await createRequest(env.t.alice, env.cat.elec.id, { room: `R-${i}` });
      const historyBefore = (await storage.getAllRequests()).length;

      const results = await Promise.all(
        [1, 2, 3].map((n) => api().post('/api/requests').set(bearer(env.t.alice)).send(validRequest(env.cat.elec.id, { room: `Race-${n}` }))),
      );
      expect(results.map((r) => r.status).sort()).toEqual([201, 409, 409]);
      expect(await storage.countActiveRequestsForRequester(env.alice.id)).toBe(5);
      const all = await storage.getAllRequests();
      expect(all.length).toBe(historyBefore + 1);
      for (const r of all) expect((await history(r.id)).length).toBe(1); // one creation event each, nothing from failures
    });

    it('competing assignments: a technician with two active jobs receives only one of three', async () => {
      const env = await freshEnv();
      const busy = [await createRequest(env.t.bob, env.cat.it.id), await createRequest(env.t.bob, env.cat.it.id)];
      for (const id of busy) await assign(env, id, env.ali.id);
      const open = [
        await createRequest(env.t.alice, env.cat.it.id, { room: 'A' }),
        await createRequest(env.t.alice, env.cat.it.id, { room: 'B' }),
        await createRequest(env.t.alice, env.cat.it.id, { room: 'C' }),
      ];

      const results = await Promise.all(
        open.map((id) => api().post(`/api/requests/${id}/assign`).set(bearer(env.t.disp)).send({ technicianId: env.ali.id })),
      );
      expect(results.map((r) => r.status).sort()).toEqual([200, 409, 409]);
      expect(await storage.countActiveWorkloadForTechnician(env.ali.id)).toBe(3);

      for (const [i, id] of open.entries()) {
        const req = await storage.findRequestById(id);
        if (results[i].status === 200) {
          expect(req).toMatchObject({ status: 'ASSIGNED', assignedTechnicianId: env.ali.id });
          expect((await history(id)).length).toBe(2);
        } else {
          expect(req).toMatchObject({ status: 'OPEN', assignedTechnicianId: null });
          expect((await history(id)).length).toBe(1);
        }
      }
    });

    it('competing status changes: the same request cannot be started twice', async () => {
      const env = await freshEnv();
      const id = await createRequest(env.t.alice, env.cat.elec.id);
      await assign(env, id, env.ali.id);
      const results = await Promise.all([1, 2].map(() => api().post(`/api/requests/${id}/start`).set(bearer(env.t.ali))));
      expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
      expect((await history(id)).map((e) => e.newStatus)).toEqual(['OPEN', 'ASSIGNED', 'IN_PROGRESS']);
    });
  });
});
