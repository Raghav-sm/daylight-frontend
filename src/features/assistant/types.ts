export type ReasoningEffort = 'low' | 'medium' | 'high';

export type AssistantModelOption = {
  id: string;
  label: string;
  provider: string;
  available: boolean;
  supportedEfforts: ReasoningEffort[];
  unavailableReason: string | null;
};

export type AssistantModelCatalog = {
  models: AssistantModelOption[];
  defaultModelId: string | null;
  chatEnabled: boolean;
  statusMessage: string | null;
};

export type AssistantMessage = {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  projectId: string | null;
  projectName: string | null;
  modelId: string | null;
  effort: ReasoningEffort | null;
  activities: AssistantToolActivity[];
  createdAt: string;
};

export type AssistantToolActivityStatus =
  | 'running'
  | 'completed'
  | 'failed'
  | 'awaiting_approval'
  | 'skipped'
  | 'cancelled'
  | 'expired'
  | 'stale';

export type AssistantToolActivity = {
  id: string;
  toolName: string;
  title: string;
  status: AssistantToolActivityStatus;
  input: Record<string, unknown>;
  output: unknown | null;
};

export type AssistantStreamEvent =
  | { type: 'reasoning'; status: 'running'; title: string }
  | {
      type: 'reasoning';
      status: 'completed';
      title: string;
      summary: string;
      durationMs: number;
    }
  | { type: 'activity'; activity: AssistantToolActivity }
  | { type: 'turn.completed'; conversation: AssistantConversation }
  | { type: 'turn.failed'; message: string };

export type AssistantConversationSummary = {
  id: string;
  title: string;
  modelId: string;
  effort: ReasoningEffort;
  createdAt: string;
  updatedAt: string;
};

export type AssistantConversation = AssistantConversationSummary & {
  messages: AssistantMessage[];
  approvals: AssistantActionApproval[];
};

export type AssistantApprovalPreview = {
  title: string;
  fields: { label: string; value: string }[];
  consequences: string[];
  destructive: boolean;
};

export type AssistantActionApproval = {
  id: string;
  proposalMessageId: string;
  status: 'pending' | 'applied' | 'cancelled' | 'expired' | 'stale';
  expiresAt: string;
  preview: AssistantApprovalPreview;
};

export type AssistantApprovalDecision = 'approve' | 'cancel';

export type AssistantChatInput = {
  message: string;
  conversationId: string | null;
  modelId: string;
  effort: ReasoningEffort;
  projectId: string | null;
};

export type AssistantChatStreamInput = AssistantChatInput & {
  onEvent: (event: AssistantStreamEvent) => void;
  signal?: AbortSignal;
};
