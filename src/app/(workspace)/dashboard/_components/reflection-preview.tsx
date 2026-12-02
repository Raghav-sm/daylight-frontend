'use client';

import Link from 'next/link';
import { useEffect, useState, type FormEvent } from 'react';
import { ArrowUpRight, BookHeart } from 'lucide-react';
import { Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Skeleton } from '@/components/ui/skeleton';
import { useSaveDailyReflection } from '@/features/reflections/data';
import type { DailyReflection } from '@/features/reflections/types';

export function ReflectionPreview({
  date,
  reflection,
  isLoading,
  error,
  onRetry,
}: {
  date: string;
  reflection: DailyReflection | null;
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
}) {
  const saveReflection = useSaveDailyReflection();
  const [word, setWord] = useState('');
  const [draftDate, setDraftDate] = useState(date);
  const [dirty, setDirty] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [savedMessage, setSavedMessage] = useState<string | null>(null);

  useEffect(() => {
    if (draftDate !== date) {
      setWord(reflection?.word ?? '');
      setDirty(false);
      setDraftDate(date);
      setSaveError(null);
      setSavedMessage(null);
      return;
    }
    if (!dirty) setWord(reflection?.word ?? '');
  }, [date, draftDate, reflection?.revision, reflection?.word, dirty]);

  const normalizedWord = word.trim();
  const hasChanges = Boolean(normalizedWord) && normalizedWord !== (reflection?.word ?? '');
  const hasCurve = Boolean(reflection?.curve.length);

  async function saveWord(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!hasChanges) return;
    setSaveError(null);
    setSavedMessage(null);
    try {
      await saveReflection.mutateAsync({
        date,
        payload: {
          word: normalizedWord,
          paragraph: reflection?.paragraph ?? '',
          person: reflection?.person ?? '',
          curve: reflection?.curve ?? [],
          markers: reflection?.markers ?? [],
          expectedRevision: reflection?.revision ?? null,
        },
      });
      setDirty(false);
      setSavedMessage('Word saved.');
    } catch (saveError) {
      const isConflict = typeof saveError === 'object' && saveError !== null && 'status' in saveError && saveError.status === 409;
      setSaveError(isConflict
        ? 'This reflection changed elsewhere. Your word is still here; open the reflection to reload the latest version.'
        : 'Your word could not be saved. Try again.');
    }
  }

  return (
    <Card className="gap-0 border border-border py-0 shadow-[0_12px_32px_-24px_rgba(32,25,16,0.5)] ring-0">
      <CardHeader className="flex flex-row items-start justify-between gap-3 px-4 pt-4 pb-2 sm:px-5">
        <div>
          <CardTitle>How was your day?</CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">A small reflection, when you’re ready.</p>
        </div>
        {error && !reflection ? (
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>Retry</Button>
        ) : (
          <Button asChild type="button" variant="ghost" size="sm" className="shrink-0">
            <Link href="/how-was-your-day">Open reflection <ArrowUpRight aria-hidden="true" /></Link>
          </Button>
        )}
      </CardHeader>
      <CardContent className="px-4 pb-4 sm:px-5">
        {isLoading ? (
          <div aria-busy="true" className="space-y-4 pt-3">
            <Skeleton className="h-3.5 w-32" />
            <Skeleton className="h-8 w-full" />
            <Skeleton className="h-20 w-full rounded-lg" />
          </div>
        ) : error && !reflection ? (
          <div className="flex min-h-36 items-center justify-center text-center"><p role="alert" className="text-sm text-destructive">Your reflection could not be loaded.</p></div>
        ) : (
          <>
            <form onSubmit={saveWord} className="pt-2">
              <label htmlFor="dashboard-reflection-word" className="mb-1.5 block text-xs font-medium text-muted-foreground">One word from today</label>
              <div className="flex gap-2">
                <Input
                  id="dashboard-reflection-word"
                  value={word}
                  maxLength={48}
                  placeholder="e.g. Steady"
                  onChange={(event) => {
                    setWord(event.target.value);
                    setDirty(true);
                    setSaveError(null);
                    setSavedMessage(null);
                  }}
                />
                <Button type="submit" variant="outline" disabled={!hasChanges || saveReflection.isPending}>
                  {saveReflection.isPending ? 'Saving…' : 'Save'}
                </Button>
              </div>
              {saveError ? <p role="alert" className="mt-2 text-xs text-destructive">{saveError}</p> : null}
              {savedMessage ? <p role="status" className="mt-2 text-xs text-stage-done">{savedMessage}</p> : null}
            </form>
            <div className="mt-4 border-t border-border pt-3">
              <div className="mb-1 flex items-center justify-between gap-2">
                <p className="text-xs font-medium">Shape of your day</p>
                <span className="text-[11px] text-muted-foreground">High · Okay · Low</span>
              </div>
              {hasCurve ? (
                <div role="img" aria-label="Saved day shape from morning to evening, with high at the top and low at the bottom." className="h-[5.5rem] w-full">
                  <ResponsiveContainer width="100%" height="100%">
                    <LineChart data={reflection!.curve} margin={{ top: 5, right: 6, bottom: 0, left: 6 }}>
                      <XAxis dataKey="x" type="number" domain={[0, 1]} ticks={[0, 0.5, 1]} tickFormatter={(value: number) => value === 0 ? 'Morning' : value === 0.5 ? 'Afternoon' : 'Evening'} tickLine={false} axisLine={false} tick={{ fill: 'var(--muted-foreground)', fontSize: 9 }} />
                      <YAxis dataKey="y" type="number" domain={[0, 1]} reversed hide />
                      <Tooltip
                        content={({ active, payload }) => {
                          if (!active || !payload?.length) return null;
                          const point = payload[0].payload as { x: number; y: number };
                          const timeOfDay = point.x < 0.34 ? 'Morning' : point.x < 0.67 ? 'Afternoon' : 'Evening';
                          const feeling = point.y < 0.34 ? 'High' : point.y < 0.67 ? 'Okay' : 'Low';
                          return <div className="rounded-lg border border-border bg-popover px-2.5 py-1.5 text-xs text-popover-foreground shadow-lg">{timeOfDay} · {feeling}</div>;
                        }}
                      />
                      <Line type="monotone" dataKey="y" stroke="var(--ring)" strokeWidth={2.5} dot={false} activeDot={{ r: 3 }} isAnimationActive={false} />
                    </LineChart>
                  </ResponsiveContainer>
                </div>
              ) : (
                <div className="flex min-h-[4.5rem] items-center gap-2 rounded-lg bg-muted/35 px-3 py-2 text-xs text-muted-foreground">
                  <BookHeart aria-hidden="true" className="size-4 shrink-0" />
                  Draw the shape of your day in your full reflection.
                </div>
              )}
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}
