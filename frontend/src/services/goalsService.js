/**
 * goalsService.js — goals and moves.
 *
 * Unlike the older services, these functions let errors propagate so the
 * Goals page can show a proper error state. `error.message` is already
 * normalised by the api.js interceptor.
 */
import api from './api';
import { getLanguage } from 'src/i18n';

export const getGoals = async (userId) => (await api.get(`/users/${userId}/goals`)).data;

/** `kind: 'castle'` creates the protected emergency fund (one per user). */
export const createGoal = async (userId, { name, targetAmount, currency, targetDate, kind }) =>
  (
    await api.post(`/users/${userId}/goals`, {
      name,
      targetAmount,
      currency,
      targetDate: targetDate || undefined,
      kind: kind || undefined,
    })
  ).data;

export const updateGoal = async (goalId, changes) => (await api.put(`/goals/${goalId}`, changes)).data;

export const deleteGoal = async (goalId) => {
  await api.delete(`/goals/${goalId}`);
};

export const getMoves = async (goalId) => (await api.get(`/goals/${goalId}/moves`)).data;

/** Returns { move, goal } where goal carries the updated progress and status. */
export const addMove = async (goalId, { amount, date, source = 'manual' }) =>
  (await api.post(`/goals/${goalId}/moves`, { amount, date: date || undefined, source })).data;

/**
 * Take money out of a goal. The Castle needs `reason` and `confirmName` (its name typed again).
 * Returns { move, goal } like addMove.
 */
export const withdraw = async (goalId, { amount, reason, confirmName }) =>
  (await api.post(`/goals/${goalId}/withdrawals`, { amount, reason: reason || undefined, confirmName })).data;

export const deleteMove = async (goalId, moveId) => {
  await api.delete(`/goals/${goalId}/moves/${moveId}`);
};

/** Dashboard summary: totals, closest goals, next moves, monthly moves, recent moves. */
export const getGoalsSummary = async (userId) => (await api.get(`/users/${userId}/goals/summary`)).data;

/** Create or replace a goal's auto-move rule: { amount, frequency: 'weekly'|'monthly', weekday?, daysOfMonth? }. */
export const saveAutoMove = async (goalId, rule) => (await api.put(`/goals/${goalId}/auto-move`, rule)).data;

export const setAutoMovePaused = async (goalId, paused) => (await api.put(`/goals/${goalId}/auto-move/pause`, { paused })).data;

export const deleteAutoMove = async (goalId) => {
  await api.delete(`/goals/${goalId}/auto-move`);
};

/** Plain-language tips from bills and goals: [{ id, tone, title, body, action? }]. */
// The API writes tips in English or Spanish; ask for the current interface language.
export const getInsights = async (userId) =>
  (await api.get(`/users/${userId}/insights`, { params: { lang: getLanguage() } })).data;
