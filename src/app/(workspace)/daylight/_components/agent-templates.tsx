'use client';

import { useState } from 'react';
import { CalendarDays, CheckCheck, Layers3, ListTodo, type LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';

type Template = {
  title: string;
  description: string;
  category: 'Planning' | 'Steps' | 'Review';
  icon: LucideIcon;
  prompt: string;
};

const templates: Template[] = [
  { title: 'Make a plan for today', description: 'Choose what matters. Find your first step.', category: 'Planning', icon: CalendarDays, prompt: 'Help me plan today. Ask about my priorities and available time, then suggest a focused list of steps.' },
  { title: 'Break down an idea', description: 'From a big idea to a few doable steps.', category: 'Steps', icon: Layers3, prompt: 'Help me break a big goal into actionable steps. First, ask what I want to accomplish.' },
  { title: 'Prepare a launch', description: 'A clear checklist, from now to launch day.', category: 'Planning', icon: ListTodo, prompt: 'Help me prepare a launch checklist. Ask about the goal, target date, and what still needs to happen.' },
  { title: 'Reflect on the week', description: 'What moved forward. What comes next.', category: 'Review', icon: CheckCheck, prompt: 'Help me review my week. Ask what I finished, what is blocked, and what I should focus on next.' },
];

export function AgentTemplates({ onSelect }: { onSelect: (prompt: string) => void }) {
  const [category, setCategory] = useState('All');
  const visibleTemplates = category === 'All' ? templates : templates.filter((item) => item.category === category);

  return (
    <section aria-labelledby="agent-templates-title" className="mx-auto mt-7 max-w-5xl">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 id="agent-templates-title" className="font-sans text-base font-medium">A place to start</h2>
        </div>
        <div role="group" aria-label="Filter suggestions" className="flex flex-wrap gap-1">
          {['All', 'Planning', 'Steps', 'Review'].map((item) => (
            <Button key={item} type="button" size="xs" variant={category === item ? 'secondary' : 'ghost'} aria-pressed={category === item} onClick={() => setCategory(item)}>{item}</Button>
          ))}
        </div>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {visibleTemplates.map(({ title, description, category: templateCategory, icon: Icon, prompt }) => (
          <Button
            key={title}
            type="button"
            variant="outline"
            className="h-auto min-h-36 w-full flex-col items-stretch justify-start whitespace-normal p-4 text-left"
            onClick={() => onSelect(prompt)}
          >
            <span className="flex w-full items-center gap-2 text-muted-foreground">
              <Icon aria-hidden="true" className="size-4 shrink-0" />
              <Badge variant="secondary">{templateCategory}</Badge>
            </span>
            <span className="mt-3 w-full font-medium">{title}</span>
            <span className="w-full text-xs leading-relaxed text-muted-foreground">{description}</span>
          </Button>
        ))}
      </div>
    </section>
  );
}
