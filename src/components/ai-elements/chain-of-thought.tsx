'use client';

import { useState } from 'react';
import { Check, CircleAlert, LoaderCircle } from 'lucide-react';
import { Trace, TraceCollapsible, TraceCollapsibleContent, TraceCollapsibleTrigger, TraceIcon, TraceLine, TraceTitle } from '@/components/ui/trace';
import { Tool } from '@/components/ai-elements/tool';
import type { AssistantToolActivity } from '@/features/assistant/types';

export function ChainOfThought({
  activities,
  running = false,
}: {
  activities: AssistantToolActivity[];
  running?: boolean;
}) {
  const [open, setOpen] = useState<boolean | undefined>();
  if (activities.length === 0) return null;

  const failed = activities.some((activity) => activity.status === 'failed' || activity.status === 'stale');
  const summary = running
    ? `Working through ${activities.length} ${activities.length === 1 ? 'step' : 'steps'}`
    : `Worked through ${activities.length} ${activities.length === 1 ? 'step' : 'steps'}`;

  return (
    <Trace>
      <TraceCollapsible open={open ?? running} onOpenChange={setOpen}>
        <TraceCollapsibleTrigger>
          <TraceLine status={running ? 'running' : failed ? 'error' : undefined}>
            <TraceIcon>
              {running ? <LoaderCircle className="animate-spin" /> : failed ? <CircleAlert /> : <Check />}
            </TraceIcon>
            <TraceTitle>{summary}</TraceTitle>
          </TraceLine>
        </TraceCollapsibleTrigger>
        <TraceCollapsibleContent>
          <Trace>{activities.map((activity) => <Tool key={activity.id} activity={activity} />)}</Trace>
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}
