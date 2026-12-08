import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { addDays, localToday } from '../../src/goals/utils/schedule';
import { beforeAll, afterAll, describe, expect, it } from '@jest/globals';

/**
 * The Castle (protected emergency fund), withdrawals, and insights.
 * Runs against the real database configured in .env (use a test DB).
 */
describe('Castle and insights (e2e)', () => {
  let app: INestApplication;
  let token: string;
  let userId: number;
  let castleId: number;
  let tripId: number;

  const password = 'Str0ng!Passw0rd';
  const username = `castle_${Date.now()}`;
  const http = () => request(app.getHttpServer());
  const auth = () => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({ imports: [AppModule] }).compile();
    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true, transform: true }));
    app.setGlobalPrefix('api');
    await app.init();

    await http().post('/api/users').send({ username, email: `${username}@example.test`, password }).expect(201);
    const res = await http().post('/api/auth/login').send({ username, password }).expect(200);
    token = res.body.token;
    userId = res.body.id;
  });

  afterAll(async () => {
    await app.close();
  });

  it('builds one Castle per user', async () => {
    const res = await http()
      .post(`/api/users/${userId}/goals`)
      .set(auth())
      .send({ name: 'Emergency fund', targetAmount: 1000, kind: 'castle' })
      .expect(201);
    castleId = res.body.id;
    expect(res.body.kind).toBe('castle');

    await http().post(`/api/users/${userId}/goals`).set(auth()).send({ name: 'Second', targetAmount: 1, kind: 'castle' }).expect(409);
    await http().post(`/api/users/${userId}/goals`).set(auth()).send({ name: 'Bad', targetAmount: 1, kind: 'fortress' }).expect(400);
    // The kind is fixed after creation.
    await http().put(`/api/goals/${castleId}`).set(auth()).send({ kind: 'standard' }).expect(400);

    const trip = await http().post(`/api/users/${userId}/goals`).set(auth()).send({ name: 'Trip', targetAmount: 500 }).expect(201);
    tripId = trip.body.id;
    expect(trip.body.kind).toBe('standard');
  });

  it('does not let clients post a withdrawal as a normal move', async () => {
    await http().post(`/api/goals/${castleId}/moves`).set(auth()).send({ amount: 10, source: 'withdrawal' }).expect(400);
  });

  it('needs a reason and the typed name before money leaves the Castle', async () => {
    await http().post(`/api/goals/${castleId}/moves`).set(auth()).send({ amount: 1000 }).expect(201);
    const url = `/api/goals/${castleId}/withdrawals`;

    await http().post(url).set(auth()).send({ amount: 100, confirmName: 'Emergency fund' }).expect(400);
    await http().post(url).set(auth()).send({ amount: 100, reason: 'Dentist', confirmName: 'Emergency' }).expect(400);
    await http().post(url).set(auth()).send({ amount: 1001, reason: 'Dentist', confirmName: 'Emergency fund' }).expect(400);

    const res = await http()
      .post(url)
      .set(auth())
      .send({ amount: 300, reason: 'Dentist', confirmName: 'emergency fund' })
      .expect(201);
    expect(res.body.move).toMatchObject({ amount: -300, source: 'withdrawal', note: 'Dentist' });
    expect(res.body.goal).toMatchObject({ status: 'active' });
    expect(res.body.goal.progress).toMatchObject({ saved: 700, rank: 5 });
  });

  it('refuses to delete a Castle that holds money, or a deposit already spent', async () => {
    await http().delete(`/api/goals/${castleId}`).set(auth()).expect(400);
    const moves = await http().get(`/api/goals/${castleId}/moves`).set(auth()).expect(200);
    const deposit = moves.body.find((m: { amount: number }) => m.amount > 0);
    await http().delete(`/api/goals/${castleId}/moves/${deposit.id}`).set(auth()).expect(400);
  });

  it('lets a standard goal withdraw without confirmation', async () => {
    await http().post(`/api/goals/${tripId}/moves`).set(auth()).send({ amount: 200 }).expect(201);
    const res = await http().post(`/api/goals/${tripId}/withdrawals`).set(auth()).send({ amount: 50 }).expect(201);
    expect(res.body.goal.progress.saved).toBe(150);
  });

  it('builds insights from bills and the Castle', async () => {
    // A bill dated last month and an overdue unpaid one.
    const today = localToday();
    const [y, m] = today.split('-').map(Number);
    const lastMonth = new Date(Date.UTC(y, m - 2, 10)).toISOString().slice(0, 10);
    await http().post(`/api/users/${userId}/bills`).set(auth()).send({ name: 'Rent', amount: 350, billDate: lastMonth, isChecked: true }).expect(201);
    await http().post(`/api/users/${userId}/bills`).set(auth()).send({ name: 'Water', amount: 40, billDate: addDays(today, -3) }).expect(201);

    const res = await http().get(`/api/users/${userId}/insights`).set(auth()).expect(200);
    const ids = res.body.map((i: { id: string }) => i.id);
    expect(ids[0]).toBe('overdue-bills');
    // 700 saved against 350 a month = 2 months.
    expect(res.body.find((i: { id: string }) => i.id === 'castle-coverage')).toMatchObject({
      title: 'Your Castle covers 2 months of bills',
    });
  });

  it('deletes the Castle once it is empty', async () => {
    await http()
      .post(`/api/goals/${castleId}/withdrawals`)
      .set(auth())
      .send({ amount: 700, reason: 'Closing', confirmName: 'Emergency fund' })
      .expect(201);
    await http().delete(`/api/goals/${castleId}`).set(auth()).expect(204);
    await http().delete(`/api/goals/${tripId}`).set(auth()).expect(204);
  });
});
