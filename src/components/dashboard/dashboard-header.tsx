// src/components/dashboard/dashboard-header.tsx
"use client";

import { useDashboard } from '@/hooks/use-dashboard';
import { Button } from '@/components/ui/button';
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
import { isEqual } from 'lodash';


export default function DashboardHeader() {
  const { reset, status, activeView, setActiveView, cachedForecastResult, forecastAssumptions } = useDashboard();

  const handleTabChange = (value: string) => {
    let newView = value as ActiveView;

    if (status !== 'ready' && !['upload', 'targets', 'forecast'].includes(newView)) {
        return;
    }
    
    if (newView === 'forecast') {
        const assumptionsInState = { ...forecastAssumptions, targetDate: forecastAssumptions?.targetDate?.toISOString() };
        const assumptionsInCache = cachedForecastResult?.assumptions 
          ? { ...cachedForecastResult.assumptions, targetDate: new Date(cachedForecastResult.assumptions.targetDate!).toISOString() }
          : null;

        if (cachedForecastResult && assumptionsInCache && isEqual(assumptionsInState, assumptionsInCache)) {
            newView = 'forecast_result';
        } else {
            newView = 'forecast';
        }
    }
    
    setActiveView(newView);
  }

  // Determine the value for the Tabs component
  const tabValue = activeView === 'forecast_result' ? 'forecast' : activeView;

  return (
    <header className="sticky top-0 z-40 flex items-center justify-between h-16 px-4 md:px-6 bg-background/80 backdrop-blur-sm border-b">
      <div className="flex items-center gap-2">
        <span className="text-lg font-semibold text-primary">V</span>
        <h1 className="text-lg font-semibold text-primary hidden sm:block">车险25保单成本概况</h1>
      </div>
      
      <div className="absolute left-1/2 -translate-x-1/2">
          <Tabs value={tabValue} onValueChange={handleTabChange} className="w-full">
              <TabsList>
                  <TabsTrigger value="kpi" disabled={status !== 'ready'}>KPI看板</TabsTrigger>
                  <TabsTrigger value="thematic" disabled={status !== 'ready'}>专题分析</TabsTrigger>
                  <TabsTrigger value="multi-dimensional" disabled={status !== 'ready'}>多维分析</TabsTrigger>
                  <TabsTrigger value="targets">目标管理</TabsTrigger>
                  <TabsTrigger value="forecast" disabled={status !== 'ready' && activeView !== 'forecast'}>经营预演</TabsTrigger>
              </TabsList>
          </Tabs>
      </div>

      <div className="flex items-center gap-2">
        <AlertDialog>
          <AlertDialogTrigger asChild>
            <Button variant="ghost" size="sm" disabled={status === 'initial'}>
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
        <Button variant="outline" size="sm" onClick={() => setActiveView('upload')}>
            上传新文件
        </Button>
      </div>
    </header>
  );
}
