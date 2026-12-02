import { Skeleton } from '@/components/ui/skeleton';

export function PlanPageSkeleton() {
  return (
    <main aria-label="Loading Plan" aria-busy="true" className="mx-auto w-full max-w-6xl space-y-6 pb-10">
      <header className="flex flex-wrap items-end justify-between gap-4"><div className="space-y-2"><Skeleton className="h-9 w-52" /><Skeleton className="h-4 w-72" /></div><div className="flex gap-2"><Skeleton className="h-9 w-36" /><Skeleton className="h-9 w-36" /></div></header>
      <section className="rounded-xl border border-border bg-card px-4 py-3"><div className="flex flex-wrap justify-between gap-3"><Skeleton className="h-4 w-56" /><Skeleton className="h-3 w-44" /></div><Skeleton className="mt-3 h-2 w-full rounded-full" /></section>
      <div className="flex flex-wrap items-center justify-between gap-2"><div className="space-y-2"><Skeleton className="h-6 w-56" /><Skeleton className="h-4 w-64" /></div><Skeleton className="h-4 w-20" /></div>
      <PlanTimelineSkeleton />
    </main>
  );
}

export function PlanTimelineSkeleton() {
  return (
    <div aria-label="Loading planned activities" aria-busy="true" className="overflow-hidden rounded-xl border border-border bg-card">
      {[0, 1, 2, 3, 4, 5].map((item) => (
        <div key={item} className="grid min-h-24 grid-cols-[5.5rem_minmax(0,1fr)] border-b border-border/70 last:border-b-0 sm:grid-cols-[7rem_minmax(0,1fr)]">
          <div className="flex items-center justify-end px-2 sm:pr-5"><Skeleton className="h-4 w-12" /></div>
          <div className="flex min-w-0 flex-col justify-center gap-2 border-l border-border px-3 py-3 sm:px-5">
            {item % 2 === 0 ? <div className="flex min-h-14 items-center gap-3 rounded-lg border border-border/70 bg-muted/20 px-3 py-2"><Skeleton className="h-4 w-1/3" /><Skeleton className="ml-auto h-4 w-28" /></div> : <div className="flex min-h-12 items-center"><Skeleton className="h-8 w-28" /></div>}
          </div>
        </div>
      ))}
    </div>
  );
}
