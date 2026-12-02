import { Skeleton } from '@/components/ui/skeleton';

export function AuthFormSkeleton({ register = false }: { register?: boolean }) {
  return (
    <main aria-label="Loading sign-in form" aria-busy="true" className="flex min-h-svh items-center justify-center bg-background px-4 py-10">
      <div className="w-full max-w-sm rounded-xl border border-border bg-card p-6 shadow-sm">
        <div className="grid justify-items-center gap-3 pb-2"><Skeleton className="h-9 w-36" /><Skeleton className="h-6 w-44" /><Skeleton className="h-4 w-56" /></div>
        <div className="mt-5 space-y-4"><Skeleton className="h-10 w-full" /><div className="flex items-center gap-3"><Skeleton className="h-px flex-1" /><Skeleton className="h-3 w-5" /><Skeleton className="h-px flex-1" /></div>
          {register && <div className="space-y-2"><Skeleton className="h-4 w-12" /><Skeleton className="h-10 w-full" /></div>}
          <div className="space-y-2"><Skeleton className="h-4 w-12" /><Skeleton className="h-10 w-full" /></div>
          <div className="space-y-2"><Skeleton className="h-4 w-16" /><Skeleton className="h-10 w-full" /></div>
          <Skeleton className="h-10 w-full" />
        </div>
        <Skeleton className="mx-auto mt-5 h-4 w-48" />
      </div>
    </main>
  );
}
