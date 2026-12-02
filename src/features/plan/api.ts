import { request } from '@/lib/api-client';
import type { PlanActivity, PlanActivityCreate, PlanActivityUpdate, PlanReview, PlanSummary } from './types';

export const planApi = {
  getActivities(start: string, end: string, signal?: AbortSignal) {
    const query = new URLSearchParams({ start, end });
    return request<PlanActivity[]>(`/plan/activities?${query.toString()}`, { signal });
  },

  getSummary(weekStart: string, timeZone: string, signal?: AbortSignal) {
    const query = new URLSearchParams({ weekStart, timeZone });
    return request<PlanSummary>(`/plan/summary?${query.toString()}`, { signal });
  },

  createActivity(input: PlanActivityCreate) {
    return request<PlanActivity>('/plan/activities', { method: 'POST', body: input });
  },

  updateActivity(id: string, input: PlanActivityUpdate) {
    return request<PlanActivity>(`/plan/activities/${encodeURIComponent(id)}`, { method: 'PATCH', body: input });
  },

  reviewActivity(id: string, review: Exclude<PlanReview, 'unreviewed'>, expectedRevision: number) {
    return request<PlanActivity>(`/plan/activities/${encodeURIComponent(id)}/review`, {
      method: 'PATCH',
      body: { review, expectedRevision },
    });
  },

  deleteActivity(id: string) {
    return request<void>(`/plan/activities/${encodeURIComponent(id)}`, { method: 'DELETE' });
  },
};
