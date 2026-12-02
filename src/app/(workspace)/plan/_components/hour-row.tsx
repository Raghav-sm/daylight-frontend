'use client';

import type { ReactNode } from 'react';
import { Button } from '@/components/ui/button';
import { Plus } from 'lucide-react';
import type { PlanActivity } from '@/features/plan/types';
import { minuteLabel } from '@/lib/date-time';

export function HourRow({ hour, activities, editor, disabled, onAdd, renderActivity }: {
  hour: number;
  activities: PlanActivity[];
  editor?: ReactNode;
  disabled?: boolean;
  onAdd: () => void;
  renderActivity: (activity: PlanActivity) => ReactNode;
}) {
  return (
    <div className="grid grid-cols-[5.5rem_minmax(0,1fr)] border-b border-border/70 last:border-b-0 sm:grid-cols-[7rem_minmax(0,1fr)]">
      <div className="flex items-center justify-end px-2 text-sm font-medium tabular-nums text-muted-foreground sm:pr-5">{minuteLabel(hour)}</div>
      <div className="flex min-h-20 min-w-0 flex-col gap-2 border-l border-border px-3 py-3 sm:px-5">
        {activities.map(renderActivity)}
        {editor}
        <div className="flex min-h-12 flex-1 items-center">
          <Button type="button" variant="ghost" size="sm" disabled={disabled} className="text-muted-foreground hover:text-foreground" onClick={onAdd} aria-label={`Add activity at ${minuteLabel(hour)}`}>
            <Plus className="size-4" />Add activity
          </Button>
        </div>
      </div>
    </div>
  );
}
