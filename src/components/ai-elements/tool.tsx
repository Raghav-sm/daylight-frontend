'use client';

import { useState } from 'react';
import { Check, CircleAlert, CircleMinus, LoaderCircle, ShieldCheck } from 'lucide-react';
import {
  CodeBlock,
  CodeBlockContent,
  CodeBlockHeader,
  CodeBlockTitle,
} from '@/components/ui/code-block';
import {
  TraceCollapsible,
  TraceCollapsibleContent,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from '@/components/ui/trace';
import type { AssistantToolActivity } from '@/features/assistant/types';

function formatValue(value: unknown) {
  if (typeof value === 'string') return value;
  return JSON.stringify(value, null, 2) ?? String(value);
}

function getToolTitle(activity: AssistantToolActivity) {
  switch (activity.status) {
    case 'running': return `Running: ${activity.title}`;
    case 'awaiting_approval': return `Waiting for confirmation: ${activity.title}`;
    case 'skipped': return `Skipped until confirmation: ${activity.title}`;
    case 'failed':
    case 'stale': return `Could not complete: ${activity.title}`;
    case 'cancelled': return `Cancelled: ${activity.title}`;
    case 'expired': return `Expired: ${activity.title}`;
    default: return activity.title;
  }
}

export function Tool({ activity }: { activity: AssistantToolActivity }) {
  const [open, setOpen] = useState<boolean | undefined>();
  const running = activity.status === 'running';
  const failed = activity.status === 'failed' || activity.status === 'stale';
  const waiting = activity.status === 'awaiting_approval';
  const skipped = activity.status === 'skipped';
  const hasInput = Object.keys(activity.input ?? {}).length > 0;
  const hasOutput = activity.output !== null && activity.output !== undefined;
  const line = (
    <TraceLine status={running ? 'running' : failed ? 'error' : waiting || skipped ? 'pending' : undefined}>
      <TraceIcon>
        {running ? <LoaderCircle className="animate-spin" />
          : failed ? <CircleAlert />
            : waiting ? <ShieldCheck />
              : skipped ? <CircleMinus />
              : <Check />}
      </TraceIcon>
      <TraceTitle>{getToolTitle(activity)}</TraceTitle>
    </TraceLine>
  );

  if (!hasInput && !hasOutput) return line;

  return (
    <TraceCollapsible open={open ?? running} onOpenChange={setOpen}>
      <TraceCollapsibleTrigger>{line}</TraceCollapsibleTrigger>
      <TraceCollapsibleContent>
        {hasInput && (
          <CodeBlock size="sm">
            <CodeBlockHeader><CodeBlockTitle>Input</CodeBlockTitle></CodeBlockHeader>
            <CodeBlockContent wrap className="max-h-64">{formatValue(activity.input)}</CodeBlockContent>
          </CodeBlock>
        )}
        {hasOutput && (
          <CodeBlock size="sm" className="mt-2">
            <CodeBlockHeader><CodeBlockTitle>Result</CodeBlockTitle></CodeBlockHeader>
            <CodeBlockContent wrap className="max-h-64">{formatValue(activity.output)}</CodeBlockContent>
          </CodeBlock>
        )}
      </TraceCollapsibleContent>
    </TraceCollapsible>
  );
}
