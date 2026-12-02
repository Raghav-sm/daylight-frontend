'use client';

import type { ComponentProps } from 'react';
import { cn } from 'cn';
import { Button } from '@/components/ui/button';

type SuggestionsProps = ComponentProps<'div'>;

type SuggestionProps = {
  suggestion: string;
  onSelect: (suggestion: string) => void;
  disabled?: boolean;
};

export function Suggestions({ className, ...props }: SuggestionsProps) {
  return (
    <div
      role="group"
      aria-label="Suggested prompts"
      className={cn('flex gap-2 overflow-x-auto', className)}
      {...props}
    />
  );
}

export function Suggestion({ suggestion, onSelect, disabled = false }: SuggestionProps) {
  return (
    <Button
      type="button"
      variant="outline"
      size="sm"
      className="shrink-0"
      disabled={disabled}
      onClick={() => onSelect(suggestion)}
    >
      {suggestion}
    </Button>
  );
}
