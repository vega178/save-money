import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { beforeAll, afterAll, describe, expect, it } from '@jest/globals';

/**
 * Regression test for Broken Object-Level Authorization (IDOR).
 *
 * Seeds two regular users (A and B), gives B a bill and a birthday, then
 * asserts that A's token is rejected on every route that targets B's data.
 *
 * Runs against the real database configured in .env (use a test DB).
 */
describe('Ownership / IDOR (e2e)', () => {
  let app: INestApplication;

  const suffix = Date.now();
  const password = 'Str0ng!Passw0rd';

  type Session = { id: number; token: string };
  let userA: Session;
  let userB: Session;
  let billB: number;
  let birthdayB: number;
  let goalB: number;
  let moveB: number;

  const http = () => request(app.getHttpServer());
  const auth = (s: Session) => ({ Authorization: `Bearer ${s.token}` });

  async function signUpAndLogin(name: string): Promise<Session> {
    const username = `${name}_${suffix}`;
    await http()
      .post('/api/users')
      .send({ username, email: `${username}@example.test`, password })
      .expect(201);

    const res = await http().post('/api/auth/login').send({ username, password }).expect(200);
    expect(res.body.id).toEqual(expect.any(Number));
    return { id: res.body.id, token: res.body.token };
  }

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    app.setGlobalPrefix('api');
    await app.init();

    userA = await signUpAndLogin('idor_a');
    userB = await signUpAndLogin('idor_b');

    const bill = await http()
      .post(`/api/users/${userB.id}/bills`)
      .set(auth(userB))
      .send({ name: 'B private bill', amount: 1000, billDate: '2026-01-15' })
      .expect(201);
    billB = bill.body.id;

    const bday = await http()
      .post(`/api/users/${userB.id}/birthdays`)
      .set(auth(userB))
      .send({ fullName: 'B private friend', birthDate: '1990-05-13' })
      .expect(201);
    birthdayB = bday.body.id;

    const goal = await http()
      .post(`/api/users/${userB.id}/goals`)
      .set(auth(userB))
      .send({ name: 'B private goal', targetAmount: 1000 })
      .expect(201);
    goalB = goal.body.id;

    const move = await http()
      .post(`/api/goals/${goalB}/moves`)
      .set(auth(userB))
      .send({ amount: 100 })
      .expect(201);
    moveB = move.body.move.id;
  });

  afterAll(async () => {
    if (billB) await http().delete(`/api/bills/${billB}`).set(auth(userB));
    if (birthdayB) await http().delete(`/api/birthdays/${birthdayB}`).set(auth(userB));
    if (goalB) await http().delete(`/api/goals/${goalB}`).set(auth(userB));
    await app.close();
  });

  // ── Sanity: the owner can reach their own data ────────────────────────────

  it('owner can read their own bill, birthday and profile', async () => {
    await http().get(`/api/bills/${billB}`).set(auth(userB)).expect(200);
    await http().get(`/api/birthdays/${birthdayB}`).set(auth(userB)).expect(200);
    await http().get(`/api/users/${userB.id}`).set(auth(userB)).expect(200);
    await http().get(`/api/users/${userB.id}/bills`).set(auth(userB)).expect(200);
    await http().get(`/api/goals/${goalB}`).set(auth(userB)).expect(200);
    await http().get(`/api/users/${userB.id}/goals`).set(auth(userB)).expect(200);
    // PUT /bills/reorder must not be swallowed by PUT /bills/:id
    await http().put('/api/bills/reorder').set(auth(userB)).send([billB]).expect(200);
  });

  // ── Cross-user access must be rejected ────────────────────────────────────

  const crossUserCases: Array<[string, () => request.Test]> = [
    // users
    ['GET    /users',                     () => http().get('/api/users').set(auth(userA))],
    ['GET    /users/:id',                 () => http().get(`/api/users/${userB.id}`).set(auth(userA))],
    // bills
    ['GET    /bills',                     () => http().get('/api/bills').set(auth(userA))],
    ['POST   /bills',                     () => http().post('/api/bills').set(auth(userA)).send({ name: 'x', amount: 1 })],
    ['GET    /bills/:id',                 () => http().get(`/api/bills/${billB}`).set(auth(userA))],
    ['PUT    /bills/:id',                 () => http().put(`/api/bills/${billB}`).set(auth(userA)).send({ name: 'pwned' })],
    ['DELETE /bills/:id',                 () => http().delete(`/api/bills/${billB}`).set(auth(userA))],
    ['PUT    /bills/reorder',             () => http().put('/api/bills/reorder').set(auth(userA)).send([billB])],
    ['GET    /users/:id/bills',           () => http().get(`/api/users/${userB.id}/bills`).set(auth(userA))],
    ['POST   /users/:id/bills',           () => http().post(`/api/users/${userB.id}/bills`).set(auth(userA)).send({ name: 'x', amount: 1 })],
    ['GET    /users/:id/analytics',       () => http().get(`/api/users/${userB.id}/analytics`).set(auth(userA))],
    // bill documents (ownership is checked on the parent bill before the doc lookup)
    ['GET    /bills/:id/documents',       () => http().get(`/api/bills/${billB}/documents`).set(auth(userA))],
    ['POST   /bills/:id/documents',       () => http().post(`/api/bills/${billB}/documents`).set(auth(userA))],
    ['PUT    /bills/:id/documents/:doc',  () => http().put(`/api/bills/${billB}/documents/1`).set(auth(userA))],
    ['GET    /bills/:id/documents/:doc',  () => http().get(`/api/bills/${billB}/documents/1/view`).set(auth(userA))],
    ['DELETE /bills/:id/documents/:doc',  () => http().delete(`/api/bills/${billB}/documents/1`).set(auth(userA))],
    // birthdays
    ['GET    /users/:id/birthdays',       () => http().get(`/api/users/${userB.id}/birthdays`).set(auth(userA))],
    ['GET    /users/:id/birthdays/upcoming', () => http().get(`/api/users/${userB.id}/birthdays/upcoming`).set(auth(userA))],
    ['POST   /users/:id/birthdays',       () => http().post(`/api/users/${userB.id}/birthdays`).set(auth(userA)).send({ fullName: 'x', birthDate: '2000-01-01' })],
    ['GET    /birthdays/:id',             () => http().get(`/api/birthdays/${birthdayB}`).set(auth(userA))],
    ['PUT    /birthdays/:id',             () => http().put(`/api/birthdays/${birthdayB}`).set(auth(userA)).send({ fullName: 'pwned' })],
    ['DELETE /birthdays/:id',             () => http().delete(`/api/birthdays/${birthdayB}`).set(auth(userA))],
    ['POST   /birthdays/:id/photo',       () => http().post(`/api/birthdays/${birthdayB}/photo`).set(auth(userA))],
    ['GET    /birthdays/:id/photo',       () => http().get(`/api/birthdays/${birthdayB}/photo`).set(auth(userA))],
    ['DELETE /birthdays/:id/photo',       () => http().delete(`/api/birthdays/${birthdayB}/photo`).set(auth(userA))],
    // goals and moves
    ['GET    /users/:id/goals',           () => http().get(`/api/users/${userB.id}/goals`).set(auth(userA))],
    ['GET    /users/:id/goals/summary',   () => http().get(`/api/users/${userB.id}/goals/summary`).set(auth(userA))],
    ['POST   /users/:id/goals',           () => http().post(`/api/users/${userB.id}/goals`).set(auth(userA)).send({ name: 'x', targetAmount: 1 })],
    ['GET    /goals/:id',                 () => http().get(`/api/goals/${goalB}`).set(auth(userA))],
    ['GET    /goals/:id/progress',        () => http().get(`/api/goals/${goalB}/progress`).set(auth(userA))],
    ['PUT    /goals/:id',                 () => http().put(`/api/goals/${goalB}`).set(auth(userA)).send({ name: 'pwned' })],
    ['DELETE /goals/:id',                 () => http().delete(`/api/goals/${goalB}`).set(auth(userA))],
    ['GET    /goals/:id/moves',           () => http().get(`/api/goals/${goalB}/moves`).set(auth(userA))],
    ['POST   /goals/:id/moves',           () => http().post(`/api/goals/${goalB}/moves`).set(auth(userA)).send({ amount: 1 })],
    ['DELETE /goals/:id/moves/:moveId',   () => http().delete(`/api/goals/${goalB}/moves/${moveB}`).set(auth(userA))],
    ['GET    /goals/:id/auto-move',       () => http().get(`/api/goals/${goalB}/auto-move`).set(auth(userA))],
    ['PUT    /goals/:id/auto-move',       () => http().put(`/api/goals/${goalB}/auto-move`).set(auth(userA)).send({ amount: 1, frequency: 'weekly', weekday: 1 })],
    ['PUT    /goals/:id/auto-move/pause',  () => http().put(`/api/goals/${goalB}/auto-move/pause`).set(auth(userA)).send({ paused: true })],
    ['DELETE /goals/:id/auto-move',       () => http().delete(`/api/goals/${goalB}/auto-move`).set(auth(userA))],
    ['POST   /goals/:id/withdrawals',     () => http().post(`/api/goals/${goalB}/withdrawals`).set(auth(userA)).send({ amount: 1 })],
    ['GET    /users/:id/insights',        () => http().get(`/api/users/${userB.id}/insights`).set(auth(userA))],
  ];

  it.each(crossUserCases)('user A is forbidden from %s on user B data', async (_label, makeRequest) => {
    const res = await makeRequest();
    expect(res.status).toBe(403);
  });

  it("user B's data is unchanged after A's attempts", async () => {
    const bill = await http().get(`/api/bills/${billB}`).set(auth(userB)).expect(200);
    expect(bill.body.name).toBe('B private bill');

    const bday = await http().get(`/api/birthdays/${birthdayB}`).set(auth(userB)).expect(200);
    expect(bday.body.fullName).toBe('B private friend');

    const goal = await http().get(`/api/goals/${goalB}`).set(auth(userB)).expect(200);
    expect(goal.body.name).toBe('B private goal');
    expect(goal.body.progress.saved).toBe(100);
  });
});
