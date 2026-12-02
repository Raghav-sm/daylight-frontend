'use client';

import { useState } from 'react';
import { Check, LoaderCircle } from 'lucide-react';
import {
  Trace,
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from '@/components/ui/trace';

export type ReasoningProgress = {
  status: 'running' | 'completed';
  title: string;
  summary?: string;
  durationMs?: number;
};

export function Reasoning({ progress }: { progress: ReasoningProgress }) {
  const [open, setOpen] = useState<boolean | undefined>();
  const running = progress.status === 'running';
  const line = (
    <TraceLine status={running ? 'running' : undefined}>
      <TraceIcon>{running ? <LoaderCircle className="animate-spin" /> : <Check />}</TraceIcon>
      <TraceTitle>{progress.title}</TraceTitle>
      {!running && progress.durationMs !== undefined && (
        <TraceDescription>{Math.max(1, Math.round(progress.durationMs / 1000))}s</TraceDescription>
      )}
    </TraceLine>
  );

  if (!progress.summary) return <Trace>{line}</Trace>;

  return (
    <Trace>
      <TraceCollapsible open={open ?? running} onOpenChange={setOpen}>
        <TraceCollapsibleTrigger>{line}</TraceCollapsibleTrigger>
        <TraceCollapsibleContent className="whitespace-pre-wrap">
          {progress.summary}
        </TraceCollapsibleContent>
      </TraceCollapsible>
    </Trace>
  );
}
