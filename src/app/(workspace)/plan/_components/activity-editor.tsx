'use client';

import { useEffect, useRef, useState, type FormEvent } from 'react';
import { Plus, X } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Switch } from '@/components/ui/switch';
import { Textarea } from '@/components/ui/textarea';
import { Skeleton } from '@/components/ui/skeleton';
import { useProjects } from '@/features/projects/data';
import { useProjectTasks } from '@/features/tasks/data';
import type { PlanActivity, PlanActivityCreate } from '@/features/plan/types';
import { minuteFromTime, timeFromMinute } from '@/lib/date-time';
import { ApiError } from '@/lib/api-client';

export type ActivityDraft = Omit<PlanActivityCreate, 'date' | 'timeZone'>;

export function ActivityEditor({
  date,
  initialStart,
  initialActivity,
  onSave,
  onCancel,
  onReload,
}: {
  date: string;
  initialStart: number;
  initialActivity?: PlanActivity;
  onSave: (draft: ActivityDraft, existing?: PlanActivity) => Promise<void>;
  onCancel: () => void;
  onReload?: () => void;
}) {
  const [title, setTitle] = useState(initialActivity?.title ?? '');
  const [start, setStart] = useState(timeFromMinute(initialActivity?.startMinute ?? initialStart));
  const [end, setEnd] = useState(timeFromMinute(initialActivity?.endMinute ?? Math.min(initialStart + 60, 1439)));
  const [note, setNote] = useState(initialActivity?.note ?? '');
  const [noteOpen, setNoteOpen] = useState(Boolean(initialActivity?.note));
  const [linkEnabled, setLinkEnabled] = useState(Boolean(initialActivity?.link));
  const [goalId, setGoalId] = useState(initialActivity?.link?.projectId ?? '');
  const [stepId, setStepId] = useState(initialActivity?.link?.taskId ?? '');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [conflict, setConflict] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const goals = useProjects();
  const steps = useProjectTasks(goalId || undefined);

  useEffect(() => {
    formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  }, []);

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const startMinute = minuteFromTime(start);
    const endMinute = minuteFromTime(end);
    if (!title.trim()) return setError('Add a name for this activity.');
    if (endMinute <= startMinute) return setError('End time must be after start time.');
    if (linkEnabled && (!goalId || !stepId)) return setError('Choose a goal and a step, or turn off Link to Step.');
    setError('');
    setConflict(false);
    setSaving(true);
    void onSave({
      title: title.trim(), startMinute, endMinute, note: note.trim(),
      link: linkEnabled ? { projectId: goalId, taskId: stepId } : null,
    }, initialActivity).catch((saveError: unknown) => {
      setError(saveError instanceof Error ? saveError.message : 'Could not save this activity. Please try again.');
      setConflict(saveError instanceof ApiError && saveError.status === 409);
    }).finally(() => setSaving(false));
  }

  return (
    <form ref={formRef} onSubmit={save} className="animate-in fade-in slide-in-from-top-1 rounded-lg border border-ring/40 bg-background p-4 shadow-sm duration-200" aria-label={initialActivity ? 'Edit activity' : 'Add activity'}>
      <div className="mb-3 flex items-center justify-between gap-3">
        <div>
          <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{initialActivity ? 'Edit activity' : 'New activity'}</p>
          <p className="mt-0.5 text-sm font-medium">{date}</p>
        </div>
        <Button type="button" variant="ghost" size="icon-sm" aria-label="Close editor" disabled={saving} onClick={onCancel}><X /></Button>
      </div>
      <div className="grid gap-3 md:grid-cols-[minmax(14rem,1.5fr)_1fr_1fr]">
        <label className="space-y-1.5 text-sm font-medium">Activity
          <Input autoFocus maxLength={90} value={title} onChange={(event) => setTitle(event.target.value)} placeholder="What are you doing?" />
        </label>
        <label className="space-y-1.5 text-sm font-medium">From
          <Input type="time" step={60} value={start} onChange={(event) => setStart(event.target.value)} />
        </label>
        <label className="space-y-1.5 text-sm font-medium">To
          <Input type="time" step={60} value={end} onChange={(event) => setEnd(event.target.value)} />
        </label>
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-2">
        <Switch id="link-to-step" checked={linkEnabled} onCheckedChange={(checked) => { setLinkEnabled(checked); if (!checked) { setGoalId(''); setStepId(''); } }} />
        <label htmlFor="link-to-step" className="cursor-pointer text-sm font-medium">Link to Step</label>
        <Button type="button" variant="outline" size="sm" onClick={() => setNoteOpen((open) => !open)}>
          <Plus className="size-3.5" />{noteOpen ? 'Hide note' : 'Add note'}
        </Button>
      </div>
      {linkEnabled && (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          <div className="space-y-1.5 text-sm font-medium">
            <label htmlFor="activity-goal">Goal</label>
            {goals.isPending ? <Skeleton className="h-9 w-full rounded-lg" /> : <select id="activity-goal" className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm" value={goalId} onChange={(event) => { setGoalId(event.target.value); setStepId(''); }}>
              <option value="">Choose a goal</option>
              {(goals.data ?? []).map((goal) => <option key={goal.id} value={goal.id}>{goal.name}</option>)}
            </select>}
          </div>
          <div className="space-y-1.5 text-sm font-medium">
            <label htmlFor="activity-step">Step</label>
            {steps.isPending && goalId ? <Skeleton className="h-9 w-full rounded-lg" /> : <select id="activity-step" className="h-9 w-full rounded-lg border border-input bg-background px-3 text-sm disabled:opacity-50" value={stepId} disabled={!goalId} onChange={(event) => setStepId(event.target.value)}>
              <option value="">{!goalId ? 'Choose a goal first' : 'Choose a step'}</option>
              {(steps.data ?? []).map((step) => <option key={step.id} value={step.id}>{step.title}</option>)}
            </select>}
          </div>
          {goals.isError && <p role="alert" className="text-sm text-destructive">Could not load goals. Refresh and try again.</p>}
          {goalId && steps.isError && <p role="alert" className="text-sm text-destructive">Could not load steps for this goal.</p>}
          {goalId && !steps.isPending && !steps.isError && (steps.data?.length ?? 0) === 0 && <p className="text-sm text-muted-foreground">This goal has no steps yet.</p>}
        </div>
      )}
      {noteOpen && <label className="mt-3 block space-y-1.5 text-sm font-medium">Note
        <Textarea value={note} onChange={(event) => setNote(event.target.value)} placeholder="Add a little context…" maxLength={1000} />
      </label>}
      {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
      {conflict && onReload && <div className="mt-2 flex justify-end"><Button type="button" variant="outline" size="sm" disabled={saving} onClick={onReload}>Reload latest version</Button></div>}
      <div className="mt-4 flex justify-end gap-2">
        <Button type="button" variant="outline" disabled={saving} onClick={onCancel}>Cancel</Button>
        <Button type="submit" disabled={saving}>{saving ? 'Saving…' : initialActivity ? 'Save changes' : 'Add activity'}</Button>
      </div>
    </form>
  );
}
