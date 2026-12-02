import { CalendarDays, CircleCheck, ListTodo, Timer } from 'lucide-react';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';

type Metric = {
  label: string;
  value: number | null;
  detail: string;
  error?: boolean;
  icon: typeof CalendarDays;
};

function MetricValue({ metric }: { metric: Metric }) {
  if (metric.value === null && !metric.error) {
    return <Skeleton className="mt-2 h-8 w-12" />;
  }

  return (
    <div className="mt-2 flex items-baseline gap-2">
      <strong className="font-heading text-[28px] leading-none font-normal tabular-nums">
        {metric.value ?? '—'}
      </strong>
      <span className="truncate text-[11px] text-muted-foreground">{metric.detail}</span>
    </div>
  );
}

export function DashboardKpis({ metrics }: { metrics: Metric[] }) {
  return (
    <Card className="grid overflow-hidden gap-0 rounded-xl border border-border bg-card p-0 shadow-[0_12px_32px_-24px_rgba(32,25,16,0.5)] sm:grid-cols-2 xl:grid-cols-4">
      {metrics.map(({ icon: Icon, ...metric }, index) => (
        <div
          key={metric.label}
          className={cn(
            'min-w-0 px-4 py-3.5 sm:px-5',
            index > 0 && 'border-t border-border sm:border-l sm:nth-[3]:border-l-0 xl:border-t-0 xl:nth-[3]:border-l',
          )}
        >
          <div className="flex items-center justify-between gap-2 text-xs text-muted-foreground">
            <span>{metric.label}</span>
            <Icon aria-hidden="true" className="size-4 opacity-70" />
          </div>
          <MetricValue metric={{ ...metric, icon: Icon }} />
        </div>
      ))}
    </Card>
  );
}

export const dashboardMetricIcons = {
  planned: CalendarDays,
  completed: CircleCheck,
  open: ListTodo,
  due: Timer,
};
