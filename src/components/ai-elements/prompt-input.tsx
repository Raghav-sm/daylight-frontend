'use client';

import { ArrowUp, ChevronDown, LoaderCircle, X } from 'lucide-react';
import type { RefObject } from 'react';
import { Button } from '@/components/ui/button';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupTextarea,
} from '@/components/ui/input-group';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { CardDescription } from '@/components/ui/card';
import { ModelSelector } from '@/components/ai-elements/model-selector';
import type { ProjectSummary } from '@/features/projects/types';
import type { AssistantModelOption, ReasoningEffort } from '@/features/assistant/types';

type PromptInputProps = {
  active?: boolean;
  value: string;
  onChange: (value: string) => void;
  onSubmit: () => void;
  inputRef: RefObject<HTMLTextAreaElement | null>;
  projects: ProjectSummary[];
  projectId: string | null;
  onProjectChange: (id: string | null) => void;
  models: AssistantModelOption[];
  modelsLoading: boolean;
  modelId: string | null;
  onModelChange: (id: string) => void;
  effort: ReasoningEffort;
  onEffortChange: (effort: ReasoningEffort) => void;
  canSend: boolean;
  isSending: boolean;
};

export function PromptInput({
  active = false,
  value,
  onChange,
  onSubmit,
  inputRef,
  projects,
  projectId,
  onProjectChange,
  models,
  modelsLoading,
  modelId,
  onModelChange,
  effort,
  onEffortChange,
  canSend,
  isSending,
}: PromptInputProps) {
  const project = projects.find((item) => item.id === projectId);
  const menuSide = active ? 'top' : 'bottom';

  return (
    <form
      className="w-full"
      onSubmit={(event) => {
        event.preventDefault();
        if (value.trim() && canSend && !isSending) onSubmit();
      }}
    >
      <label htmlFor="daylight-prompt" className="sr-only">Ask Daylight</label>
      <InputGroup className="h-auto items-stretch">
        <InputGroupTextarea
          ref={inputRef}
          id="daylight-prompt"
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="Help me turn an idea into a plan…"
          maxLength={4000}
          className="min-h-24 max-h-72 px-3 py-3"
          disabled={isSending}
          onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              if (value.trim() && canSend && !isSending) onSubmit();
            }
          }}
        />

        <InputGroupAddon align="block-end" className="justify-between gap-2">
          <div className="flex min-w-0 items-center gap-1">
            <Popover>
              <PopoverTrigger asChild>
                <InputGroupButton size="sm" disabled={isSending} aria-label="Choose a goal for context">
                  <span className="max-w-36 truncate">{project?.name ?? 'Goal'}</span>
                  <ChevronDown aria-hidden="true" />
                </InputGroupButton>
              </PopoverTrigger>
              <PopoverContent align="start" side={menuSide} sideOffset={6} className="w-56">
                <p className="mb-1 px-2 text-xs font-medium">Choose a goal</p>
                <div className="max-h-48 space-y-0.5 overflow-y-auto">
                  {projects.map((item) => (
                    <Button
                      key={item.id}
                      type="button"
                      variant={item.id === projectId ? 'secondary' : 'ghost'}
                      size="sm"
                      className="h-7 w-full justify-start rounded-md text-xs"
                      disabled={isSending}
                      onClick={() => onProjectChange(item.id)}
                    >
                      <span className="truncate">{item.name}</span>
                    </Button>
                  ))}
                  {projects.length === 0 && (
                    <CardDescription className="px-2 py-1">
                      Your goals will appear here when available. You can still write a prompt.
                    </CardDescription>
                  )}
                </div>
              </PopoverContent>
            </Popover>
            {project && (
              <InputGroupButton
                size="icon-xs"
                aria-label="Remove goal context"
                disabled={isSending}
                onClick={() => onProjectChange(null)}
              >
                <X aria-hidden="true" />
              </InputGroupButton>
            )}
          </div>

          <div className="flex shrink-0 items-center gap-1">
            <ModelSelector
              models={models}
              modelsLoading={modelsLoading}
              modelId={modelId}
              onModelChange={onModelChange}
              effort={effort}
              onEffortChange={onEffortChange}
              disabled={isSending}
              side={menuSide}
            />
            <InputGroupButton
              type="submit"
              variant="default"
              size="icon-sm"
              aria-label={isSending ? 'Sending message' : 'Send message'}
              disabled={!value.trim() || !canSend || isSending}
            >
              {isSending ? <LoaderCircle aria-hidden="true" className="animate-spin" /> : <ArrowUp aria-hidden="true" />}
            </InputGroupButton>
          </div>
        </InputGroupAddon>
      </InputGroup>
    </form>
  );
}
