'use client';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { assistantApi } from '@/features/assistant/api';
import type { AssistantApprovalDecision, AssistantChatStreamInput } from '@/features/assistant/types';
import { projectKeys } from '@/features/projects/data';
import { planKeys } from '@/features/plan/data';

export const assistantKeys = {
  modelCatalog: () => ['assistant', 'model-catalog'] as const,
  conversations: () => ['assistant', 'conversations'] as const,
  conversation: (id: string) => ['assistant', 'conversation', id] as const,
};

export function useAssistantModelCatalog() {
  return useQuery({
    queryKey: assistantKeys.modelCatalog(),
    queryFn: ({ signal }) => assistantApi.getModelCatalog(signal),
    staleTime: 60_000,
    retry: false,
  });
}

export function useAssistantConversations() {
  return useQuery({
    queryKey: assistantKeys.conversations(),
    queryFn: ({ signal }) => assistantApi.getConversations(signal),
    staleTime: 15_000,
    retry: false,
  });
}

export function useAssistantConversation(id: string | null) {
  return useQuery({
    queryKey: assistantKeys.conversation(id ?? ''),
    queryFn: ({ signal }) => assistantApi.getConversation(id!, signal),
    enabled: Boolean(id),
    staleTime: 15_000,
    retry: false,
  });
}

export function useSendAssistantMessage() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: AssistantChatStreamInput) => assistantApi.sendMessage(input),
    onSuccess: (conversation) => {
      updateConversationCache(queryClient, conversation);
      if (!conversation.approvals.some((approval) => approval.status === 'pending')) {
        invalidateDaylightData(queryClient);
      }
    },
  });
}

export function useDecideAssistantApproval() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (input: { conversationId: string; approvalId: string; decision: AssistantApprovalDecision }) =>
      assistantApi.decideApproval(input.conversationId, input.approvalId, input.decision),
    retry: false,
    onSuccess: (conversation) => {
      updateConversationCache(queryClient, conversation);
      invalidateDaylightData(queryClient);
    },
    onError: async (_error, input) => {
      await queryClient.invalidateQueries({ queryKey: assistantKeys.conversation(input.conversationId) });
    },
  });
}

function updateConversationCache(
  queryClient: ReturnType<typeof useQueryClient>,
  conversation: Awaited<ReturnType<typeof assistantApi.getConversation>>,
) {
  queryClient.setQueryData(assistantKeys.conversation(conversation.id), conversation);
  queryClient.setQueryData(
    assistantKeys.conversations(),
    (current: Awaited<ReturnType<typeof assistantApi.getConversations>> | undefined) => {
      const summaries = current ?? [];
      const summary = {
        id: conversation.id,
        title: conversation.title,
        modelId: conversation.modelId,
        effort: conversation.effort,
        createdAt: conversation.createdAt,
        updatedAt: conversation.updatedAt,
      };
      return [summary, ...summaries.filter((item) => item.id !== conversation.id)];
    },
  );
}

function invalidateDaylightData(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: projectKeys.list() });
  void queryClient.invalidateQueries({ queryKey: ['projects'], exact: false });
  void queryClient.invalidateQueries({ queryKey: ['tasks'], exact: false });
  void queryClient.invalidateQueries({ queryKey: planKeys.all });
}
