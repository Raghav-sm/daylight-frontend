'use client';

import Link from 'next/link';
import { ArrowUpRight, FolderKanban } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { ProjectSummary } from '@/features/projects/types';
import { getGoalProgress } from '../_lib/dashboard-view-model';

export function GoalProgressChart({
  projects,
  isLoading,
  error,
  onRetry,
}: {
  projects: ProjectSummary[];
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
}) {
  const goals = getGoalProgress(projects);

  return (
    <Card className="gap-0 border border-border py-0 shadow-[0_12px_32px_-24px_rgba(32,25,16,0.5)] ring-0">
      <CardHeader className="flex flex-row items-start justify-between gap-3 px-4 pt-4 pb-2 sm:px-5">
        <div>
          <CardTitle>Goals in motion</CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">Steps completed across your goals.</p>
        </div>
        {error ? (
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>Retry</Button>
        ) : (
          <Button asChild type="button" variant="ghost" size="sm" className="shrink-0">
            <Link href="/projects">All goals <ArrowUpRight aria-hidden="true" /></Link>
          </Button>
        )}
      </CardHeader>
      <CardContent className="px-4 pb-4 sm:px-5">
        {isLoading ? (
          <div aria-busy="true" className="space-y-4 pt-3">
            {[0, 1, 2].map((item) => <div key={item} className="flex items-center gap-3"><Skeleton className="h-4 w-28" /><Skeleton className="h-2 flex-1" /><Skeleton className="h-3 w-10" /></div>)}
          </div>
        ) : error ? (
          <div className="flex min-h-32 items-center justify-center text-center">
            <p role="alert" className="text-sm text-destructive">Your goals could not be loaded.</p>
          </div>
        ) : goals.length === 0 ? (
          <div className="flex min-h-32 flex-col items-center justify-center gap-2 text-center">
            <FolderKanban aria-hidden="true" className="size-5 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Create a goal to see its progress here.</p>
            <Button asChild type="button" variant="outline" size="sm"><Link href="/projects">View goals</Link></Button>
          </div>
        ) : (
          <div className="space-y-4 pt-2">
            {goals.map((goal) => (
              <div key={goal.id} className="grid grid-cols-[minmax(0,1fr)_minmax(4rem,0.9fr)_auto] items-center gap-x-3 gap-y-1.5">
                <Link href={'/projects/' + goal.id} className="truncate text-sm font-medium hover:underline" title={goal.name}>{goal.name}</Link>
                {goal.taskCount > 0 ? (
                  <div className="h-4 min-w-0" role="img" aria-label={goal.completed + ' of ' + goal.taskCount + ' steps completed'}>
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={[{ name: goal.name, completed: goal.percentage, remaining: 100 - goal.percentage }]} layout="vertical" margin={{ top: 1, right: 0, bottom: 1, left: 0 }}>
                        <CartesianGrid vertical={false} horizontal={false} />
                        <XAxis type="number" domain={[0, 100]} hide />
                        <YAxis type="category" dataKey="name" hide />
                        <Tooltip
                          cursor={false}
                          content={() => (
                            <div className="rounded-lg border border-border bg-popover px-3 py-2 text-xs text-popover-foreground shadow-lg">
                              {goal.completed} of {goal.taskCount} steps completed
                            </div>
                          )}
                        />
                        <Bar dataKey="completed" stackId="progress" fill="var(--ring)" radius={[5, 0, 0, 5]} isAnimationActive={false} />
                        <Bar dataKey="remaining" stackId="progress" fill="var(--stage-progress)" fillOpacity={0.32} radius={[0, 5, 5, 0]} isAnimationActive={false} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                ) : (
                  <span className="truncate text-xs text-muted-foreground">No steps yet</span>
                )}
                <span className="text-right text-xs tabular-nums text-muted-foreground">
                  {goal.taskCount > 0 ? goal.completed + '/' + goal.taskCount : '—'}
                </span>
              </div>
            ))}
            {projects.length > goals.length && <p className="pt-1 text-xs text-muted-foreground">Showing {goals.length} of {projects.length} goals.</p>}
          </div>
        )}
      </CardContent>
    </Card>
  );
}
