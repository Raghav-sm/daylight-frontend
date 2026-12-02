import { ApiError, request, streamRequest } from '@/lib/api-client';
import type {
  AssistantChatStreamInput,
  AssistantApprovalDecision,
  AssistantConversation,
  AssistantConversationSummary,
  AssistantModelCatalog,
  AssistantStreamEvent,
} from '@/features/assistant/types';

export const assistantApi = {
  getModelCatalog(signal?: AbortSignal) {
    return request<AssistantModelCatalog>('/assistant/models', { signal });
  },
  getConversations(signal?: AbortSignal) {
    return request<AssistantConversationSummary[]>('/assistant/conversations', { signal });
  },
  getConversation(id: string, signal?: AbortSignal) {
    return request<AssistantConversation>(`/assistant/conversations/${id}`, { signal });
  },
  async sendMessage(input: AssistantChatStreamInput): Promise<AssistantConversation> {
    let conversation: AssistantConversation | null = null;
    let failureMessage: string | null = null;
    await streamRequest<AssistantStreamEvent>('/assistant/chat', {
      method: 'POST',
      body: {
        message: input.message,
        conversationId: input.conversationId,
        modelId: input.modelId,
        effort: input.effort,
        projectId: input.projectId,
      },
      signal: input.signal,
    }, (event) => {
      input.onEvent(event);
      if (event.type === 'turn.failed') {
        failureMessage = event.message;
      }
      if (event.type === 'turn.completed') {
        conversation = event.conversation;
      }
    });

    if (failureMessage) {
      throw new ApiError(failureMessage, 502);
    }
    if (!conversation) {
      throw new ApiError('The assistant stream ended before the reply was saved. Please try again.', 502);
    }
    return conversation;
  },
  decideApproval(conversationId: string, approvalId: string, decision: AssistantApprovalDecision) {
    return request<AssistantConversation>(
      `/assistant/conversations/${encodeURIComponent(conversationId)}/approvals/${encodeURIComponent(approvalId)}/decision`,
      { method: 'POST', body: { decision } },
    );
  },
};
