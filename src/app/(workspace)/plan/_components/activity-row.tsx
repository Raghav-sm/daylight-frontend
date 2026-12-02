'use client';

import { Check, Trash2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import type { PlanActivity, PlanReview } from '@/features/plan/types';
import { minuteLabel } from '@/lib/date-time';

export function ActivityRow({ activity, canReview, busy, onEdit, onDelete, onReview }: {
  activity: PlanActivity;
  canReview: boolean;
  busy: boolean;
  onEdit: () => void;
  onDelete: () => void;
  onReview: (review: Exclude<PlanReview, 'unreviewed'>) => void;
}) {
  const done = activity.review === 'done';
  const linkedNames = activity.link
    ? `${activity.link.goalName ?? 'Goal'} / ${activity.link.stepTitle ?? 'Linked step'}`
    : '';

  return (
    <article className={`flex flex-wrap items-center gap-x-3 gap-y-2 ${done ? 'rounded-lg border border-stage-done/40 bg-stage-done/15 px-3 py-3' : 'border-b border-border/70 px-2 py-3'}`}>
      {done && <span aria-hidden="true" className="flex size-7 shrink-0 items-center justify-center rounded-full bg-stage-done text-background"><Check className="size-4 stroke-[2.5]" /></span>}
      <button type="button" className="min-w-40 flex-1 text-left" onClick={onEdit}>
        <span className="block break-words text-sm font-medium">{activity.title}</span>
        <span className="mt-0.5 block text-xs text-muted-foreground">
          {minuteLabel(activity.startMinute)} – {minuteLabel(activity.endMinute)}{linkedNames ? ` · ${linkedNames}` : ''}
        </span>
        {activity.note && <span className="mt-1 block line-clamp-2 text-xs text-muted-foreground">{activity.note}</span>}
      </button>
      <div className="ml-auto flex flex-wrap items-center justify-end gap-1">
        {canReview ? (
          <>
            {done ? <span className="px-2 text-xs font-medium text-stage-done">Done</span> : <Button type="button" variant="ghost" size="xs" disabled={busy} onClick={() => onReview('done')}><Check className="size-3.5" />Mark done</Button>}
            {activity.review === 'not-done' ? <span className="px-2 text-xs text-muted-foreground">Not done</span> : <Button type="button" variant="ghost" size="xs" className="text-muted-foreground" disabled={busy} onClick={() => onReview('not-done')}>Not done</Button>}
          </>
        ) : <span className="px-2 text-xs text-muted-foreground">Planned</span>}
        <Button type="button" variant="ghost" size="xs" disabled={busy} onClick={onEdit}>Edit</Button>
        <Button type="button" variant="ghost" size="icon-sm" disabled={busy} aria-label={`Delete ${activity.title}`} onClick={onDelete}><Trash2 className="size-3.5" /></Button>
      </div>
    </article>
  );
}
