// src/components/dashboard/dashboard-client.tsx
"use client";

import Link from 'next/link';
import dynamic from 'next/dynamic';
import { usePathname } from 'next/navigation';
import { Suspense, useState, useEffect } from 'react';

import { useDashboard } from '@/hooks/use-dashboard';
import DashboardHeader from './dashboard-header';
import GlobalFilters from './global-filters';
import KpiCardGrid from './kpi-grid';
import { Skeleton } from '@/components/ui/skeleton';
import { Card, CardContent, CardHeader } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { UploadCloud, AlertCircle, Car } from 'lucide-react';
import ThematicAnalysis from './thematic-analysis';
import DashboardProvider from './dashboard-provider';
import DashboardInitializer from './dashboard-initializer';
import TargetsPageContent from '@/app/targets/page-content';


const ChartsSection = dynamic(() => import('./charts/charts-section'), {
    ssr: false,
    loading: () => (
        <Card>
            <CardHeader>
                <Skeleton className="h-10 w-1/2" />
            </CardHeader>
            <CardContent>
                <Skeleton className="h-96" />
            </CardContent>
        </Card>
    ),
});

function InitialScreen() {
    return (
        <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
            <UploadCloud className="w-24 h-24 text-muted-foreground/50 mb-4" />
            <h2 className="text-2xl font-bold mb-2">欢迎来到 车险25保单成本概况</h2>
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
        <div className="flex-1 flex flex-col items-center justify-center text-center p-4">
            <AlertCircle className="w-24 h-24 text-destructive/50 mb-4" />
            <h2 className="text-2xl font-bold mb-2 text-destructive">发生错误</h2>
            <p className="text-muted-foreground mb-6 max-w-lg">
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

function LoadingScreen() {
    return (
        <div className="flex-1 p-4 md:p-6 lg:p-8 space-y-6">
            <Skeleton className="h-14 w-full" />
            <Skeleton className="h-[550px] w-full" />
        </div>
    )
}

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
                </div>
            </main>
        </div>
    );
}

function DashboardContent() {
  const { status, error, activeView } = useDashboard();
  const pathname = usePathname();

  const renderContent = () => {
    switch (status) {
        case 'loading':
            return <LoadingScreen />;
        case 'ready':
             if (pathname === '/targets') {
                return <TargetsPageContent />;
            }
            return (
                <div className="p-4 md:p-6 lg:p-8 space-y-6">
                    <GlobalFilters />
                    {activeView === 'kpi' && <KpiCardGrid />}
                    {activeView === 'thematic' && <ThematicAnalysis />}
                    {activeView === 'multi-dimensional' && <ChartsSection />}
                </div>
            );
        case 'initial':
             if (pathname === '/targets') {
                return <TargetsPageContent />;
            }
            return <InitialScreen />;
        case 'error':
            return <ErrorScreen error={error} />;
        default:
             return (
                <div className="flex-1 flex items-center justify-center">
                   <p className="text-muted-foreground">正在准备仪表盘...</p>
                </div>
              );
    }
  }

  return (
    <div className="flex flex-col min-h-screen bg-secondary/50">
      <DashboardHeader />
      <main className="flex-1 flex flex-col">
        <div className="w-full max-w-7xl mx-auto">
          {renderContent()}
        </div>
      </main>
    </div>
  );
}

// This is the single entry point for client-side rendering
export default function DashboardClient() {
    const [isMounted, setIsMounted] = useState(false);

    useEffect(() => {
        setIsMounted(true);
    }, []);

    if (!isMounted) {
        return <PageLoading />;
    }

    return (
        <DashboardProvider>
            <Suspense fallback={<PageLoading />}>
                <DashboardInitializer />
                <DashboardContent />
            </Suspense>
        </DashboardProvider>
    );
}
