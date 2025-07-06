// src/components/dashboard/dashboard-client.tsx
"use client";

import { useDashboard } from '@/hooks/use-dashboard';
import DashboardHeader from './dashboard-header';
import GlobalFilters from './global-filters';
import KpiCardGrid from './kpi-grid';
import ChartsSection from './charts/charts-section';
import DataTable from './data-table';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader } from '@/components/ui/card';

export default function DashboardClient() {
  const { status, processedData, trendData } = useDashboard();

  if (status === 'loading') {
    return (
      <div className="flex flex-col h-screen bg-secondary/50">
        <DashboardHeader />
        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8 space-y-6">
            <Skeleton className="h-14 w-full" />
            <div className="space-y-4">
                <Skeleton className="h-8 w-48" />
                <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4">
                    <Skeleton className="h-28" />
                    <Skeleton className="h-28" />
                    <Skeleton className="h-28" />
                    <Skeleton className="h-28" />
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
        </main>
      </div>
    );
  }

  if (status !== 'ready' || !processedData || !trendData) {
      // This case should ideally not be hit if status management is correct,
      // but it's a safe fallback.
      return null;
  }

  return (
    <div className="flex flex-col min-h-screen bg-secondary/50">
      <DashboardHeader />
      <main className="flex-1 p-4 md:p-6 lg:p-8 space-y-6">
        <GlobalFilters />
        <KpiCardGrid />
        <ChartsSection />
        <DataTable />
      </main>
    </div>
  );
}
