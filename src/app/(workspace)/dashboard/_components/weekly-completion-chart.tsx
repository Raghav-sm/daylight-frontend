'use client';

import { Bar, BarChart, CartesianGrid, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import type { PlanSummary } from '@/features/plan/types';
import { buildWeeklyCompletionRows, getWeekSoFarScore } from '../_lib/dashboard-view-model';

export function WeeklyCompletionChart({
  summary,
  today,
  isLoading,
  error,
  onRetry,
}: {
  summary?: PlanSummary;
  today: string;
  isLoading: boolean;
  error: unknown;
  onRetry: () => void;
}) {
  const rows = buildWeeklyCompletionRows(summary, today);
  const score = getWeekSoFarScore(rows);

  return (
    <Card className="gap-0 border border-border py-0 shadow-[0_12px_32px_-24px_rgba(32,25,16,0.5)] ring-0">
      <CardHeader className="flex flex-row items-start justify-between gap-3 px-4 pt-4 pb-2 sm:px-5">
        <div>
          <CardTitle>This week</CardTitle>
          <p className="mt-1 text-xs text-muted-foreground">Progress on your planned activities.</p>
        </div>
        {isLoading ? (
          <Skeleton className="h-8 w-24" />
        ) : error ? (
          <Button type="button" variant="outline" size="sm" onClick={onRetry}>Retry</Button>
        ) : (
          <div className="shrink-0 text-right">
            <span className="block text-[11px] text-muted-foreground">Week so far</span>
            <strong className="font-heading text-2xl font-medium tabular-nums text-ring">
              {score.percentage === null ? '—' : score.percentage + '%'}
            </strong>
          </div>
        )}
      </CardHeader>
      <CardContent className="px-3 pb-3 sm:px-5 sm:pb-4">
        {isLoading ? (
          <div aria-busy="true" className="space-y-3 pt-2">
            <Skeleton className="h-5 w-52" />
            <Skeleton className="h-[15.5rem] w-full rounded-lg" />
            <div className="flex justify-center gap-5"><Skeleton className="h-3 w-24" /><Skeleton className="h-3 w-28" /><Skeleton className="h-3 w-24" /></div>
          </div>
        ) : error ? (
          <div className="flex h-[15.5rem] items-center justify-center px-5 text-center">
            <p role="alert" className="text-sm text-destructive">This week’s Plan summary could not be loaded.</p>
          </div>
        ) : (
          <>
            <p className="mb-1 text-sm font-medium">
              {score.eligible
                ? score.done + ' of ' + score.eligible + ' elapsed activities completed'
                : 'Your week is ahead of you'}
            </p>
            <div className="h-[14.5rem] w-full" role="img" aria-label="Weekly Plan completion by day. Hover or focus a day for its completed and eligible activity counts.">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={rows} margin={{ top: 12, right: 8, left: -22, bottom: 0 }} accessibilityLayer>
                  <CartesianGrid vertical={false} stroke="var(--border)" strokeDasharray="3 5" />
                  <XAxis
                    dataKey="weekday"
                    tickLine={false}
                    axisLine={false}
                    tick={({ x, y, payload }) => {
                      const row = rows.find((day) => day.weekday === payload.value);
                      return (
                        <g transform={'translate(' + x + ',' + y + ')'}>
                          <text textAnchor="middle" dy={12} fill={row?.isToday ? 'var(--foreground)' : 'var(--muted-foreground)'} fontSize={11} fontWeight={row?.isToday ? 600 : 400}>
                            {payload.value}
                          </text>
                          <text textAnchor="middle" dy={27} fill="var(--muted-foreground)" fontSize={10}>
                            {row?.dayNumber}
                          </text>
                        </g>
                      );
                    }}
                    height={38}
                  />
                  <YAxis
                    domain={[0, 100]}
                    ticks={[0, 25, 50, 75, 100]}
                    tickFormatter={(value: number) => value + '%'}
                    tickLine={false}
                    axisLine={false}
                    tick={{ fill: 'var(--muted-foreground)', fontSize: 10 }}
                    width={38}
                  />
                  <Tooltip
                    cursor={{ fill: 'var(--muted)', fillOpacity: 0.35, radius: 8 }}
                    content={({ active, payload }) => {
                      if (!active || !payload?.length) return null;
                      const row = payload[0].payload as (typeof rows)[number];
                      return (
                        <div className="min-w-40 rounded-lg border border-border bg-popover px-3 py-2 text-popover-foreground shadow-lg">
                          <p className="mb-1.5 text-xs font-semibold">{row.fullDate}</p>
                          {row.hasEligibleActivities ? (
                            <div className="space-y-1 text-xs">
                              <p className="flex justify-between gap-4"><span>Completed</span><strong>{row.done}</strong></p>
                              <p className="flex justify-between gap-4"><span>Eligible elapsed</span><strong>{row.eligible}</strong></p>
                              <p className="flex justify-between gap-4"><span>Completion</span><strong>{row.completionPercent}%</strong></p>
                            </div>
                          ) : row.plannedCount ? (
                            <p className="text-xs">{row.plannedCount} planned activities · not elapsed</p>
                          ) : (
                            <p className="text-xs text-muted-foreground">No activities planned</p>
                          )}
                        </div>
                      );
                    }}
                  />
                  <Bar dataKey="donePercent" stackId="completion" fill="var(--ring)" radius={[0, 0, 0, 0]} maxBarSize={36} isAnimationActive={false}>
                    {rows.map((row) => <Cell key={row.date + '-done'} fill="var(--ring)" />)}
                  </Bar>
                  <Bar dataKey="remainingPercent" stackId="completion" fill="var(--stage-progress)" radius={[5, 5, 0, 0]} maxBarSize={36} isAnimationActive={false}>
                    {rows.map((row) => <Cell key={row.date + '-remaining'} fill="var(--stage-progress)" fillOpacity={row.isToday ? 0.35 : 0.22} />)}
                  </Bar>
                  <Bar dataKey="plannedPercent" stackId="completion" fill="var(--card)" radius={[5, 5, 0, 0]} maxBarSize={36} isAnimationActive={false}>
                    {rows.map((row) => (
                      <Cell
                        key={row.date + '-planned'}
                        fill="var(--card)"
                        stroke={row.plannedCount ? 'var(--border)' : 'none'}
                        strokeDasharray={row.plannedCount ? '3 3' : undefined}
                      />
                    ))}
                  </Bar>
                </BarChart>
              </ResponsiveContainer>
            </div>
            <div className="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-[11px] text-muted-foreground" aria-label="Chart legend">
              <LegendItem className="bg-ring" label="Completed" />
              <LegendItem className="bg-stage-progress/50" label="Remaining eligible" />
              <LegendItem className="border border-dashed border-border bg-card" label="Planned · not elapsed" />
            </div>
            <ul className="sr-only">
              {rows.map((row) => (
                <li key={row.date}>
                  {row.fullDate}: {row.hasEligibleActivities
                    ? row.done + ' of ' + row.eligible + ' eligible activities completed'
                    : row.plannedCount ? row.plannedCount + ' activities planned, none elapsed' : 'no activities planned'}
                </li>
              ))}
            </ul>
            {!rows.some((row) => row.total > 0) && (
              <p className="mt-3 text-center text-xs text-muted-foreground">Plan a few activities to see your weekly rhythm.</p>
            )}
          </>
        )}
      </CardContent>
    </Card>
  );
}

function LegendItem({ className, label }: { className: string; label: string }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span aria-hidden="true" className={'size-2.5 rounded-sm ' + className} />
      {label}
    </span>
  );
}
