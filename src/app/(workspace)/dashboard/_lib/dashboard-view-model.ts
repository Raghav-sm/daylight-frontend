import type { PlanSummary } from '@/features/plan/types';
import type { ProjectSummary } from '@/features/projects/types';
import type { TaskSummary } from '@/features/tasks/types';
import { dateFromKey, localDateKey } from '@/lib/date-time';

export function buildWeeklyCompletionRows(summary: PlanSummary | undefined, today: string) {
  return (summary?.days ?? []).map((day) => {
    const date = dateFromKey(day.date);
    const hasEligibleActivities = day.eligible > 0;
    const isFuture = day.date > today;
    const isNotElapsed = day.date >= today;

    return {
      date: day.date,
      fullDate: new Intl.DateTimeFormat(undefined, { weekday: 'long', month: 'short', day: 'numeric' }).format(date),
      weekday: new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(date),
      dayNumber: date.getDate(),
      done: day.done,
      eligible: day.eligible,
      total: day.total,
      completionPercent: hasEligibleActivities ? Math.round((day.done / day.eligible) * 100) : 0,
      donePercent: hasEligibleActivities ? (day.done / day.eligible) * 100 : 0,
      remainingPercent: hasEligibleActivities ? ((day.eligible - day.done) / day.eligible) * 100 : 0,
      // Planned is a visual marker, not a completion percentage.
      plannedPercent: !hasEligibleActivities && isNotElapsed && day.total > 0 ? 100 : 0,
      plannedCount: !hasEligibleActivities && isNotElapsed ? day.total : 0,
      isToday: day.date === today,
      hasEligibleActivities,
      hasActivities: day.total > 0,
      isFuture,
      isFinal: day.isFinal,
    };
  });
}

export function getWeekSoFarScore(rows: ReturnType<typeof buildWeeklyCompletionRows>) {
  const eligible = rows.reduce((total, day) => total + day.eligible, 0);
  const done = rows.reduce((total, day) => total + day.done, 0);
  return { done, eligible, percentage: eligible ? Math.round((done / eligible) * 100) : null };
}

export function getOpenTasks(tasks: TaskSummary[]) {
  return tasks.filter((task) => !task.completed);
}

export function getDueSoonTasks(tasks: TaskSummary[], today: string, days = 7) {
  const lastDay = dateFromKey(today);
  lastDay.setDate(lastDay.getDate() + days - 1);
  const end = localDateKey(lastDay);
  return getOpenTasks(tasks)
    .filter((task) => task.dueDate && task.dueDate >= today && task.dueDate <= end)
    .sort((left, right) =>
      (left.dueDate ?? '').localeCompare(right.dueDate ?? '') ||
      (left.dueTime ?? '23:59').localeCompare(right.dueTime ?? '23:59') ||
      left.title.localeCompare(right.title),
    );
}

export function getOverdueTasks(tasks: TaskSummary[], today: string) {
  return getOpenTasks(tasks)
    .filter((task) => task.dueDate && task.dueDate < today)
    .sort((left, right) => (left.dueDate ?? '').localeCompare(right.dueDate ?? ''));
}

export function getGoalProgress(projects: ProjectSummary[]) {
  return [...projects]
    .sort((left, right) =>
      right.incompleteTaskCount - left.incompleteTaskCount ||
      left.name.localeCompare(right.name),
    )
    .slice(0, 3)
    .map((project) => {
      const completed = project.taskCount - project.incompleteTaskCount;
      return {
        ...project,
        completed,
        percentage: project.taskCount ? Math.round((completed / project.taskCount) * 100) : 0,
      };
    });
}
