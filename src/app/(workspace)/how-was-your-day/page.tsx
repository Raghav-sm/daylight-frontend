'use client';

import { useState } from 'react';
import { ArrowLeft, ArrowRight, CheckCircle2 } from 'lucide-react';
import { PageLayout } from '@/components/layout/page-layout';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { useCurrentUser } from '@/features/auth/data';
import { useLegacyDailyExperienceImport } from '@/features/daily-experience/data';
import { useDailyReflection, useDeleteDailyReflection, useSaveDailyReflection } from '@/features/reflections/data';
import type { DailyReflection, ReflectionDocument } from '@/features/reflections/types';
import { dateFromKey, formatDate, localDateKey } from '@/lib/date-time';
import { DayCurve } from './_components/day-curve';
import { ReflectionFields } from './_components/reflection-fields';
import { ReflectionContentSkeleton, ReflectionPageSkeleton } from './_components/reflection-skeleton';

function emptyReflection(date: string): ReflectionDocument {
  return { date, word: '', paragraph: '', person: '', curve: [], markers: [] };
}

function asDocument(reflection: DailyReflection | null, date: string): ReflectionDocument {
  if (!reflection) return emptyReflection(date);
  return {
    date,
    word: reflection.word,
    paragraph: reflection.paragraph,
    person: reflection.person,
    curve: reflection.curve,
    markers: reflection.markers,
  };
}

function offsetDate(key: string, days: number) {
  const date = dateFromKey(key);
  date.setDate(date.getDate() + days);
  return localDateKey(date);
}

function isEmpty(value: ReflectionDocument) {
  return !value.word.trim() && !value.paragraph.trim() && !value.person.trim() && value.curve.length === 0 && value.markers.length === 0;
}

function errorMessage(error: unknown) {
  return error instanceof Error ? error.message : 'The reflection could not be saved. Please try again.';
}

