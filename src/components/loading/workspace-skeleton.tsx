'use client';

import { usePathname } from 'next/navigation';
import { AppSidebar } from '@/components/layout/app-sidebar';
import { Skeleton } from '@/components/ui/skeleton';
import { SidebarInset, SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar';

function PlanShape() {
  return (
    <div className="space-y-5">
      <div className="flex justify-between gap-4">
        <div className="space-y-2"><Skeleton className="h-8 w-48" /><Skeleton className="h-4 w-64" /></div>
        <Skeleton className="h-9 w-36" />
      </div>
      <Skeleton className="h-16 rounded-xl" />
      <Skeleton className="h-[27rem] rounded-xl" />
    </div>
  );
}

function ReflectionShape() {
  return (
    <div className="space-y-5">
      <div className="flex justify-between">
        <div className="space-y-2"><Skeleton className="h-8 w-56" /><Skeleton className="h-4 w-40" /></div>
        <Skeleton className="h-9 w-32" />
      </div>
      <div className="grid gap-4 xl:grid-cols-[0.82fr_1.18fr]">
        <Skeleton className="h-[34rem] rounded-2xl" />
        <Skeleton className="h-[34rem] rounded-2xl" />
      </div>
    </div>
  );
}

function TaskShape() {
  return (
    <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_18rem]">
      <div className="space-y-4"><Skeleton className="h-9 w-2/3" /><Skeleton className="h-48 rounded-xl" /><Skeleton className="h-56 rounded-xl" /></div>
      <Skeleton className="h-[28rem] rounded-xl" />
    </div>
  );
}

function BoardShape() {
  return (
    <div className="space-y-5">
      <div className="space-y-2"><Skeleton className="h-8 w-52" /><Skeleton className="h-4 w-72" /></div>
      <div className="grid grid-flow-col auto-cols-[16rem] gap-3 overflow-hidden">
        {[0, 1, 2].map((item) => <Skeleton key={item} className="h-[28rem] rounded-xl" />)}
      </div>
    </div>
  );
}

function GoalsShape() {
  return (
    <div className="space-y-4">
      <Skeleton className="h-10 w-48" />
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-36 rounded-xl" />)}
      </div>
    </div>
  );
}

function AccountShape() {
  return <div className="space-y-4"><Skeleton className="h-8 w-48" /><Skeleton className="h-[34rem] rounded-xl" /></div>;
}

function AssistantShape() {
  return (
    <div className="flex min-h-[70svh] flex-col">
      <div className="flex justify-end gap-2"><Skeleton className="h-8 w-36" /><Skeleton className="h-8 w-28" /></div>
      <div className="flex flex-1 flex-col justify-center">
        <div className="mx-auto mb-8 w-full max-w-xl space-y-3 text-center">
          <Skeleton className="mx-auto h-8 w-40" />
          <Skeleton className="mx-auto h-9 w-96 max-w-full" />
          <Skeleton className="mx-auto h-4 w-72 max-w-full" />
        </div>
        <Skeleton className="mx-auto h-32 w-full max-w-3xl rounded-2xl" />
        <div className="mx-auto mt-5 flex gap-2">{[0, 1, 2].map((item) => <Skeleton key={item} className="h-8 w-28 rounded-full" />)}</div>
      </div>
    </div>
  );
}

function DashboardShape() {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-24 rounded-xl" />)}
      </div>
      <div className="grid gap-3 lg:grid-cols-2">
        {[0, 1, 2, 3].map((item) => <Skeleton key={item} className="h-64 rounded-xl" />)}
      </div>
    </div>
  );
}

function PageShape({ pathname }: { pathname: string }) {
  if (pathname === '/plan') return <PlanShape />;
  if (pathname === '/how-was-your-day') return <ReflectionShape />;
  if (pathname.startsWith('/tasks/')) return <TaskShape />;
  if (pathname.startsWith('/projects/')) return <BoardShape />;
  if (pathname === '/projects') return <GoalsShape />;
  if (pathname === '/account') return <AccountShape />;
  if (pathname === '/daylight') return <AssistantShape />;
  return <DashboardShape />;
}

function WorkspaceSkeletonView({ pathname }: { pathname: string }) {
  return (
    <SidebarProvider defaultOpen>
      <AppSidebar
        activePath={pathname}
        activeProjectId={null}
        projects={[]}
        projectCounts={{}}
        projectsLoading
        userLoading
        onProjectCreate={async () => null}
      />
      <SidebarInset aria-label="Loading workspace" aria-busy="true" className="min-h-svh min-w-0 overflow-hidden">
        <header className="flex h-12 shrink-0 items-center gap-2 border-b px-4">
          <SidebarTrigger className="-ml-1" aria-label="Toggle sidebar" />
          <Skeleton className="h-4 w-28" />
        </header>
        <section aria-label="Workspace" className="min-h-0 flex-1 overflow-auto bg-background px-4 py-4 sm:px-6 sm:py-5">
          <div className="mx-auto w-full max-w-7xl"><PageShape pathname={pathname} /></div>
        </section>
      </SidebarInset>
    </SidebarProvider>
  );
}

export function WorkspaceSkeleton() {
  const pathname = usePathname();
  return <WorkspaceSkeletonView pathname={pathname} />;
}

export function WorkspaceSkeletonFallback() {
  return <WorkspaceSkeletonView pathname="" />;
}
