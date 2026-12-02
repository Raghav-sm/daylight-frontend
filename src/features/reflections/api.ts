import { request } from '@/lib/api-client';
import type { DailyReflection, ReflectionWrite } from './types';

export const reflectionsApi = {
  get(date: string, signal?: AbortSignal) {
    return request<DailyReflection | null>(`/reflections/${encodeURIComponent(date)}`, { signal });
  },

  save(date: string, payload: ReflectionWrite) {
    return request<DailyReflection | null>(`/reflections/${encodeURIComponent(date)}`, { method: 'PUT', body: payload });
  },

  delete(date: string, expectedRevision: number) {
    const query = new URLSearchParams({ expected_revision: String(expectedRevision) });
    return request<void>(`/reflections/${encodeURIComponent(date)}?${query.toString()}`, { method: 'DELETE' });
  },
};