export default function HowWasYourDayPage() {
  const currentUser = useCurrentUser();
  const userId = currentUser.data?.user.id;
  const migration = useLegacyDailyExperienceImport(userId);
  const [selectedDate, setSelectedDate] = useState(() => localDateKey(new Date()));
  const [draftOverride, setDraftOverride] = useState<ReflectionDocument | null>(null);
  const [baseRevision, setBaseRevision] = useState<number | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');
  const [conflict, setConflict] = useState(false);
  const ready = Boolean(userId) && migration.status === 'complete';
  const reflectionQuery = useDailyReflection(selectedDate, ready);
  const saveReflection = useSaveDailyReflection();
  const deleteReflection = useDeleteDailyReflection();
  const saved = reflectionQuery.data ?? null;
  const canEdit = !saved || isEditing;
  const draft = draftOverride ?? asDocument(saved, selectedDate);
  const saving = saveReflection.isPending || deleteReflection.isPending;
  const today = localDateKey(new Date());

  if (currentUser.isLoading || migration.status === 'checking' || migration.status === 'waiting') {
    return (
      <>
        <PageLayout
          maxWidthClassName="max-w-6xl"
          title="How was your day?"
          subtitle={formatDate(selectedDate)}
        />
        <ReflectionPageSkeleton />
      </>
    );
  }

  if (migration.status === 'failed') {
    return (
      <>
        <PageLayout
          maxWidthClassName="max-w-6xl"
          title="How was your day?"
          subtitle={formatDate(selectedDate)}
        />
        <div className="mx-auto w-full max-w-6xl">
          <Card>
            <CardContent className="space-y-4 py-6 text-center">
              <p role="alert" className="text-sm text-destructive">{migration.error}</p>
              <Button type="button" variant="outline" size="sm" onClick={migration.retry}>Try again</Button>
            </CardContent>
          </Card>
        </div>
      </>
    );
  }

  function changeDate(nextDate: string) {
    if (nextDate === selectedDate) return;
    if (dirty && !window.confirm('Discard the unsaved changes to this reflection?')) return;
    setSelectedDate(nextDate);
    setDraftOverride(null);
    setBaseRevision(null);
    setIsEditing(false);
    setDirty(false);
    setMessage('');
    setError('');
    setConflict(false);
  }

  function startEditing() {
    setIsEditing(true);
    setBaseRevision(saved?.revision ?? null);
    setMessage('');
    setError('');
    setConflict(false);
  }

  function cancelEditing() {
    setDraftOverride(null);
    setBaseRevision(null);
    setIsEditing(false);
    setDirty(false);
    setError('');
    setConflict(false);
  }

  function updateDraft(next: ReflectionDocument) {
    if (!canEdit) return;
    if (!dirty) setBaseRevision(saved?.revision ?? null);
    setDraftOverride(next);
    setDirty(true);
    setMessage('');
    setError('');
    setConflict(false);
  }

  async function save() {
    const normalized: ReflectionDocument = {
      ...draft,
      date: selectedDate,
      word: draft.word.trim(),
      paragraph: draft.paragraph.trim(),
      person: draft.person.trim(),
    };
    setError('');
    setMessage('');
    setConflict(false);

    try {
      if (isEmpty(normalized)) {
        if (saved) await deleteReflection.mutateAsync({ date: selectedDate, expectedRevision: baseRevision ?? saved.revision });
        setDraftOverride(null);
        setBaseRevision(null);
        setIsEditing(false);
        setDirty(false);
        setMessage(saved ? 'Reflection cleared from your account.' : '');
        return;
      }

      const response = await saveReflection.mutateAsync({
        date: selectedDate,
        payload: {
          word: normalized.word,
          paragraph: normalized.paragraph,
          person: normalized.person,
          curve: normalized.curve,
          markers: normalized.markers,
          expectedRevision: baseRevision ?? saved?.revision ?? null,
        },
      });
      setDraftOverride(null);
      setBaseRevision(response?.revision ?? null);
      setIsEditing(false);
      setDirty(false);
      setMessage('Saved to your account.');
    } catch (saveError) {
      setError(errorMessage(saveError));
      setConflict(saveError instanceof Error && 'status' in saveError && saveError.status === 409);
    }
  }

  async function reloadLatest() {
    const result = await reflectionQuery.refetch();
    if (result.isError) {
      setError(errorMessage(result.error));
      return;
    }
    setDraftOverride(null);
    setBaseRevision(result.data?.revision ?? null);
    setIsEditing(false);
    setDirty(false);
    setError('');
    setConflict(false);
    setMessage(result.data ? 'Loaded the latest saved reflection.' : 'There is no saved reflection for this day.');
  }

  return (
    <>
      <PageLayout
        maxWidthClassName="max-w-6xl"
        header={
          <header className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 className="font-heading text-[26px] tracking-tight">How was your day?</h2>
              <p className="mt-1 text-sm text-muted-foreground">{formatDate(selectedDate)}</p>
            </div>
            <nav className="flex items-center gap-1.5" aria-label="Choose reflection date">
              <Button type="button" variant="outline" size="icon-sm" aria-label="Previous day" onClick={() => changeDate(offsetDate(selectedDate, -1))}>
                <ArrowLeft />
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => changeDate(today)}>
                Today
              </Button>
              <Button type="button" variant="outline" size="icon-sm" aria-label="Next day" onClick={() => changeDate(offsetDate(selectedDate, 1))}>
                <ArrowRight />
              </Button>
            </nav>
          </header>
        }
      />

      <div className="mx-auto w-full max-w-6xl space-y-4 pb-10">
        {migration.warning && (
          <p role="status" className="rounded-lg border border-border bg-muted/30 px-3 py-2 text-sm text-muted-foreground">
            {migration.warning}
          </p>
        )}

        {reflectionQuery.isError ? (
          <Card>
            <CardContent className="space-y-3 py-6 text-center">
              <p role="alert" className="text-sm text-destructive">{errorMessage(reflectionQuery.error)}</p>
              <Button type="button" variant="outline" size="sm" onClick={() => void reflectionQuery.refetch()}>Retry</Button>
            </CardContent>
          </Card>
        ) : reflectionQuery.isLoading ? (
          <ReflectionContentSkeleton />
        ) : (
          <div className="space-y-4">
            {saved && !isEditing && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-border bg-muted/30 px-3.5 py-2.5 text-sm text-foreground"
              >
                <span className="flex items-center gap-2">
                  <CheckCircle2 className="size-4 shrink-0 text-stage-done" aria-hidden="true" />
                  <span>
                    {selectedDate === today
                      ? "You've already saved today's reflection."
                      : `Reflection saved for ${formatDate(selectedDate)}.`}
                  </span>
                </span>
                <span className="text-xs text-muted-foreground">Click Edit below to update it.</span>
              </div>
            )}

            <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
              <Card>
                <CardHeader>
                  <CardTitle>Daily reflection</CardTitle>
                  <CardDescription>Capture a word, a few lines, and someone to remember.</CardDescription>
                </CardHeader>
                <CardContent>
                  <ReflectionFields value={draft} onChange={updateDraft} readOnly={!canEdit} />
                </CardContent>
              </Card>

              <DayCurve value={draft} onChange={updateDraft} readOnly={!canEdit} />
            </div>

            {error && (
              <p role="alert" className="rounded-lg border border-destructive/30 bg-destructive/5 px-3 py-2 text-sm text-destructive">
                {error}
              </p>
            )}

            <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
              {message && (
                <p role="status" className="text-xs text-muted-foreground">
                  {message}
                </p>
              )}
              {canEdit ? (
                <>
                  {conflict && (
                    <Button type="button" variant="secondary" disabled={saving} onClick={() => void reloadLatest()}>
                      Reload latest
                    </Button>
                  )}
                  {saved && (
                    <Button type="button" variant="secondary" disabled={saving} onClick={cancelEditing}>
                      Cancel
                    </Button>
                  )}
                  <Button type="button" disabled={!dirty || saving} onClick={() => void save()}>
                    {saving ? 'Saving…' : 'Save'}
                  </Button>
                </>
              ) : (
                <Button type="button" onClick={startEditing}>
                  Edit
                </Button>
              )}
            </div>
          </div>
        )}
      </div>
    </>
  );
}
