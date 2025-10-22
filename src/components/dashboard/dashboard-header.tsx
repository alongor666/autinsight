// src/components/dashboard/dashboard-header.tsx
"use client";

import { useRouter } from 'next/navigation';
import { useDashboard } from '@/hooks/use-dashboard';
import { Button } from '@/components/ui/button';
import { Car, FileUp, RotateCcw } from 'lucide-react';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog"
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import type { ActiveView } from '@/lib/types';


export default function DashboardHeader() {
  const { reset, status, activeView, setActiveView } = useDashboard();
  const router = useRouter();

  const handleTabChange = (value: string) => {
    const newView = value as ActiveView;
    // Prevent navigating away from targets view if data is not ready,
    // but allow navigating *to* targets view anytime.
    if (status !== 'ready' && !['targets', 'forecast'].includes(newView)) {
        return;
    }
    setActiveView(newView);

    const targetPath = newView === 'kpi' ? '/' : `/?view=${newView}`;
    router.push(targetPath, { scroll: false });
  }

  const getTabValue = () => {
    if (activeView === 'forecast') return 'targets'; // Keep 'targets' tab active for forecast page
    return activeView;
  }

  return (
    <header className="sticky top-0 z-40 flex items-center justify-between h-16 px-4 md:px-6 bg-background/80 backdrop-blur-sm border-b">
      <div className="flex items-center gap-2">
        <Car className="h-6 w-6 text-primary" />
        <h1 className="text-lg font-semibold text-primary hidden sm:block">车险25保单成本概况</h1>
      </div>
      
      <div className="absolute left-1/2 -translate-x-1/2">
          <Tabs value={getTabValue()} onValueChange={handleTabChange} className="w-full">
              <TabsList>
                  <TabsTrigger value="kpi" disabled={status !== 'ready'}>KPI看板</TabsTrigger>
                  <TabsTrigger value="thematic" disabled={status !== 'ready'}>专题分析</TabsTrigger>
                  <TabsTrigger value="multi-dimensional" disabled={status !== 'ready'}>多维分析</TabsTrigger>
                  <TabsTrigger value="targets">目标与预演</TabsTrigger>
              </TabsList>
          </Tabs>
      </div>

      <div className="flex items-center gap-2">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="sm" disabled={status === 'initial'}>
              <RotateCcw className="mr-2 h-4 w-4" />
              清除数据
            </Button>
          </AlertDialogTrigger>
          <AlertDialogContent>
            <AlertDialogHeader>
              <AlertDialogTitle>确认清除数据？</AlertDialogTitle>
              <AlertDialogDescription>
                此操作将从您的浏览器中永久删除已上传的数据和所有目标版本。您之后将需要重新上传文件才能继续使用仪表盘。
              </AlertDialogDescription>
            </AlertDialogHeader>
            <AlertDialogFooter>
              <AlertDialogCancel>取消</AlertDialogCancel>
              <AlertDialogAction onClick={reset} className="bg-destructive text-destructive-foreground hover:bg-destructive/90">
                确认清除
              </AlertDialogAction>
            </AlertDialogFooter>
          </AlertDialogContent>
        </AlertDialog>
        <Button variant="outline" size="sm" onClick={() => router.push('/upload')}>
            <FileUp className="mr-2 h-4 w-4" />
            上传新文件
        </Button>
      </div>
    </header>
  );
}
