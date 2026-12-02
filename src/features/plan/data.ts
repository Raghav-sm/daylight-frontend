'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { planApi } from './api';
import type { PlanActivityCreate, PlanActivityUpdate, PlanReview } from './types';

export const planKeys = {
  all: ['plan'] as const,
  activities: (start: string, end: string) => ['plan', 'activities', start, end] as const,
  summary: (weekStart: string, timeZone: string) => ['plan', 'summary', weekStart, timeZone] as const,
};

export function usePlanActivities(start: string, end: string, enabled = true) {
  return useQuery({
    queryKey: planKeys.activities(start, end),
    queryFn: ({ signal }) => planApi.getActivities(start, end, signal),
    enabled,
  });
}

export function usePlanSummary(
  weekStart: string,
  timeZone: string,
  enabled = true,
  refetchInterval?: number,
) {
  return useQuery({
    queryKey: planKeys.summary(weekStart, timeZone),
    queryFn: ({ signal }) => planApi.getSummary(weekStart, timeZone, signal),
    enabled,
    refetchInterval,
  });
}

function useInvalidatePlan() {
  const queryClient = useQueryClient();
  return () => queryClient.invalidateQueries({ queryKey: planKeys.all });
}

export function useCreatePlanActivity() {
  const invalidate = useInvalidatePlan();
  return useMutation({ mutationFn: (input: PlanActivityCreate) => planApi.createActivity(input), onSuccess: invalidate });
}

export function useUpdatePlanActivity() {
  const invalidate = useInvalidatePlan();
  return useMutation({
    mutationFn: (input: { id: string; changes: PlanActivityUpdate }) => planApi.updateActivity(input.id, input.changes),
    onSuccess: invalidate,
  });
}

export function useReviewPlanActivity() {
  const invalidate = useInvalidatePlan();
  return useMutation({
    mutationFn: (input: { id: string; review: Exclude<PlanReview, 'unreviewed'>; expectedRevision: number }) =>
      planApi.reviewActivity(input.id, input.review, input.expectedRevision),
    onSuccess: invalidate,
  });
}

export function useDeletePlanActivity() {
  const invalidate = useInvalidatePlan();
  return useMutation({ mutationFn: (id: string) => planApi.deleteActivity(id), onSuccess: invalidate });
}
