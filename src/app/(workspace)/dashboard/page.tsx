'use client';

import { useMemo } from 'react';
import { DashboardKpis } from './_components/dashboard-kpis';
import { DashboardHeader } from './_components/dashboard-header';
import { TodayPlan } from './_components/today-plan';
import { WeeklyCompletionChart } from './_components/weekly-completion-chart';
import { GoalProgressChart } from './_components/goal-progress-chart';
import { ComingDue } from './_components/coming-due';
import { ReflectionPreview } from './_components/reflection-preview';
import { PageLayout } from '@/components/layout/page-layout';
import { useDashboardData } from '@/features/dashboard/data';
import { getDueSoonTasks, getOverdueTasks } from './_lib/dashboard-view-model';
import { minuteInTimeZone } from '@/lib/date-time';
import { dashboardMetricIcons } from './_components/dashboard-kpis';

export default function DashboardPage() {
  const dashboard = useDashboardData();
  const {
    now,
    timeZone,
    today,
    projects,
    projectsLoading,
    projectsError,
    retryProjects,
    tasks,
    taskLoading,
    taskError,
    retryTasks,
    planActivities,
    planLoading,
    planError,
    retryPlan,
    weekSummary,
    weekLoading,
    weekError,
    retryWeek,
    reflection,
    reflectionLoading,
    reflectionError,
    retryReflection,
    migrationWarning,
  } = dashboard;
  const dueSoon = useMemo(() => getDueSoonTasks(tasks, today), [tasks, today]);
  const overdue = useMemo(() => getOverdueTasks(tasks, today), [tasks, today]);
  const openStepsCount = projects.reduce((total, project) => total + project.incompleteTaskCount, 0);
  const todaySummary = weekSummary?.days.find((day) => day.date === today);
  const metrics = [
    {
      label: 'Planned today',
      value: planLoading ? null : planError ? null : planActivities.length,
      detail: planError ? 'Plan unavailable' : 'Activities scheduled',
      error: Boolean(planError),
      icon: dashboardMetricIcons.planned,
    },
    {
      label: 'Completed',
      value: weekLoading ? null : weekError ? null : todaySummary?.done ?? 0,
      detail: weekError ? 'Plan unavailable' : todaySummary?.eligible ? todaySummary.eligible + ' elapsed' : 'Nothing elapsed yet',
      error: Boolean(weekError),
      icon: dashboardMetricIcons.completed,
    },
    {
      label: 'Open steps',
      value: projectsLoading ? null : projectsError ? null : openStepsCount,
      detail: projectsError ? 'Goals unavailable' : 'Across all goals',
      error: Boolean(projectsError),
      icon: dashboardMetricIcons.open,
    },
    {
      label: 'Due soon',
      value: taskLoading ? null : taskError ? null : dueSoon.length,
      detail: taskError ? 'Steps unavailable' : 'Next 7 days',
      error: Boolean(taskError),
      icon: dashboardMetricIcons.due,
    },
  ];

  return (
    <>
      <PageLayout
        maxWidthClassName="max-w-7xl"
        header={<DashboardHeader today={today} />}
      />

      <main className="mx-auto w-full max-w-7xl space-y-4">
        {migrationWarning && <p role="status" className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-muted-foreground">{migrationWarning}</p>}
        <DashboardKpis metrics={metrics} />

        <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,0.85fr)]">
          <TodayPlan
            activities={planActivities}
            nowMinutes={minuteInTimeZone(now, timeZone)}
            isLoading={planLoading}
            error={planError}
            onRetry={retryPlan}
          />
          <WeeklyCompletionChart
            summary={weekSummary}
            today={today}
            isLoading={weekLoading}
            error={weekError}
            onRetry={retryWeek}
          />
        </div>

        <div className="grid items-start gap-4 md:grid-cols-2 xl:grid-cols-3">
          <GoalProgressChart
            projects={projects}
            isLoading={projectsLoading}
            error={projectsError}
            onRetry={retryProjects}
          />
          <ComingDue
            tasks={[...overdue, ...dueSoon]}
            projects={projects}
            today={today}
            isLoading={taskLoading}
            error={taskError}
            onRetry={retryTasks}
          />
          <ReflectionPreview
            date={today}
            reflection={reflection}
            isLoading={reflectionLoading}
            error={reflectionError}
            onRetry={retryReflection}
          />
        </div>
      </main>
    </>
  );
}
