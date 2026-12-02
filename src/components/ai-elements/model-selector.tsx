'use client';

import { ChevronDown } from 'lucide-react';
import { InputGroupButton } from '@/components/ui/input-group';
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuRadioGroup,
  DropdownMenuRadioItem,
  DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import { Skeleton } from '@/components/ui/skeleton';
import type { AssistantModelOption, ReasoningEffort } from '@/features/assistant/types';

const effortOptions: { value: ReasoningEffort; label: string }[] = [
  { value: 'low', label: 'Low' },
  { value: 'medium', label: 'Medium' },
  { value: 'high', label: 'High' },
];

type ModelSelectorProps = {
  models: AssistantModelOption[];
  modelsLoading: boolean;
  modelId: string | null;
  onModelChange: (id: string) => void;
  effort: ReasoningEffort;
  onEffortChange: (effort: ReasoningEffort) => void;
  disabled?: boolean;
  side?: 'top' | 'bottom';
};

export function ModelSelector({
  models,
  modelsLoading,
  modelId,
  onModelChange,
  effort,
  onEffortChange,
  disabled = false,
  side = 'top',
}: ModelSelectorProps) {
  const selectedModel = models.find((model) => model.id === modelId);
  const providers = [...new Set(models.map((model) => model.provider))];
  const effortLabel = effortOptions.find((option) => option.value === effort)?.label ?? 'Medium';

  return (
    <>
      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <InputGroupButton size="sm" disabled={modelsLoading || disabled} aria-label="Choose model">
            {modelsLoading ? <Skeleton className="h-3 w-20" /> : selectedModel?.label ?? 'Model unavailable'}
            <ChevronDown aria-hidden="true" />
          </InputGroupButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" side={side}>
          {models.length === 0 ? (
            <DropdownMenuGroup>
              <DropdownMenuLabel>Models</DropdownMenuLabel>
              <DropdownMenuItem disabled>Unavailable</DropdownMenuItem>
            </DropdownMenuGroup>
          ) : (
            <DropdownMenuRadioGroup value={modelId ?? ''} onValueChange={onModelChange}>
              {providers.map((provider) => (
                <DropdownMenuGroup key={provider}>
                  <DropdownMenuLabel>{provider}</DropdownMenuLabel>
                  {models.filter((model) => model.provider === provider).map((model) => (
                    <DropdownMenuRadioItem key={model.id} value={model.id} disabled={!model.available}>
                      {model.label}{!model.available && ' (unavailable)'}
                    </DropdownMenuRadioItem>
                  ))}
                </DropdownMenuGroup>
              ))}
            </DropdownMenuRadioGroup>
          )}
        </DropdownMenuContent>
      </DropdownMenu>

      <DropdownMenu>
        <DropdownMenuTrigger asChild>
          <InputGroupButton size="sm" disabled={!selectedModel?.available || disabled} aria-label="Choose reasoning effort">
            {effortLabel}
            <ChevronDown aria-hidden="true" />
          </InputGroupButton>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="start" side={side}>
          <DropdownMenuRadioGroup
            value={effort}
            onValueChange={(value) => onEffortChange(value as ReasoningEffort)}
          >
            {effortOptions.map((option) => (
              <DropdownMenuRadioItem
                key={option.value}
                value={option.value}
                disabled={!selectedModel?.supportedEfforts.includes(option.value)}
              >
                {option.label}
              </DropdownMenuRadioItem>
            ))}
          </DropdownMenuRadioGroup>
        </DropdownMenuContent>
      </DropdownMenu>
    </>
  );
}
