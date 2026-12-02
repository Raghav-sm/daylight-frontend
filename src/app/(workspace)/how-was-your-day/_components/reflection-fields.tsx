'use client';

import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import type { ReflectionDocument } from '@/features/reflections/types';

export function ReflectionFields({ value, onChange, readOnly = false }: {
  value: ReflectionDocument;
  onChange: (value: ReflectionDocument) => void;
  readOnly?: boolean;
}) {
  function update<K extends 'word' | 'paragraph' | 'person'>(key: K, fieldValue: ReflectionDocument[K]) {
    onChange({ ...value, [key]: fieldValue });
  }

  return (
    <div className="space-y-6" aria-label="Your reflection">
      <div className="grid gap-3">
        {readOnly ? (
          <p className="text-sm font-medium">One word for today</p>
        ) : (
          <label className="text-sm font-medium" htmlFor="day-word">One word for today</label>
        )}
        {readOnly ? (
          <p className="flex min-h-10 items-center rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm">
            {value.word || <span className="text-muted-foreground">No word added</span>}
          </p>
        ) : (
          <Input
            id="day-word"
            maxLength={48}
            value={value.word}
            onChange={(event) => update('word', event.target.value)}
            placeholder="A word that fits today"
            className="h-10 px-3 py-2"
          />
        )}
      </div>

      <div className="grid gap-3">
        {readOnly ? (
          <p className="text-sm font-medium">Tell me about your day</p>
        ) : (
          <label className="text-sm font-medium" htmlFor="day-paragraph">Tell me about your day</label>
        )}
        {readOnly ? (
          <p className="min-h-40 whitespace-pre-wrap rounded-lg border border-border bg-muted/30 px-3 py-2.5 text-sm leading-relaxed">
            {value.paragraph || <span className="text-muted-foreground">No reflection written</span>}
          </p>
        ) : (
          <Textarea
            id="day-paragraph"
            value={value.paragraph}
            onChange={(event) => update('paragraph', event.target.value)}
            placeholder="What stands out when you look back?"
            maxLength={4000}
            className="min-h-40 resize-y bg-transparent px-3 py-2.5 text-sm leading-relaxed dark:bg-input/30"
          />
        )}
      </div>

      <div className="grid gap-3">
        {readOnly ? (
          <p className="text-sm font-medium">One person to remember or thank</p>
        ) : (
          <label className="text-sm font-medium" htmlFor="day-person">One person to remember or thank</label>
        )}
        {readOnly ? (
          <p className="flex min-h-10 items-center rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm">
            {value.person || <span className="text-muted-foreground">No one added</span>}
          </p>
        ) : (
          <Input
            id="day-person"
            maxLength={120}
            value={value.person}
            onChange={(event) => update('person', event.target.value)}
            placeholder="A name, if someone comes to mind"
            className="h-10 px-3 py-2"
          />
        )}
      </div>
    </div>
  );
}
