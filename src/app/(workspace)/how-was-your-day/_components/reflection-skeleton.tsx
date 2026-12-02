import { Skeleton } from '@/components/ui/skeleton';

function FieldSkeleton({ width = 'w-32', tall = false }: { width?: string; tall?: boolean }) {
  return (
    <div className="space-y-3">
      <Skeleton className={`h-4 ${width}`} />
      <Skeleton className={`${tall ? 'h-40' : 'h-10'} w-full rounded-lg`} />
    </div>
  );
}

function ReflectionCardsSkeleton() {
  return (
    <div className="space-y-4">
      <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
        <section className="rounded-xl border border-border bg-card">
          <header className="space-y-2 border-b border-border p-4">
            <Skeleton className="h-5 w-32" />
            <Skeleton className="h-4 w-72 max-w-full" />
          </header>
          <div className="space-y-6 p-4">
            <FieldSkeleton width="w-36" />
            <FieldSkeleton width="w-40" tall />
            <FieldSkeleton width="w-56 max-w-full" />
          </div>
        </section>

        <section className="rounded-xl border border-border bg-card">
          <header className="flex items-start justify-between gap-3 border-b border-border p-4">
            <div className="space-y-2">
              <Skeleton className="h-5 w-48" />
              <Skeleton className="h-4 w-72 max-w-full" />
            </div>
            <Skeleton className="h-8 w-20 shrink-0" />
          </header>
          <div className="space-y-4 p-4">
            <div className="flex gap-2">
              <Skeleton className="h-8 w-28" />
              <Skeleton className="h-8 w-32" />
            </div>
            <div className="rounded-lg border border-border bg-muted/20 p-4">
              <div className="grid h-64 grid-cols-[3rem_1fr] grid-rows-[1fr_1.5rem] gap-x-2">
                <div className="flex flex-col justify-between py-2">
                  <Skeleton className="h-3.5 w-8" />
                  <Skeleton className="h-3.5 w-8" />
                  <Skeleton className="h-3.5 w-8" />
                </div>
                <div className="relative border-b border-l border-border">
                  <div className="absolute inset-x-0 top-1/2 border-t border-dashed border-border/70" />
                  <div className="absolute inset-0 grid grid-cols-6 divide-x divide-dashed divide-border/70" aria-hidden="true">
                    {[0, 1, 2, 3, 4, 5].map((item) => <span key={item} />)}
                  </div>
                  <svg viewBox="0 0 800 400" className="absolute inset-0 h-full w-full" aria-hidden="true">
                    <path
                      d="M 0 230 C 95 220, 150 80, 270 105 S 410 280, 510 300 S 690 170, 800 130"
                      fill="none"
                      stroke="var(--muted)"
                      strokeWidth="10"
                      strokeLinecap="round"
                      className="motion-safe:animate-pulse"
                    />
                  </svg>
                </div>
                <div />
                <div className="flex justify-between px-1">
                  <Skeleton className="h-3.5 w-14" />
                  <Skeleton className="h-3.5 w-16" />
                  <Skeleton className="h-3.5 w-12" />
                </div>
              </div>
            </div>
            <Skeleton className="h-3.5 w-80 max-w-full" />
          </div>
        </section>
      </div>

      <div className="flex justify-end pt-1">
        <Skeleton className="h-9 w-20" />
      </div>
    </div>
  );
}

export function ReflectionPageSkeleton() {
  return (
    <div aria-label="Loading daily reflection" aria-busy="true" className="mx-auto w-full max-w-6xl pb-10">
      <ReflectionCardsSkeleton />
    </div>
  );
}

export function ReflectionContentSkeleton() {
  return (
    <div aria-label="Loading saved reflection" aria-busy="true">
      <ReflectionCardsSkeleton />
    </div>
  );
}
