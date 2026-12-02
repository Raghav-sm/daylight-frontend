'use client';

import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowRight, CalendarDays, CalendarPlus, ChevronDown } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useCurrentUser } from '@/features/auth/data';
import { useLegacyDailyExperienceImport } from '@/features/daily-experience/data';
import { useCreatePlanActivity, useDeletePlanActivity, usePlanActivities, usePlanSummary, useReviewPlanActivity, useUpdatePlanActivity } from '@/features/plan/data';
import type { PlanActivity, PlanActivityCreate, PlanActivityUpdate, PlanReview } from '@/features/plan/types';
import { ActivityEditor, type ActivityDraft } from './_components/activity-editor';
import { ActivityRow } from './_components/activity-row';
import { HourRow } from './_components/hour-row';
import { PlanPageSkeleton, PlanTimelineSkeleton } from './_components/plan-skeleton';
import { Skeleton } from '@/components/ui/skeleton';
import { dateFromKey, dateKeyInTimeZone, formatDate, localDateKey, minuteInTimeZone, startOfWeek } from '@/lib/date-time';

const BASE_START = 6 * 60;
const BASE_END = 22 * 60;

function dateWithOffset(key: string, days: number) {
  const date = dateFromKey(key);
  date.setDate(date.getDate() + days);
  return localDateKey(date);
}

function sameLink(left: PlanActivity['link'], right: ActivityDraft['link']) {
  return left?.projectId === right?.projectId && left?.taskId === right?.taskId;
}

function activityCanBeReviewed(activity: PlanActivity, now: Date) {
  const todayInZone = dateKeyInTimeZone(now, activity.timeZone);
  if (activity.date < todayInZone) return true;
  return activity.date === todayInZone && minuteInTimeZone(now, activity.timeZone) >= activity.endMinute;
}

function mutationMessage(error: unknown) {
  return error instanceof Error ? error.message : 'The change could not be saved. Please try again.';
}

