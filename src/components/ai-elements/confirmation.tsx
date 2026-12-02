'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import {
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemHeader,
  ItemTitle,
} from '@/components/ui/item';
import { useDecideAssistantApproval } from '@/features/assistant/data';
import type { AssistantActionApproval, AssistantApprovalDecision } from '@/features/assistant/types';

export function Confirmation({
  approval,
  conversationId,
}: {
  approval: AssistantActionApproval;
  conversationId: string;
}) {
  const decide = useDecideAssistantApproval();
  const [error, setError] = useState<string | null>(null);
  const pending = approval.status === 'pending';

  async function submit(decision: AssistantApprovalDecision) {
    setError(null);
    try {
      await decide.mutateAsync({ conversationId, approvalId: approval.id, decision });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : 'Could not update this approval. Try again.');
    }
  }

  const statusMessage = {
    applied: 'Completed',
    cancelled: 'Cancelled. No changes were made.',
    expired: 'Expired. Ask Daylight to prepare this action again.',
    stale: 'This preview is out of date. Ask Daylight to prepare it again.',
    pending: 'Review the details before confirming.',
  }[approval.status];

  return (
    <Item variant="outline" className="mt-4 max-w-xl flex-col items-stretch">
      <ItemHeader>
        <ItemContent>
          <ItemTitle>{approval.preview.title}</ItemTitle>
          <ItemDescription>{statusMessage}</ItemDescription>
        </ItemContent>
      </ItemHeader>
      <ItemContent className="mt-2 gap-3">
        <dl className="grid gap-2">
          {approval.preview.fields.map((field) => (
            <div key={field.label} className="grid grid-cols-[minmax(7rem,auto)_1fr] gap-3 text-sm">
              <dt><ItemDescription>{field.label}</ItemDescription></dt>
              <dd className="break-words font-medium">{field.value}</dd>
            </div>
          ))}
        </dl>
        {approval.preview.consequences.length > 0 && (
          <ul className="list-disc space-y-1 pl-5 text-sm">
            {approval.preview.consequences.map((consequence) => <li key={consequence}><ItemDescription>{consequence}</ItemDescription></li>)}
          </ul>
        )}
        {error && <Badge role="alert" variant="destructive">{error}</Badge>}
        {pending && (
          <ItemActions className="ml-auto">
            <Button
              type="button"
              variant="secondary"
              disabled={decide.isPending}
              onClick={() => void submit('cancel')}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant={approval.preview.destructive ? 'destructive' : 'default'}
              disabled={decide.isPending}
              onClick={() => void submit('approve')}
            >
              {decide.isPending ? 'Applying…' : 'Confirm'}
            </Button>
          </ItemActions>
        )}
      </ItemContent>
    </Item>
  );
}
