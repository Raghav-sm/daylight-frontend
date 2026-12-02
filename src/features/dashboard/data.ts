'use client';

import { useEffect, useState } from 'react';
import { useQueries } from '@tanstack/react-query';
import { useCurrentUser } from '@/features/auth/data';
import { useLegacyDailyExperienceImport } from '@/features/daily-experience/data';
import { usePlanActivities, usePlanSummary } from '@/features/plan/data';
import { useDailyReflection } from '@/features/reflections/data';
import { useProjects } from '@/features/projects/data';
import { taskKeys } from '@/features/tasks/data';
import { tasksApi } from '@/features/tasks/api';
import { dateFromKey, dateKeyInTimeZone, localDateKey, startOfWeek } from '@/lib/date-time';

export function useDashboardData() {
  const currentUser = useCurrentUser();
  const userId = currentUser.data?.user.id;
  const migration = useLegacyDailyExperienceImport(userId);
  const projectsQuery = useProjects();
  const projects = projectsQuery.data ?? [];
  const [now, setNow] = useState(() => new Date());
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const today = dateKeyInTimeZone(now, timeZone);
  const weekStart = localDateKey(startOfWeek(dateFromKey(today)));
  const ready = Boolean(userId) && migration.status === 'complete';

  const planQuery = usePlanActivities(today, today, ready);
  const weekQuery = usePlanSummary(weekStart, timeZone, ready, ready ? 60_000 : undefined);
  const reflectionQuery = useDailyReflection(today, ready);
  const taskQueries = useQueries({
    queries: projects.map((project) => ({
      queryKey: taskKeys.byProject(project.id),
      queryFn: ({ signal }: { signal: AbortSignal }) => tasksApi.getProjectSummaries(project.id, signal),
    })),
  });

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 30_000);
    return () => window.clearInterval(timer);
  }, []);

  const tasks = taskQueries.flatMap((query) => query.data ?? []);
  const taskLoading = projectsQuery.isPending || taskQueries.some((query) => query.isPending);
  const taskError = projectsQuery.isError || taskQueries.some((query) => query.isError);

  function retryTasks() {
    if (projectsQuery.isError) void projectsQuery.refetch();
    taskQueries.filter((query) => query.isError).forEach((query) => void query.refetch());
  }

  return {
    now,
    timeZone,
    today,
    weekStart,
    projects,
    projectsLoading: projectsQuery.isPending,
    projectsError: projectsQuery.error,
    retryProjects: () => void projectsQuery.refetch(),
    tasks,
    taskLoading,
    taskError,
    retryTasks,
    planActivities: planQuery.data ?? [],
    planLoading: migration.status === 'checking' || migration.status === 'waiting' || planQuery.isPending,
    planError: planQuery.error ?? (migration.status === 'failed' ? new Error(migration.error ?? 'Plan data could not be prepared.') : null),
    retryPlan: () => {
      if (migration.status === 'failed') migration.retry();
      else void planQuery.refetch();
    },
    weekSummary: weekQuery.data,
    weekLoading: migration.status === 'checking' || migration.status === 'waiting' || weekQuery.isPending,
    weekError: weekQuery.error ?? (migration.status === 'failed' ? new Error(migration.error ?? 'Plan data could not be prepared.') : null),
    retryWeek: () => {
      if (migration.status === 'failed') migration.retry();
      else void weekQuery.refetch();
    },
    reflection: reflectionQuery.data ?? null,
    reflectionLoading: migration.status === 'checking' || migration.status === 'waiting' || reflectionQuery.isPending,
    reflectionError: reflectionQuery.error ?? (migration.status === 'failed' ? new Error(migration.error ?? 'Reflection data could not be prepared.') : null),
    retryReflection: () => {
      if (migration.status === 'failed') migration.retry();
      else void reflectionQuery.refetch();
    },
    migrationWarning: migration.warning,
  };
}
