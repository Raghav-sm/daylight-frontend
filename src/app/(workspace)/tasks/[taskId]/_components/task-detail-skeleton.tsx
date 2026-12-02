import { Skeleton } from '@/components/ui/skeleton';

export function TaskDetailSkeleton() {
  return (
    <div aria-label="Loading step" aria-busy="true" className="grid w-full gap-4 lg:grid-cols-[minmax(0,1fr)_20rem]">
      <div className="flex min-w-0 flex-col gap-3"><Skeleton className="mb-1 h-8 w-2/3" />
        <section className="space-y-6 rounded-xl border border-border bg-card p-5 sm:p-6">
          <div className="space-y-2"><Skeleton className="h-4 w-20" /><Skeleton className="h-10 w-full" /></div>
          <div className="space-y-2"><Skeleton className="h-4 w-14" /><Skeleton className="h-28 w-full rounded-lg" /></div>
          <div className="space-y-3"><div className="flex justify-between"><Skeleton className="h-4 w-20" /><Skeleton className="h-3 w-10" /></div>{[0, 1, 2].map((item) => <div key={item} className="flex items-center gap-3"><Skeleton className="size-4 rounded-sm" /><Skeleton className="h-8 flex-1" /></div>)}<Skeleton className="h-9 w-full" /></div>
        </section>
      </div>
      <div className="flex min-w-0 flex-col gap-3"><Skeleton className="h-6 w-20" /><section className="space-y-5 rounded-xl border border-border bg-card p-5 sm:p-6">{[0, 1].map((item) => <div key={item} className="space-y-2"><Skeleton className="h-4 w-16" /><Skeleton className="h-10 w-full" /></div>)}<div className="grid grid-cols-2 gap-2">{[0, 1].map((item) => <div key={item} className="space-y-2"><Skeleton className="h-4 w-16" /><Skeleton className="h-10 w-full" /></div>)}</div><div className="space-y-2"><Skeleton className="h-4 w-20" /><Skeleton className="h-9 w-full" /></div><Skeleton className="h-3 w-36 pt-1" /></section></div>
    </div>
  );
}
