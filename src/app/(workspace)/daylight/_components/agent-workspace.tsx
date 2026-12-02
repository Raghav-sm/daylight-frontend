'use client';

import { useEffect, useRef, useState } from 'react';
import { History, Plus } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { CardDescription } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { Logo } from '@/components/layout/logo';
import { useProjects } from '@/features/projects/data';
import {
  useAssistantConversation,
  useAssistantConversations,
  useAssistantModelCatalog,
  useSendAssistantMessage,
} from '@/features/assistant/data';
import type {
  AssistantConversation,
  AssistantModelCatalog,
  AssistantStreamEvent,
  AssistantToolActivity,
  ReasoningEffort,
} from '@/features/assistant/types';
import { Sheet, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet';
import { AgentTemplates } from './agent-templates';
import { AssistantMessageView, type PendingTurn, ProposalForMessage, UserMessage } from './chat-messages';
import { ConversationHistory } from './conversation-history';
import { PromptInput } from '@/components/ai-elements/prompt-input';
import type { ReasoningProgress } from '@/components/ai-elements/reasoning';
import { Suggestion, Suggestions } from '@/components/ai-elements/suggestion';
import { Message, MessageContent, MessageHeader } from '@/components/ui/message';
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from '@/components/ui/message-scroller';

const suggestions = [
  'Help me plan my day',
  'Break a goal into steps',
  'Prepare a launch checklist',
];

function getMessageError(error: unknown) {
  return error instanceof Error ? error.message : 'The message could not be sent. Please try again.';
}

function pickSupportedEffort(
  supportedEfforts: ReasoningEffort[],
  preferred: ReasoningEffort,
): ReasoningEffort {
  if (supportedEfforts.includes(preferred)) return preferred;
  if (supportedEfforts.includes('medium')) return 'medium';
  return supportedEfforts[0] ?? 'medium';
}

function resolveModelSelection(
  catalog: AssistantModelCatalog | undefined,
  conversation: AssistantConversation | undefined,
  modelOverride: string | null,
  effortOverride: ReasoningEffort | null,
) {
  const catalogModels = catalog?.models ?? [];
  const availableModels = catalogModels.filter((model) => model.available);

  const preferredModelId = modelOverride ?? conversation?.modelId ?? catalog?.defaultModelId ?? null;
  const selectedModel = availableModels.find((model) => model.id === preferredModelId)
    ?? availableModels.find((model) => model.id === catalog?.defaultModelId)
    ?? availableModels[0]
    ?? catalogModels.find((model) => model.id === catalog?.defaultModelId)
    ?? catalogModels[0];

  const modelId = selectedModel?.id ?? null;
  const preferredEffort = effortOverride ?? conversation?.effort ?? 'medium';
  const effort = selectedModel
    ? pickSupportedEffort(selectedModel.supportedEfforts, preferredEffort)
    : preferredEffort;

  const canSend = Boolean(
    catalog?.chatEnabled
    && selectedModel?.available
    && selectedModel.supportedEfforts.includes(effort),
  );

  return { catalogModels, availableModels, modelId, effort, canSend };
}

export function AgentWorkspace() {
  // 1. UI state
  const [draft, setDraft] = useState('');
  const [projectId, setProjectId] = useState<string | null>(null);
  const [activeId, setActiveId] = useState<string | null>(null);
  const [historyOpen, setHistoryOpen] = useState(false);
  const [sendError, setSendError] = useState<string | null>(null);
  const [modelOverride, setModelOverride] = useState<string | null>(null);
  const [effortOverride, setEffortOverride] = useState<ReasoningEffort | null>(null);

  // 2. Live streaming state (cleared once a turn finishes)
  const [pendingTurn, setPendingTurn] = useState<PendingTurn | null>(null);
  const [liveReasoning, setLiveReasoning] = useState<ReasoningProgress | null>(null);
  const [liveActivities, setLiveActivities] = useState<AssistantToolActivity[]>([]);

  // 3. Refs (DOM focus + aborting in-flight streams on unmount)
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const streamControllerRef = useRef<AbortController | null>(null);

  // 4. Server data & mutations
  const { data: projects = [] } = useProjects();
  const modelCatalogQuery = useAssistantModelCatalog();
  const conversationsQuery = useAssistantConversations();
  const activeConversationQuery = useAssistantConversation(activeId);
  const sendMessageMutation = useSendAssistantMessage();

  // 5. Derived values for rendering
  const activeConversation = activeId ? activeConversationQuery.data : undefined;
  const messages = activeConversation?.messages ?? [];
  const approvals = activeConversation?.approvals ?? [];
  const historyMessages = pendingTurn ? [...messages, pendingTurn] : messages;
  const hasConversation = Boolean(activeId || pendingTurn);
  const hasPendingApproval = approvals.some((approval) => approval.status === 'pending');
  const isSending = sendMessageMutation.isPending;

  const { catalogModels, availableModels, modelId, effort, canSend } = resolveModelSelection(
    modelCatalogQuery.data,
    activeConversation,
    modelOverride,
    effortOverride,
  );

  useEffect(() => {
    return () => streamControllerRef.current?.abort();
  }, []);

  function choosePrompt(prompt: string) {
    setDraft(prompt);
    inputRef.current?.focus();
  }

  function receiveStreamEvent(event: AssistantStreamEvent) {
    if (event.type === 'reasoning') {
      setLiveReasoning(event);
      return;
    }
    if (event.type === 'activity') {
      setLiveActivities((current) => {
        const index = current.findIndex((activity) => activity.id === event.activity.id);
        if (index < 0) return [...current, event.activity];
        const next = [...current];
        next[index] = event.activity;
        return next;
      });
    }
  }

  async function sendMessage(messageOverride?: string) {
    const text = (messageOverride ?? draft).trim();
    if (!text || !canSend || isSending || !modelId) return;
    const selectedProjectName = projects.find((project) => project.id === projectId)?.name ?? null;
    const pendingId = crypto.randomUUID();
    const controller = new AbortController();
    streamControllerRef.current = controller;
    setPendingTurn({ id: pendingId, role: 'user', content: text, projectName: selectedProjectName });
    setSendError(null);
    setDraft('');
    setLiveReasoning({ status: 'running', title: 'Thinking' });
    setLiveActivities([]);

    try {
      const conversation = await sendMessageMutation.mutateAsync({
        message: text,
        conversationId: activeId,
        modelId,
        effort,
        projectId,
        signal: controller.signal,
        onEvent: receiveStreamEvent,
      });
      setActiveId(conversation.id);
      setPendingTurn(null);
      setProjectId(null);
      setLiveReasoning(null);
      setLiveActivities([]);
      window.setTimeout(() => inputRef.current?.focus(), 0);
    } catch (error) {
      if (controller.signal.aborted) return;
      setPendingTurn(null);
      setDraft(text);
      setSendError(getMessageError(error));
      setLiveReasoning(null);
      setLiveActivities([]);
      window.setTimeout(() => inputRef.current?.focus(), 0);
    } finally {
      if (streamControllerRef.current === controller) streamControllerRef.current = null;
    }
  }

  function newConversation() {
    setActiveId(null);
    setPendingTurn(null);
    setDraft('');
    setProjectId(null);
    setModelOverride(null);
    setEffortOverride(null);
    setSendError(null);
    setLiveReasoning(null);
    setLiveActivities([]);
    setHistoryOpen(false);
    inputRef.current?.focus();
  }

  function selectConversation(id: string) {
    setActiveId(id);
    setPendingTurn(null);
    setDraft('');
    setProjectId(null);
    setModelOverride(null);
    setEffortOverride(null);
    setSendError(null);
    setLiveReasoning(null);
    setLiveActivities([]);
    setHistoryOpen(false);
  }

  function changeModel(id: string) {
    const nextModel = availableModels.find((model) => model.id === id);
    setModelOverride(id);
    setEffortOverride(nextModel ? pickSupportedEffort(nextModel.supportedEfforts, effort) : 'medium');
  }

  return (
    <MessageScrollerProvider autoScroll>
      <div className="relative isolate h-[calc(100svh-6.5rem)] min-h-[28rem] w-full">
        <div className="mx-auto h-full w-full max-w-6xl">
          <div className="flex h-full min-h-0 min-w-0 flex-col">
            <div className="flex min-h-10 items-center gap-4">
              {activeConversation && <p className="min-w-0 truncate text-sm font-medium">{activeConversation.title}</p>}
              <div className="ml-auto flex shrink-0 items-center gap-1 sm:gap-2">
                <Button type="button" variant="ghost" size="sm" disabled={isSending} onClick={newConversation}><Plus aria-hidden="true" />New conversation</Button>
                <Button type="button" variant="ghost" size="sm" disabled={isSending} onClick={() => setHistoryOpen(true)}><History aria-hidden="true" />View history</Button>
              </div>
            </div>

            {!hasConversation ? (
              <div className="min-h-0 flex-1 overflow-y-auto py-2">
                <div className="mx-auto mb-6 max-w-2xl text-center">
                  <span className="mx-auto flex items-center justify-center"><Logo size="hero" /></span>
                  <MessageHeader className="mb-2 mt-2 justify-center text-xs">Daylight assistant</MessageHeader>
                  <h1 className="font-sans text-3xl leading-tight tracking-tight sm:text-[34px]">What would you like to get done?</h1>
                  <CardDescription className="mx-auto mt-2 max-w-lg leading-relaxed">A starting point for your next idea, a plan for your goal,<br className="hidden sm:block" /> or a little clarity on what comes next.</CardDescription>
                </div>
                <div className="mx-auto w-full max-w-3xl">
                  <Suggestions className="mb-3 justify-center">
                    {suggestions.map((suggestion) => (
                      <Suggestion
                        key={suggestion}
                        suggestion={suggestion}
                        disabled={!canSend || isSending}
                        onSelect={(prompt) => void sendMessage(prompt)}
                      />
                    ))}
                  </Suggestions>
                  <PromptInput value={draft} onChange={setDraft} onSubmit={sendMessage} inputRef={inputRef} projects={projects} projectId={projectId} onProjectChange={setProjectId} models={catalogModels} modelsLoading={modelCatalogQuery.isLoading} modelId={modelId} onModelChange={changeModel} effort={effort} onEffortChange={setEffortOverride} canSend={canSend} isSending={isSending} />
                  {modelCatalogQuery.isError && (
                    <Badge role="status" variant="outline" className="mx-auto mt-3">Model options could not be loaded. Refresh to try again.</Badge>
                  )}
                  {sendError && <Badge role="alert" variant="destructive" className="mt-3">{sendError}</Badge>}
                </div>
                <AgentTemplates onSelect={choosePrompt} />
              </div>
            ) : (
              <div className="flex min-h-0 flex-1 flex-col">
                <MessageScroller aria-label="Conversation" className="h-0 min-h-0 flex-1">
                  <MessageScrollerViewport>
                    <MessageScrollerContent
                      role="log"
                      aria-live="polite"
                      aria-relevant="additions"
                      className="mx-auto w-full max-w-3xl gap-5 py-6"
                    >
                      {activeId && activeConversationQuery.isLoading && (
                        <MessageScrollerItem messageId="loading-conversation" aria-busy="true" className="space-y-6 py-8">
                          <Message align="end"><MessageContent><Skeleton className="h-12 w-64 max-w-full" /></MessageContent></Message>
                          <Message><MessageContent className="w-full"><Skeleton className="h-4 w-40" /><Skeleton className="h-4 w-full" /><Skeleton className="h-4 w-4/5" /><Skeleton className="h-4 w-2/3" /></MessageContent></Message>
                          <Message align="end"><MessageContent><Skeleton className="h-10 w-56 max-w-full" /></MessageContent></Message>
                        </MessageScrollerItem>
                      )}
                      {activeId && activeConversationQuery.isError && (
                        <MessageScrollerItem messageId="conversation-load-error">
                          <Badge role="alert" variant="destructive">This conversation could not be loaded.</Badge>
                        </MessageScrollerItem>
                      )}
                      {historyMessages.map((message) => (
                        <MessageScrollerItem
                          key={message.id}
                          messageId={message.id}
                          scrollAnchor={message.role === 'user'}
                          className="space-y-4"
                        >
                          {message.role === 'user'
                            ? <UserMessage message={message} />
                            : (
                              <>
                                <AssistantMessageView content={message.content} activities={message.activities} />
                                {activeId && <ProposalForMessage approvals={approvals} messageId={message.id} conversationId={activeId} />}
                              </>
                            )}
                        </MessageScrollerItem>
                      ))}
                      {isSending && (
                        <MessageScrollerItem messageId={`pending-assistant-${pendingTurn?.id ?? 'turn'}`}>
                          <AssistantMessageView
                            content=""
                            activities={liveActivities}
                            reasoning={liveReasoning}
                            running
                          />
                        </MessageScrollerItem>
                      )}
                      {sendError && (
                        <MessageScrollerItem messageId="send-error">
                          <Badge role="alert" variant="destructive">{sendError} Your message is back in the composer so you can retry.</Badge>
                        </MessageScrollerItem>
                      )}
                    </MessageScrollerContent>
                  </MessageScrollerViewport>
                  <MessageScrollerButton />
                </MessageScroller>
                <div className="shrink-0 pt-2 pb-1">
                  <div className="mx-auto w-full max-w-3xl">
                    {hasPendingApproval && <p className="mb-2 text-center text-sm text-muted-foreground">Confirm or cancel the action above before continuing this conversation.</p>}
                    <PromptInput active value={draft} onChange={setDraft} onSubmit={sendMessage} inputRef={inputRef} projects={projects} projectId={projectId} onProjectChange={setProjectId} models={catalogModels} modelsLoading={modelCatalogQuery.isLoading} modelId={modelId} onModelChange={changeModel} effort={effort} onEffortChange={setEffortOverride} canSend={canSend && !hasPendingApproval} isSending={isSending} />
                    {modelCatalogQuery.isError && (
                      <Badge role="status" variant="outline" className="mt-2">Model options could not be loaded. Refresh to try again.</Badge>
                    )}
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
        <Sheet open={historyOpen} onOpenChange={setHistoryOpen}>
          <SheetContent side="right" className="gap-0 p-0">
            <SheetHeader className="pr-12">
              <SheetTitle>Conversation history</SheetTitle>
              <SheetDescription>Open a saved conversation from your Daylight account.</SheetDescription>
            </SheetHeader>
            <ConversationHistory conversations={conversationsQuery.data ?? []} activeId={activeId} onSelect={selectConversation} isLoading={conversationsQuery.isLoading} hasError={conversationsQuery.isError} />
          </SheetContent>
        </Sheet>
      </div>
    </MessageScrollerProvider>
  );
}
