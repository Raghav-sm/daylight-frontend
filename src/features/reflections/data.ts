'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { reflectionsApi } from './api';
import type { ReflectionWrite } from './types';

export const reflectionKeys = {
  all: ['reflections'] as const,
  byDate: (date: string) => ['reflections', date] as const,
};

export function useDailyReflection(date: string, enabled = true) {
  return useQuery({
    queryKey: reflectionKeys.byDate(date),
    queryFn: ({ signal }) => reflectionsApi.get(date, signal),
    enabled,
  });
}

export function useSaveDailyReflection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { date: string; payload: ReflectionWrite }) => reflectionsApi.save(input.date, input.payload),
    onSuccess: (reflection, input) => queryClient.setQueryData(reflectionKeys.byDate(input.date), reflection),
  });
}

export function useDeleteDailyReflection() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { date: string; expectedRevision: number }) => reflectionsApi.delete(input.date, input.expectedRevision),
    onSuccess: (_data, input) => queryClient.setQueryData(reflectionKeys.byDate(input.date), null),
  });
}
