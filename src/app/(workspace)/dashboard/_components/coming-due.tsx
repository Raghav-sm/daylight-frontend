'use client';

import Link from 'next/link';
import { useState } from 'react';
import { ArrowUpRight, CalendarClock, CircleCheck } from 'lucide-react';
import { useUpdateTask } from '@/features/tasks/data';
import type { TaskSummary } from '@/features/tasks/types';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Checkbox } from '@/components/ui/checkbox';
import { Skeleton } from '@/components/ui/skeleton';
import { dateFromKey, formatDate } from '@/lib/date-time';

function dueLabel(date: string, today: string) {
  if (date < today) return 'Overdue · ' + formatDate(date, { month: 'short', day: 'numeric' });
  if (date === today) return 'Today';
  const tomorrow = dateFromKey(today);
  tomorrow.setDate(tomorrow.getDate() + 1);
  const tomorrowKey = [tomorrow.getFullYear(), String(tomorrow.getMonth() + 1).padStart(2, '0'), String(tomorrow.getDate()).padStart(2, '0')].join('-');
  return date === tomorrowKey ? 'Tomorrow' : formatDate(date, { weekday: 'short', month: 'short', day: 'numeric' });
}

export function ComingDue({
  tasks,
  projects,
  today,
  isLoading,
  error,
  onRetry,
}: {
  tasks: TaskSummary[];
  projects: { id: string; name: string }[];
  today: string;
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
}) {
  const updateTask = useUpdateTask();
  const [actionError, setActionError] = useState<string | null>(null);
  const projectNames = new Map(projects.map((project) => [project.id, project.name]));
  const sorted = [...tasks].sort((left, right) =>
    (left.dueDate ?? '').localeCompare(right.dueDate ?? '') ||
    (left.dueTime ?? '23:59').localeCompare(right.dueTime ?? '23:59') ||
    left.title.localeCompare(right.title),
  ).slice(0, 4);

  async function completeTask(task: TaskSummary) {
    setActionError(null);
    try {
      await updateTask.mutateAsync({
        taskId: task.id,
        sourceProjectId: task.projectId,
        payload: { completed: true },
      });
    } catch {
      setActionError('That step could not be marked complete. Try again.');
    }
  }

  return (
    <Card className="gap-0 border border-border py-0 shadow-[0_12px_32px_-24px_rgba(32,25,16,0.5)] ring-0">
      <CardHeader className="flex flex-row items-start justify-between gap-3 px-4 pt-4 pb-2 sm:px-5">
        <div>
          <CardTitle>Coming due</CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">Open steps with a date on the calendar.</p>
        </div>
        {error ? (
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>Retry</Button>
        ) : (
          <Button asChild type="button" variant="ghost" size="sm" className="shrink-0"><Link href="/projects">View goals <ArrowUpRight aria-hidden="true" /></Link></Button>
        )}
      </CardHeader>
      <CardContent className="px-4 pb-4 sm:px-5">
        {isLoading ? (
          <div aria-busy="true" className="space-y-4 pt-3">
            {[0, 1, 2, 3].map((item) => <div key={item} className="flex items-center gap-3"><Skeleton className="size-4" /><div className="flex-1 space-y-2"><Skeleton className="h-3.5 w-2/3" /><Skeleton className="h-3 w-1/3" /></div></div>)}
          </div>
        ) : error ? (
          <div className="flex min-h-32 items-center justify-center text-center"><p role="alert" className="text-sm text-destructive">Due steps could not be loaded.</p></div>
        ) : sorted.length === 0 ? (
          <div className="flex min-h-32 flex-col items-center justify-center gap-2 text-center">
            <CircleCheck aria-hidden="true" className="size-5 text-stage-done" />
            <p className="text-sm text-muted-foreground">Nothing coming due. You’re up to date.</p>
          </div>
        ) : (
          <div className="space-y-3 pt-2">
            {sorted.map((task) => {
              const isOverdue = Boolean(task.dueDate && task.dueDate < today);
              const pending = updateTask.isPending && updateTask.variables?.taskId === task.id;
              return (
                <div key={task.id} className="flex min-w-0 items-start gap-3">
                  <Checkbox
                    checked={false}
                    disabled={pending || updateTask.isPending}
                    aria-label={'Mark ' + task.title + ' complete'}
                    className="mt-0.5"
                    onCheckedChange={(checked) => { if (checked === true) void completeTask(task); }}
                  />
                  <div className="min-w-0 flex-1">
                    <Link href={'/tasks/' + task.id} className="block truncate text-sm font-medium hover:underline" title={task.title}>{task.title}</Link>
                    <p className={'mt-0.5 truncate text-xs ' + (isOverdue ? 'font-medium text-destructive' : 'text-muted-foreground')}>
                      {task.dueDate ? dueLabel(task.dueDate, today) : 'No due date'}
                      {task.dueTime ? ' · ' + task.dueTime : ''}
                      {' · ' + (projectNames.get(task.projectId) ?? 'Goal')}
                    </p>
                  </div>
                  {pending && <span className="shrink-0 text-xs text-muted-foreground">Saving…</span>}
                </div>
              );
            })}
            {actionError && <p role="alert" className="text-xs text-destructive">{actionError}</p>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
