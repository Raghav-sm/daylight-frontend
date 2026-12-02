'use client';

import { Logo } from '@/components/layout/logo';
import { ChainOfThought } from '@/components/ai-elements/chain-of-thought';
import { Confirmation } from '@/components/ai-elements/confirmation';
import { Reasoning, type ReasoningProgress } from '@/components/ai-elements/reasoning';
import { Response } from '@/components/ai-elements/response';
import { Bubble, BubbleContent } from '@/components/ui/bubble';
import { Message, MessageContent, MessageHeader } from '@/components/ui/message';
import type {
  AssistantActionApproval,
  AssistantMessage,
  AssistantToolActivity,
} from '@/features/assistant/types';

export type PendingTurn = {
  id: string;
  role: 'user';
  content: string;
  projectName: string | null;
};

type ProposalForMessageProps = {
  approvals: AssistantActionApproval[];
  messageId: string;
  conversationId: string;
};

type UserMessageProps = {
  message: AssistantMessage | PendingTurn;
};

type AssistantMessageViewProps = {
  content: string;
  activities?: AssistantToolActivity[];
  reasoning?: ReasoningProgress | null;
  running?: boolean;
};

export function UserMessage(props: UserMessageProps) {
  const projectName = 'projectName' in props.message ? props.message.projectName : null;

  return (
    <Message align="end">
      <MessageContent>
        {projectName && <MessageHeader>Goal: {projectName}</MessageHeader>}
        <Bubble variant="secondary" align="end">
          <BubbleContent>
            <span>{props.message.content}</span>
          </BubbleContent>
        </Bubble>
      </MessageContent>
    </Message>
  );
}

export function AssistantMessageView(props: AssistantMessageViewProps) {
  const activities = props.activities ?? [];
  const running = props.running ?? false;

  return (
    <Message>
      <MessageContent>
        <MessageHeader><Logo variant="icon" size="inline" />Daylight</MessageHeader>
        {props.reasoning && <Reasoning progress={props.reasoning} />}
        <ChainOfThought activities={activities} running={running} />
        {props.content && <Response content={props.content} />}
      </MessageContent>
    </Message>
  );
}

export function ProposalForMessage(props: ProposalForMessageProps) {
  const approval = props.approvals.find((item) => item.proposalMessageId === props.messageId);
  return approval ? <Confirmation approval={approval} conversationId={props.conversationId} /> : null;
}
