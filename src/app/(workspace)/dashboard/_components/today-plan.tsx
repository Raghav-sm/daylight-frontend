import Link from 'next/link';
import { ArrowUpRight, Check, Circle, Clock3 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { PlanActivity } from '@/features/plan/types';
import { minuteLabel } from '@/lib/date-time';

function ActivityLine({ activity }: { activity: PlanActivity }) {
  const done = activity.review === 'done';
  const linkedName = activity.link
    ? activity.link.stepTitle ?? activity.link.goalName ?? 'Linked step'
    : null;
  const statusClass = done ? 'bg-stage-done/10' : 'border border-border/70 bg-background/70';

  return (
    <div className={'flex min-w-0 items-center gap-3 rounded-lg px-2.5 py-2.5 ' + statusClass}>
      <span className="flex size-6 shrink-0 items-center justify-center">
        {done
          ? <span className="flex size-5 items-center justify-center rounded-full bg-stage-done text-background"><Check className="size-3.5" /></span>
          : <Circle className={'size-4 ' + (activity.review === 'not-done' ? 'text-muted-foreground' : 'text-ring')} />}
      </span>
      <div className="min-w-0 flex-1">
        <p className={'truncate text-sm font-medium ' + (done ? 'text-muted-foreground' : '')}>{activity.title}</p>
        <p className="mt-0.5 truncate text-xs text-muted-foreground">
          {minuteLabel(activity.startMinute)} – {minuteLabel(activity.endMinute)}
          {linkedName ? ' · ' + linkedName : ''}
        </p>
      </div>
      {done && <span className="shrink-0 text-xs font-medium text-stage-done">Done</span>}
      {activity.review === 'not-done' && <span className="shrink-0 text-xs text-muted-foreground">Not done</span>}
    </div>
  );
}

export function TodayPlan({
  activities,
  nowMinutes,
  isLoading,
  error,
  onRetry,
}: {
  activities: PlanActivity[];
  nowMinutes: number;
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
}) {
  const sorted = [...activities].sort((left, right) => left.startMinute - right.startMinute);
  const upcoming = sorted.filter((activity) => activity.endMinute >= nowMinutes).slice(0, 4);
  const recentLimit = Math.max(0, 4 - upcoming.length);
  const recentDone = recentLimit
    ? sorted.filter((activity) => activity.endMinute < nowMinutes && activity.review === 'done').slice(-recentLimit)
    : [];
  const visibleActivities = [...recentDone, ...upcoming].sort((left, right) => left.startMinute - right.startMinute);
  const foundIndex = visibleActivities.findIndex((activity) => activity.startMinute > nowMinutes);
  const markerIndex = foundIndex < 0 ? visibleActivities.length : foundIndex;

  return (
    <Card className="gap-0 border border-border py-0 shadow-[0_12px_32px_-24px_rgba(32,25,16,0.5)] ring-0">
      <CardHeader className="flex flex-row items-center justify-between gap-3 px-4 pt-4 pb-2 sm:px-5">
        <div>
          <CardTitle>Today’s plan</CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">Your day, aligned with your goals.</p>
        </div>
        <Button asChild type="button" variant="ghost" size="sm" className="shrink-0">
          <Link href="/plan">View plan <ArrowUpRight aria-hidden="true" /></Link>
        </Button>
      </CardHeader>
      <CardContent className="px-4 pb-4 sm:px-5">
        {isLoading ? (
          <div aria-busy="true" className="space-y-2 pt-2">
            {[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-[3.75rem] w-full rounded-lg" />)}
          </div>
        ) : error ? (
          <div className="flex min-h-36 flex-col items-center justify-center gap-2 text-center">
            <p role="alert" className="text-sm text-destructive">Today’s Plan could not be loaded.</p>
            <Button type="button" variant="outline" size="sm" onClick={onRetry}>Try again</Button>
          </div>
        ) : visibleActivities.length === 0 ? (
          <div className="flex min-h-36 flex-col items-center justify-center gap-2 text-center">
            <Clock3 aria-hidden="true" className="size-5 text-muted-foreground" />
            <p className="text-sm text-muted-foreground">Nothing planned yet. Add an activity to shape your day.</p>
            <Button asChild type="button" variant="outline" size="sm"><Link href="/plan">Open Plan</Link></Button>
          </div>
        ) : (
          <div className="relative space-y-2">
            {visibleActivities.map((activity, index) => (
              <div key={activity.id}>
                {index === markerIndex && <NowMarker nowMinutes={nowMinutes} />}
                <ActivityLine activity={activity} />
              </div>
            ))}
            {markerIndex === visibleActivities.length && <NowMarker nowMinutes={nowMinutes} />}
          </div>
        )}
      </CardContent>
    </Card>
  );
}

function NowMarker({ nowMinutes }: { nowMinutes: number }) {
  return (
    <div className="flex items-center gap-3 py-0.5" aria-label={'Current time ' + minuteLabel(nowMinutes)}>
      <span className="w-14 shrink-0 rounded-md bg-ring px-1 py-1 text-center text-[11px] font-semibold tabular-nums text-white">
        {minuteLabel(nowMinutes)}
      </span>
      <span className="h-px flex-1 bg-ring/70" />
    </div>
  );
}
