import { formatDate } from '@/lib/date-time';

export function DashboardHeader({ today }: { today: string }) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-3">
      <div>
        <p className="text-xs font-medium text-muted-foreground">Your workspace</p>
        <h1 className="font-heading text-3xl font-semibold tracking-tight">A clearer view of today</h1>
      </div>
      <p className="text-sm text-muted-foreground">{formatDate(today)}</p>
    </header>
  );
}
