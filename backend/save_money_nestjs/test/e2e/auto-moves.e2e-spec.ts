import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import { getRepositoryToken } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import request from 'supertest';
import { AppModule } from '../../src/app.module';
import { AutoMovesService } from '../../src/goals/auto-moves.service';
import { AutoMoveRule } from '../../src/goals/entities/auto-move-rule.entity';
import { addDays, localToday } from '../../src/goals/utils/schedule';
import { beforeAll, afterAll, describe, expect, it } from '@jest/globals';

/**
 * Auto-moves end to end: rule CRUD over HTTP, then the scheduler pass run directly,
 * including a re-run that must not duplicate moves (unique ruleId + date index).
 *
 * Runs against the real database configured in .env (use a test DB).
 */
describe('Auto-moves (e2e)', () => {
  let app: INestApplication;
  let token: string;
  let userId: number;
  let goalId: number;

  const password = 'Str0ng!Passw0rd';
  const username = `auto_${Date.now()}`;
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

    const goal = await http().post(`/api/users/${userId}/goals`).set(auth()).send({ name: 'Bike', targetAmount: 250 }).expect(201);
    goalId = goal.body.id;
  });

  afterAll(async () => {
    if (goalId) await http().delete(`/api/goals/${goalId}`).set(auth());
    await app.close();
  });

  it('has no rule at first', async () => {
    const res = await http().get(`/api/goals/${goalId}/auto-move`).set(auth()).expect(200);
    expect(res.body).toEqual({});
  });

  it('validates the schedule', async () => {
    const url = `/api/goals/${goalId}/auto-move`;
    await http().put(url).set(auth()).send({ amount: 100, frequency: 'weekly' }).expect(400);
    await http().put(url).set(auth()).send({ amount: 100, frequency: 'weekly', weekday: 7 }).expect(400);
    await http().put(url).set(auth()).send({ amount: 100, frequency: 'monthly', daysOfMonth: [15, 30, 31] }).expect(400);
    await http().put(url).set(auth()).send({ amount: 0, frequency: 'monthly', daysOfMonth: [15] }).expect(400);
    await http().put(url).set(auth()).send({ amount: 10, frequency: 'daily' }).expect(400);
  });

  it('creates a rule that starts after today and shows on the goal', async () => {
    const res = await http()
      .put(`/api/goals/${goalId}/auto-move`)
      .set(auth())
      .send({ amount: 100, frequency: 'monthly', daysOfMonth: [30, 15] })
      .expect(200);
    expect(res.body).toMatchObject({ goalId, amount: 100, frequency: 'monthly', daysOfMonth: [15, 30], paused: false });
    expect(res.body.nextRunDate > localToday()).toBe(true);

    const goals = await http().get(`/api/users/${userId}/goals`).set(auth()).expect(200);
    expect(goals.body[0].autoMove).toMatchObject({ amount: 100, daysOfMonth: [15, 30] });
  });

  it('pauses and resumes', async () => {
    const paused = await http().put(`/api/goals/${goalId}/auto-move/pause`).set(auth()).send({ paused: true }).expect(200);
    expect(paused.body.paused).toBe(true);
    const resumed = await http().put(`/api/goals/${goalId}/auto-move/pause`).set(auth()).send({ paused: false }).expect(200);
    expect(resumed.body.paused).toBe(false);
  });

  it('runs due moves once, caps the last one, and pauses when the goal is reached', async () => {
    const rules = app.get<Repository<AutoMoveRule>>(getRepositoryToken(AutoMoveRule));
    const service = app.get(AutoMovesService);

    // Switch to weekly and pretend the rule has been due for three weeks.
    await http().put(`/api/goals/${goalId}/auto-move`).set(auth()).send({ amount: 100, frequency: 'weekly', weekday: 1 }).expect(200);
    const rule = await rules.findOneByOrFail({ goalId });
    const today = localToday();
    // Roll back to the matching weekday at least 15 days ago so three runs (15+, 8+, 1+ days ago) are due.
    let start = addDays(today, -15);
    while (new Date(`${start}T00:00:00Z`).getUTCDay() !== 1) start = addDays(start, -1);
    await rules.update(rule.id, { nextRunDate: start });

    await service.runDue();

    const moves = await http().get(`/api/goals/${goalId}/moves`).set(auth()).expect(200);
    // 100 + 100 + 50 (capped at the 250 target)
    expect(moves.body.map((m: { amount: number }) => m.amount).sort()).toEqual([100, 100, 50].sort());
    expect(moves.body.every((m: { source: string }) => m.source === 'auto')).toBe(true);

    const goal = await http().get(`/api/goals/${goalId}`).set(auth()).expect(200);
    expect(goal.body.status).toBe('promoted');

    const after = await http().get(`/api/goals/${goalId}/auto-move`).set(auth()).expect(200);
    expect(after.body).toMatchObject({ paused: true, pausedReason: 'goal_reached' });

    // Force a re-run over the same dates: the unique index must stop duplicates.
    await rules.update(rule.id, { nextRunDate: start, paused: false });
    await http().put(`/api/goals/${goalId}`).set(auth()).send({ targetAmount: 1000, status: 'active' }).expect(200);
    await rules.update(rule.id, { nextRunDate: start });
    await service.runDue();
    const again = await http().get(`/api/goals/${goalId}/moves`).set(auth()).expect(200);
    const dates = again.body.map((m: { date: string }) => m.date);
    expect(new Set(dates).size).toBe(dates.length); // no day recorded twice
    // The three earlier runs are untouched (a new run may be added if today is a due day).
    const firstDates = moves.body.map((m: { date: string }) => m.date);
    expect(again.body.filter((m: { date: string }) => firstDates.includes(m.date))).toHaveLength(3);
  });

  it('refuses to resume on a promoted goal and deletes the rule', async () => {
    await http().put(`/api/goals/${goalId}`).set(auth()).send({ targetAmount: 100 }).expect(200); // promoted again
    await http().put(`/api/goals/${goalId}/auto-move/pause`).set(auth()).send({ paused: false }).expect(400);
    await http().delete(`/api/goals/${goalId}/auto-move`).set(auth()).expect(204);
    await http().delete(`/api/goals/${goalId}/auto-move`).set(auth()).expect(404);
  });

  it('reports weekly tempo in the summary', async () => {
    const res = await http().get(`/api/users/${userId}/goals/summary`).set(auth()).expect(200);
    expect(res.body.tempo).toEqual({ weeks: expect.any(Number), thisWeekDone: expect.any(Boolean) });
  });
});
