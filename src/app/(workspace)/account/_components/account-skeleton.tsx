import { Skeleton } from '@/components/ui/skeleton';

function FieldSkeleton({ width = 'w-20' }: { width?: string }) {
  return <div className="space-y-2"><Skeleton className={`h-4 ${width}`} /><Skeleton className="h-10 w-full rounded-lg" /></div>;
}

function ConnectionRowSkeleton() {
  return <div className="flex items-center justify-between gap-3 rounded-lg border border-border bg-muted/20 px-3.5 py-3"><div className="flex min-w-0 items-center gap-3"><Skeleton className="size-9 shrink-0 rounded-lg" /><div className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-3 w-48 max-w-full" /></div></div><Skeleton className="h-8 w-24 shrink-0" /></div>;
}

export function AccountSkeleton() {
  return (
    <div aria-label="Loading account" aria-busy="true" className="mx-auto w-full max-w-2xl">
      <section className="rounded-xl border border-border bg-card">
        <header className="space-y-2 border-b border-border p-6"><Skeleton className="h-5 w-32" /><Skeleton className="h-4 w-52" /></header>
        <div className="space-y-6 p-6">
          <FieldSkeleton width="w-12" /><FieldSkeleton width="w-14" />
          <section className="space-y-4 pt-2"><div className="space-y-2"><Skeleton className="h-4 w-32" /><Skeleton className="h-4 w-64" /></div><ConnectionRowSkeleton /></section>
          <section className="space-y-4 pt-2"><div className="space-y-2"><Skeleton className="h-4 w-28" /><Skeleton className="h-4 w-72 max-w-full" /></div><ConnectionRowSkeleton /><ConnectionRowSkeleton /></section>
          <div className="flex justify-end"><Skeleton className="h-9 w-32" /></div>
        </div>
      </section>
    </div>
  );
}
