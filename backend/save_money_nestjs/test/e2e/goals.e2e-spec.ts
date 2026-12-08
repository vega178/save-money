import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { beforeAll, afterAll, describe, expect, it } from '@jest/globals';

/**
 * Goals happy path: create a goal, add moves until it is promoted, read progress,
 * remove a move (demotes back to active), and reject invalid input.
 *
 * Runs against the real database configured in .env (use a test DB).
 */
describe('Goals (e2e)', () => {
  let app: INestApplication;
  let token: string;
  let userId: number;
  let goalId: number;
  let lastMoveId: number;

  const password = 'Str0ng!Passw0rd';
  const username = `goals_${Date.now()}`;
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
    if (goalId) await http().delete(`/api/goals/${goalId}`).set(auth());
    await app.close();
  });

  it('creates a goal with defaults', async () => {
    const res = await http()
      .post(`/api/users/${userId}/goals`)
      .set(auth())
      .send({ name: 'New laptop', targetAmount: 800 })
      .expect(201);

    goalId = res.body.id;
    expect(res.body).toMatchObject({ name: 'New laptop', currency: 'COP', status: 'active', targetDate: null });
    expect(res.body.progress).toMatchObject({ saved: 0, rank: 0, weeksToTarget: null });
  });

  it('rejects invalid goals and moves', async () => {
    await http().post(`/api/users/${userId}/goals`).set(auth()).send({ name: 'x', targetAmount: -5 }).expect(400);
    await http().post(`/api/users/${userId}/goals`).set(auth()).send({ name: 'x', targetAmount: 5, currency: 'PESOS' }).expect(400);
    await http().post(`/api/goals/${goalId}/moves`).set(auth()).send({ amount: 0 }).expect(400);
    await http().post(`/api/goals/${goalId}/moves`).set(auth()).send({ amount: 10, source: 'lottery' }).expect(400);
    await http().put(`/api/goals/${goalId}`).set(auth()).send({ status: 'won' }).expect(400);
  });

  it('advances rank with each move and promotes at the target', async () => {
    const first = await http().post(`/api/goals/${goalId}/moves`).set(auth()).send({ amount: 300 }).expect(201);
    expect(first.body.goal.progress.rank).toBe(3);
    expect(first.body.goal.status).toBe('active');

    const second = await http()
      .post(`/api/goals/${goalId}/moves`)
      .set(auth())
      .send({ amount: 500, source: 'auto', date: '2026-12-01' })
      .expect(201);
    lastMoveId = second.body.move.id;
    expect(second.body.move).toMatchObject({ amount: 500, source: 'auto', date: '2026-12-01' });
    expect(second.body.goal.status).toBe('promoted');
    expect(second.body.goal.progress).toMatchObject({ saved: 800, rank: 8, percent: 100, weeksToTarget: 0 });
  });

  it('lists moves and goals', async () => {
    const moves = await http().get(`/api/goals/${goalId}/moves`).set(auth()).expect(200);
    expect(moves.body).toHaveLength(2);

    const goals = await http().get(`/api/users/${userId}/goals`).set(auth()).expect(200);
    expect(goals.body).toHaveLength(1);
    expect(goals.body[0].progress.saved).toBe(800);
    expect(goals.body[0]).not.toHaveProperty('moves');
  });

  it('summarises goals for the dashboard', async () => {
    const res = await http().get(`/api/users/${userId}/goals/summary`).set(auth()).expect(200);
    expect(res.body).toMatchObject({ currency: 'COP', activeCount: 0, promotedCount: 1 });
    expect(res.body.totals[0]).toMatchObject({ currency: 'COP', saved: 800, target: 800 });
    expect(res.body.monthlyMoves).toHaveLength(6);
    expect(res.body.recentMoves).toHaveLength(2);
  });

  it('demotes back to active when a move is removed', async () => {
    await http().delete(`/api/goals/${goalId}/moves/${lastMoveId}`).set(auth()).expect(204);
    const goal = await http().get(`/api/goals/${goalId}`).set(auth()).expect(200);
    expect(goal.body.status).toBe('active');

    const progress = await http().get(`/api/goals/${goalId}/progress`).set(auth()).expect(200);
    expect(progress.body).toMatchObject({ saved: 300, remaining: 500, rank: 3 });
  });

  it('returns 404 for a move on another goal id', async () => {
    await http().delete(`/api/goals/${goalId}/moves/999999999`).set(auth()).expect(404);
  });

  it('updates and deletes the goal', async () => {
    const updated = await http().put(`/api/goals/${goalId}`).set(auth()).send({ status: 'archived' }).expect(200);
    expect(updated.body.status).toBe('archived');

    await http().delete(`/api/goals/${goalId}`).set(auth()).expect(204);
    await http().get(`/api/goals/${goalId}`).set(auth()).expect(404);
    goalId = 0;
  });
});
