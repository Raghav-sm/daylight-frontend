'use client';

import { MessageSquare } from 'lucide-react';
import { cva } from 'class-variance-authority';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { ScrollArea } from '@/components/ui/scroll-area';
import { Badge } from '@/components/ui/badge';
import { CardDescription } from '@/components/ui/card';
import type { AssistantConversationSummary } from '@/features/assistant/types';

const historyFooterVariants = cva('border-t border-border px-4 py-3');

type ConversationHistoryProps = {
  conversations: AssistantConversationSummary[];
  activeId: string | null;
  onSelect: (id: string) => void;
  isLoading: boolean;
  hasError: boolean;
};

export function ConversationHistory({ conversations, activeId, onSelect, isLoading, hasError }: ConversationHistoryProps) {
  return (
    <div className="flex min-h-0 flex-1 flex-col" aria-label="Conversation history">
      <ScrollArea className="min-h-0 flex-1">
        <nav aria-label="Previous chats" className="space-y-1 px-2 py-3">
          {isLoading && <div aria-label="Loading conversations" aria-busy="true" className="space-y-2 px-2 py-3">{[0, 1, 2, 3, 4].map((item) => <div key={item} className="flex h-9 items-center gap-3 rounded-md px-2"><Skeleton className="size-4 shrink-0" /><Skeleton className="h-3 flex-1" /></div>)}</div>}
          {hasError && <Badge role="alert" variant="destructive">Conversation history could not be loaded.</Badge>}
          {!isLoading && !hasError && conversations.length === 0 && (
            <CardDescription className="px-2 py-3">Your conversations will appear here after you send a message.</CardDescription>
          )}
          {conversations.map((conversation) => (
            <Button
              key={conversation.id}
              type="button"
              variant="ghost"
              aria-current={activeId === conversation.id ? 'page' : undefined}
              onClick={() => onSelect(conversation.id)}
            >
              <MessageSquare aria-hidden="true" className="size-4 shrink-0" />
              <span className="min-w-0 truncate">{conversation.title}</span>
            </Button>
          ))}
        </nav>
      </ScrollArea>
      <CardDescription className={historyFooterVariants()}>Saved to your Daylight account</CardDescription>
    </div>
  );
}
