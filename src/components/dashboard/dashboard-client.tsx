// src/components/dashboard/dashboard-client.tsx
"use client";

import Link from 'next/link';
import { useDashboard } from '@/hooks/use-dashboard';
import DashboardHeader from './dashboard-header';
import GlobalFilters from './global-filters';
import KpiCardGrid from './kpi-grid';
import ChartsSection from './charts/charts-section';
import DataTable from './data-table';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { UploadCloud, AlertCircle } from 'lucide-react';

function InitialScreen() {
    return (
        <div className="flex flex-col items-center justify-center h-full text-center">
            <UploadCloud className="w-24 h-24 text-muted-foreground/50 mb-4" />
            <h2 className="text-2xl font-bold mb-2">欢迎来到 InsurDash</h2>
            <p className="text-muted-foreground mb-6 max-w-md">
                您的仪表盘是空的。请上传一份CSV文件来开始您的数据分析之旅。
            </p>
            <Button asChild size="lg">
                <Link href="/upload">
                    <UploadCloud className="mr-2 h-5 w-5" />
                    立即上传数据
                </Link>
            </Button>
        </div>
    )
}

function ErrorScreen({ error }: { error: string | null }) {
    return (
        <div className="flex flex-col items-center justify-center h-full text-center">
            <AlertCircle className="w-24 h-24 text-destructive/50 mb-4" />
            <h2 className="text-2xl font-bold mb-2 text-destructive">发生错误</h2>
            <p className="text-muted-foreground mb-6 max-w-md">
                {error || "抱歉，加载仪表盘时出现问题。"}
            </p>
            <Button asChild size="lg" variant="destructive">
                <Link href="/upload">
                    <UploadCloud className="mr-2 h-5 w-5" />
                    尝试上传新文件
                </Link>
            </Button>
        </div>
    )
}

export default function DashboardClient() {
  const { status, processedData, trendData, error } = useDashboard();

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

  const hasData = status === 'ready' && processedData && trendData;

  return (
    <div className="flex flex-col min-h-screen bg-secondary/50">
      <DashboardHeader />
      <main className="flex-1 p-4 md:p-6 lg:p-8 space-y-6 flex flex-col">
        {hasData ? (
          <>
            <GlobalFilters />
            <KpiCardGrid />
            <ChartsSection />
            <DataTable />
          </>
        ) : status === 'initial' ? (
          <InitialScreen />
        ) : status === 'error' ? (
          <ErrorScreen error={error} />
        ) : (
          // This is a fallback for unexpected states, shouldn't be reached.
          <div className="flex-1 flex items-center justify-center">
             <p className="text-muted-foreground">正在准备仪表盘...</p>
          </div>
        )}
      </main>
    </div>
  );
}