export default function PlanPage() {
  const currentUser = useCurrentUser();
  const userId = currentUser.data?.user.id;
  const migration = useLegacyDailyExperienceImport(userId);
  const today = localDateKey(new Date());
  const [selectedDate, setSelectedDate] = useState(today);
  const [showOtherDays, setShowOtherDays] = useState(false);
  const [now, setNow] = useState(() => new Date());
  const [editor, setEditor] = useState<{ start: number; activity?: PlanActivity } | null>(null);
  const [mutationError, setMutationError] = useState('');
  const createActivity = useCreatePlanActivity();
  const updateActivity = useUpdatePlanActivity();
  const deleteActivity = useDeletePlanActivity();
  const reviewActivity = useReviewPlanActivity();
  const timeZone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const weekStart = localDateKey(startOfWeek(dateFromKey(selectedDate)));
  const weekEnd = dateWithOffset(weekStart, 6);
  const ready = Boolean(userId) && migration.status === 'complete';
  const activitiesQuery = usePlanActivities(weekStart, weekEnd, ready);
  const summaryQuery = usePlanSummary(weekStart, timeZone, ready);
  const activities = useMemo(
    () => (activitiesQuery.data ?? []).filter((activity) => activity.date === selectedDate),
    [activitiesQuery.data, selectedDate],
  );
  const daySummary = summaryQuery.data?.days.find((day) => day.date === selectedDate);
  const weekKeys = Array.from({ length: 7 }, (_, index) => dateWithOffset(weekStart, index));
  const visibleStart = Math.min(BASE_START, ...activities.map((activity) => Math.floor(activity.startMinute / 60) * 60));
  const visibleEnd = Math.min(24 * 60, Math.max(BASE_END, ...activities.map((activity) => Math.ceil(Math.max(activity.endMinute, activity.startMinute + 1) / 60) * 60), editor ? Math.ceil((editor.start + 1) / 60) * 60 : 0));
  const hours = Array.from({ length: Math.max(1, (visibleEnd - visibleStart) / 60) }, (_, index) => visibleStart + index * 60);
  const isToday = selectedDate === today;

  useEffect(() => {
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, []);

  function changeDate(nextDate: string, keepDaysOpen = false) {
    if (nextDate === selectedDate) {
      if (!keepDaysOpen) setShowOtherDays(false);
      return;
    }
    if (editor && !window.confirm('Discard the unsaved activity changes?')) return;
    setSelectedDate(nextDate);
    setEditor(null);
    setMutationError('');
    if (!keepDaysOpen) setShowOtherDays(false);
  }

  function openEditor(next: { start: number; activity?: PlanActivity }) {
    if (editor?.start === next.start && editor.activity?.id === next.activity?.id) return;
    if (editor && !window.confirm('Discard the unsaved activity changes?')) return;
    setEditor(next);
  }

  async function saveActivity(draft: ActivityDraft, existing?: PlanActivity) {
    setMutationError('');
    if (!existing) {
      const payload: PlanActivityCreate = {
        ...draft,
        date: selectedDate,
        timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC',
      };
      await createActivity.mutateAsync(payload);
      setEditor(null);
      return;
    }

    const changes: PlanActivityUpdate = { expectedRevision: existing.revision };
    if (draft.title !== existing.title) changes.title = draft.title;
    if (draft.startMinute !== existing.startMinute) changes.startMinute = draft.startMinute;
    if (draft.endMinute !== existing.endMinute) changes.endMinute = draft.endMinute;
    if (draft.note !== existing.note) changes.note = draft.note;
    if (!sameLink(existing.link, draft.link)) changes.link = draft.link;
    if (Object.keys(changes).length === 1) {
      setEditor(null);
      return;
    }
    await updateActivity.mutateAsync({ id: existing.id, changes });
    setEditor(null);
  }

  async function reloadActivity(activityId: string) {
    const result = await activitiesQuery.refetch();
    const latest = result.data?.find((activity) => activity.id === activityId);
    if (!latest) {
      setMutationError('This activity is no longer available. Close the editor and refresh the day.');
      return;
    }
    setEditor({ start: latest.startMinute, activity: latest });
  }

  async function removeActivity(activity: PlanActivity) {
    if (!window.confirm(`Delete “${activity.title}”?`)) return;
    setMutationError('');
    try {
      await deleteActivity.mutateAsync(activity.id);
      if (editor?.activity?.id === activity.id) setEditor(null);
    } catch (error) {
      setMutationError(mutationMessage(error));
    }
  }

  async function setReview(activity: PlanActivity, review: Exclude<PlanReview, 'unreviewed'>) {
    setMutationError('');
    try {
      await reviewActivity.mutateAsync({ id: activity.id, review, expectedRevision: activity.revision });
    } catch (error) {
      setMutationError(mutationMessage(error));
    }
  }

  const elapsedCount = daySummary?.eligible ?? 0;
  const completedCount = daySummary?.done ?? 0;
  const progressLabel = summaryQuery.isError
    ? 'Progress could not be loaded'
    : isToday
    ? elapsedCount ? `Today · ${completedCount} of ${elapsedCount} elapsed activities completed` : 'Your day is ahead of you'
    : selectedDate < today
      ? daySummary?.total ? `${daySummary.done} of ${daySummary.total} activities completed` : 'No activities planned for this day'
      : 'A fresh day to plan';
  const weekSummary = summaryQuery.data?.week.eligible
    ? `This week · ${summaryQuery.data.week.done}/${summaryQuery.data.week.eligible} · ${summaryQuery.data.week.percentage}%`
    : 'Your weekly rhythm will appear here';

  if (currentUser.isLoading || migration.status === 'checking' || migration.status === 'waiting') {
    return <PlanPageSkeleton />;
  }

  if (migration.status === 'failed') {
    return (
      <main className="mx-auto max-w-6xl space-y-4 py-20 text-center">
        <p role="alert" className="text-sm text-destructive">{migration.error}</p>
        <Button type="button" variant="outline" onClick={migration.retry}>Try again</Button>
      </main>
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl space-y-6 pb-10">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div><h1 className="font-heading text-3xl font-semibold tracking-tight">Plan your day</h1><p className="mt-1 text-muted-foreground">Give your day a shape, one block at a time.</p></div>
        <div className="flex flex-wrap gap-2">
          {selectedDate !== today && <Button variant="outline" onClick={() => changeDate(today)}>Today</Button>}
          <Button variant="outline" aria-expanded={showOtherDays} aria-controls="plan-other-days" onClick={() => setShowOtherDays((open) => !open)}><CalendarDays />View other days<ChevronDown className={`size-3.5 transition-transform ${showOtherDays ? 'rotate-180' : ''}`} /></Button>
          <Button disabled={!ready} onClick={() => openEditor({ start: isToday ? Math.max(BASE_START, Math.floor((now.getHours() * 60 + now.getMinutes()) / 30) * 30) : 9 * 60 })}><CalendarPlus />Add activity</Button>
        </div>
      </header>
      {migration.warning && <p role="status" className="rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm text-muted-foreground">{migration.warning}</p>}

      {showOtherDays && <section id="plan-other-days" aria-label="Choose a day" className="flex items-center gap-2">
        <Button variant="outline" size="icon" aria-label="Previous week" onClick={() => changeDate(dateWithOffset(selectedDate, -7), true)}><ArrowLeft /></Button>
        <div className="grid flex-1 grid-cols-7 gap-1.5 sm:gap-2">
          {weekKeys.map((key) => {
            const active = key === selectedDate;
            const date = dateFromKey(key);
            return <button key={key} type="button" onClick={() => changeDate(key)} className={`rounded-lg border px-1 py-2 text-center transition-colors ${active ? 'border-ring bg-secondary text-foreground' : 'border-border bg-card hover:bg-muted'}`}>
              <span className="block text-[11px] text-muted-foreground">{new Intl.DateTimeFormat(undefined, { weekday: 'short' }).format(date)}</span><span className="mt-1 block text-sm font-medium">{date.getDate()}</span>
            </button>;
          })}
        </div>
        <Button variant="outline" size="icon" aria-label="Next week" onClick={() => changeDate(dateWithOffset(selectedDate, 7), true)}><ArrowRight /></Button>
      </section>}

      <section aria-label="Progress" aria-busy={summaryQuery.isLoading} className="rounded-xl border border-border bg-card px-4 py-3">
        <div className="flex flex-wrap items-center justify-between gap-2">{summaryQuery.isLoading ? <><Skeleton className="h-4 w-56" /><Skeleton className="h-3 w-44" /></> : <><p className="text-sm font-medium">{progressLabel}</p><p className="text-xs text-muted-foreground">{summaryQuery.data ? weekSummary : ''}</p></>}</div>
        {daySummary?.percentage !== null && daySummary?.percentage !== undefined && <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted"><div className="h-full rounded-full bg-ring transition-[width]" style={{ width: `${daySummary.percentage}%` }} /></div>}
        {summaryQuery.isError && <div className="mt-2 flex items-center gap-3"><p role="alert" className="text-xs text-destructive">{mutationMessage(summaryQuery.error)}</p><Button type="button" variant="outline" size="sm" onClick={() => void summaryQuery.refetch()}>Retry</Button></div>}
      </section>

      <div className="flex flex-wrap items-center justify-between gap-2"><div><h2 className="font-heading text-xl font-medium">{formatDate(selectedDate)}</h2><p className="mt-1 text-sm text-muted-foreground">Choose an hour to shape your day.</p></div>{activitiesQuery.isLoading ? <Skeleton className="h-4 w-20" /> : <p className="text-xs text-muted-foreground">{`${activities.length} ${activities.length === 1 ? 'activity' : 'activities'}`}</p>}</div>

      {activitiesQuery.isError ? (
        <div className="space-y-3 rounded-xl border border-border bg-card p-6 text-center">
          <p role="alert" className="text-sm text-destructive">{activitiesQuery.error instanceof Error ? activitiesQuery.error.message : 'Could not load your Plan.'}</p>
          <Button type="button" variant="outline" onClick={() => void activitiesQuery.refetch()}>Retry</Button>
        </div>
      ) : activitiesQuery.isLoading ? (
        <PlanTimelineSkeleton />
      ) : (
        <Card className="gap-0 overflow-visible border border-border py-0 ring-0">
          {hours.map((hour) => {
            const inHour = activities.filter((activity) => Math.floor(activity.startMinute / 60) * 60 === hour);
            const editorHere = editor && Math.floor(editor.start / 60) * 60 === hour;
            return (
              <HourRow
                key={hour}
                hour={hour}
                activities={inHour}
                disabled={!ready}
                onAdd={() => openEditor({ start: hour })}
                renderActivity={(activity) => <ActivityRow
                  key={activity.id}
                  activity={activity}
                  canReview={activityCanBeReviewed(activity, now)}
                  busy={reviewActivity.isPending || deleteActivity.isPending}
                  onEdit={() => openEditor({ start: activity.startMinute, activity })}
                  onDelete={() => void removeActivity(activity)}
                  onReview={(review) => void setReview(activity, review)}
                />}
                editor={editorHere ? <ActivityEditor
                  key={`${editor.activity?.id ?? 'new'}-${editor.activity?.revision ?? 0}-${selectedDate}-${editor.start}`}
                  date={formatDate(selectedDate)}
                  initialStart={editor.start}
                  initialActivity={editor.activity}
                  onSave={saveActivity}
                  onCancel={() => setEditor(null)}
                  onReload={editor.activity ? () => void reloadActivity(editor.activity!.id) : undefined}
                /> : undefined}
              />
            );
          })}
        </Card>
      )}

      {!activitiesQuery.isLoading && !activitiesQuery.isError && activities.length === 0 && !editor && <div className="-mt-4 text-center text-sm text-muted-foreground">Nothing planned yet. Add an activity whenever you’re ready.</div>}
      {mutationError && <p role="alert" className="text-right text-sm text-destructive">{mutationError}</p>}
    </main>
  );
}
