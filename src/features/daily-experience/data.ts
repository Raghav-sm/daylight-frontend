'use client';

import { useEffect, useState } from 'react';
import { ApiError } from '@/lib/api-client';
import { planApi } from '@/features/plan/api';
import { reflectionsApi } from '@/features/reflections/api';
import { dailyExperienceApi } from './api';
import { hasLegacyImportCompleted, markLegacyImportCompleted, readLegacyDailyStore } from './legacy-store';

type ImportState = { userId?: string; attempt: number; status: 'waiting' | 'checking' | 'complete' | 'failed'; error: string | null; warning?: string };
const inFlightImports = new Map<string, Promise<number>>();

function errorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message;
  if (error instanceof Error) return error.message;
  return 'Could not move your saved Plan and reflections to your account.';
}

async function importForUser(userId: string) {
  if (hasLegacyImportCompleted(userId)) return 0;
  const result = readLegacyDailyStore(userId);
  if (result.kind === 'invalid') {
    throw new Error('Your saved browser entries could not be read. They are still stored on this device; refresh and try again.');
  }
  if (result.kind === 'none') {
    markLegacyImportCompleted(userId);
    return 0;
  }

  const activities = Object.values(result.store.plan).flat();
  const reflections = Object.values(result.store.reflections);
  const batchCount = Math.max(Math.ceil(activities.length / 100), Math.ceil(reflections.length / 31));
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone;
  let linksRemoved = 0;
  for (let index = 0; index < batchCount; index += 1) {
    const batchActivities = activities.slice(index * 100, (index + 1) * 100);
    const batchReflections = reflections.slice(index * 31, (index + 1) * 31);
    const report = await dailyExperienceApi.importLegacy({
      version: 1,
      timeZone,
      activities: batchActivities,
      reflections: batchReflections,
    });
    linksRemoved += report.linksRemoved;
    if (batchActivities.length) {
      const firstDay = batchActivities[0].date;
      await planApi.getActivities(firstDay, firstDay);
    }
    if (batchReflections.length) {
      await reflectionsApi.get(batchReflections[0].date);
    }
  }
  markLegacyImportCompleted(userId);
  return linksRemoved;
}

export function useLegacyDailyExperienceImport(userId: string | undefined) {
  const [attempt, setAttempt] = useState(0);
  const [state, setState] = useState<ImportState>({ attempt: 0, status: 'waiting', error: null });

  useEffect(() => {
    if (!userId) return;

    let active = true;
    let pending = inFlightImports.get(userId);
    if (!pending) {
      pending = importForUser(userId);
      inFlightImports.set(userId, pending);
      void pending.finally(() => {
        if (inFlightImports.get(userId) === pending) inFlightImports.delete(userId);
      }).catch(() => {});
    }

    void pending.then((linksRemoved) => {
      if (active) setState({
        userId,
        attempt,
        status: 'complete',
        error: null,
        warning: linksRemoved ? 'Some imported activities referred to Goals or Steps that are no longer available, so those links were removed.' : undefined,
      });
    }).catch((error: unknown) => {
      if (active) setState({ userId, attempt, status: 'failed', error: errorMessage(error), warning: undefined });
    });

    return () => { active = false; };
  }, [userId, attempt]);

  const currentState = state.userId === userId && state.attempt === attempt
    ? state
    : { userId, attempt, status: userId ? 'checking' as const : 'waiting' as const, error: null };

  return {
    ...currentState,
    retry: () => setAttempt((value) => value + 1),
  };
}
