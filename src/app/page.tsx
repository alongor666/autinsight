// src/app/page.tsx
import { Suspense } from 'react';
import DashboardClient from '@/components/dashboard/dashboard-client';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Car } from 'lucide-react';
import DashboardProvider from '@/components/dashboard/dashboard-page';

/**
 * A server-side rendered fallback component to display while the main dashboard is loading.
 * This prevents build errors related to using client-side hooks like `useSearchParams`.
 */
function PageLoading() {
    return (
        <div className="flex flex-col min-h-screen bg-secondary/50">
            <header className="sticky top-0 z-40 flex items-center justify-between h-16 px-4 md:px-6 bg-background/80 backdrop-blur-sm border-b">
                <div className="flex items-center gap-2">
                    <Car className="h-6 w-6 text-primary" />
                    <h1 className="text-xl font-semibold text-primary">InsurDash</h1>
                </div>
                <div className="flex items-center gap-2">
                    <Skeleton className="h-9 w-28" />
                    <Skeleton className="h-9 w-28" />
                </div>
            </header>
            <main className="flex-1 flex flex-col">
                <div className="w-full max-w-7xl mx-auto p-4 md:p-6 lg:p-8 space-y-6">
                    <Skeleton className="h-14 w-full" />
                    <div className="space-y-4">
                        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-4">
                           {Array.from({ length: 16 }).map((_, i) => (
                             <Skeleton key={i} className="h-28" />
                           ))}
                        </div>
                    </div>
                    <Card>
                        <CardHeader>
                            <Skeleton className="h-10 w-1/2" />
                        </CardHeader>
                        <CardContent>
                            <Skeleton className="h-96" />
                        </CardContent>
                    </Card>
                </div>
            </main>
        </div>
    );
}

export default function Home() {
  return (
    <Suspense fallback={<PageLoading />}>
      <DashboardProvider>
        <DashboardClient />
      </DashboardProvider>
    </Suspense>
  );
}
