// src/components/dashboard/dashboard-page.tsx
"use client";

import { useState, useMemo, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { DashboardContext } from '@/hooks/use-dashboard';
import type { AnalysisMode, DashboardState, RawBusinessData } from '@/lib/types';
import { extractFilterOptions, processDashboardData, processTrendData } from '@/lib/data';
import DashboardClient from './dashboard-client';
import { useToast } from '@/hooks/use-toast';

const TREND_DATA_WINDOW = 15;

export default function DashboardPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [state, setState] = useState<DashboardState>({
    status: 'initial', // Start with 'initial' to show welcome screen if no data
    rawData: null,
    error: null,
    periods: [],
    businessTypes: [],
    currentPeriodId: null,
    comparePeriodId: null,
    analysisMode: 'ytd',
    selectedBusinessTypes: [],
    processedData: null,
    trendData: null,
  });

  // Effect to load data from localStorage on initial render
  useEffect(() => {
    try {
      const storedDataString = localStorage.getItem('insurDashData');
      if (storedDataString) {
        const storedData = JSON.parse(storedDataString);
        const data: RawBusinessData[] = storedData.data;
        const fileName: string = storedData.fileName;

        if (data && data.length > 0) {
          if (data.length === 0) {
            setState(s => ({ ...s, status: 'error', error: '无效的文件数据' }));
            return;
          }
          const { periods, businessTypes } = extractFilterOptions(data);
          if (periods.length === 0) {
            setState(s => ({ ...s, status: 'error', error: 'CSV缺少关键列' }));
            return;
          }

          const latestPeriod = periods[0].id;
          const previousPeriod = periods[1]?.id || periods[0].id;

          setState(s => ({
            ...s,
            status: 'loading',
            rawData: data,
            periods,
            businessTypes,
            currentPeriodId: searchParams.get('p') || latestPeriod,
            comparePeriodId: searchParams.get('cp') || previousPeriod,
            analysisMode: (searchParams.get('m') as AnalysisMode) || 'ytd',
            selectedBusinessTypes: searchParams.getAll('bt') || [],
            error: null,
          }));
        }
      } else {
        setState(s => ({ ...s, status: 'initial' }));
      }
    } catch (e) {
      console.error("Failed to load or parse data from localStorage", e);
      setState(s => ({ ...s, status: 'error', error: '无法加载本地数据' }));
      localStorage.removeItem('insurDashData');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run only once on mount


  const reset = useCallback(() => {
    localStorage.removeItem('insurDashData');
    setState({
      status: 'initial', rawData: null, error: null, periods: [], businessTypes: [],
      currentPeriodId: null, comparePeriodId: null, analysisMode: 'ytd',
      selectedBusinessTypes: [], processedData: null, trendData: null,
    });
    router.push(pathname);
    toast({
        title: "数据已清除",
        description: "所有本地存储的仪表盘数据已被移除。",
    });
  }, [pathname, router, toast]);

  const setPeriod = (periodId: string) => setState(s => ({ ...s, status: 'loading', currentPeriodId: periodId }));
  const setComparePeriod = (periodId: string) => setState(s => ({ ...s, status: 'loading', comparePeriodId: periodId }));
  const setAnalysisMode = (mode: AnalysisMode) => setState(s => ({ ...s, status: 'loading', analysisMode: mode }));
  const setSelectedBusinessTypes = (types: string[]) => setState(s => ({ ...s, status: 'loading', selectedBusinessTypes: types }));

  useEffect(() => {
    const { rawData, currentPeriodId, analysisMode, selectedBusinessTypes, periods, status } = state;
    if (status !== 'loading' || !rawData || !currentPeriodId) return;

    let compareId = state.comparePeriodId;
    if (analysisMode !== 'comparison') {
        const currentIdx = periods.findIndex(p => p.id === currentPeriodId);
        compareId = periods[currentIdx + 1]?.id || periods[0].id;
    }
    if (!compareId) return;

    try {
      const pData = processDashboardData(rawData, currentPeriodId, compareId, selectedBusinessTypes, analysisMode);
      const tData = processTrendData(rawData, currentPeriodId, selectedBusinessTypes, TREND_DATA_WINDOW);
      
      setState(s => ({ ...s, processedData: pData, trendData: tData, status: 'ready' }));
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : "未知的处理错误";
      toast({
        variant: "destructive",
        title: "数据处理异常",
        description: `计算指标时发生错误: ${errorMessage}`,
      });
      setState(s => ({ ...s, error: '数据处理失败', status: 'error' }));
    }

  }, [state.rawData, state.currentPeriodId, state.comparePeriodId, state.analysisMode, state.selectedBusinessTypes, state.periods, state.status, toast]);


  useEffect(() => {
    const { status, currentPeriodId, comparePeriodId, analysisMode, selectedBusinessTypes } = state;
    if (status !== 'ready' || state.rawData === null) return;

    const params = new URLSearchParams();
    if (currentPeriodId) params.set('p', currentPeriodId);
    if (analysisMode === 'comparison' && comparePeriodId) params.set('cp', comparePeriodId);
    if (analysisMode) params.set('m', analysisMode);
    selectedBusinessTypes.forEach(bt => params.append('bt', bt));
    
    // prevent infinite loop by comparing strings
    if (params.toString() !== searchParams.toString()) {
        router.push(`${pathname}?${params.toString()}`, { scroll: false });
    }
  }, [state.status, state.rawData, state.currentPeriodId, state.comparePeriodId, state.analysisMode, state.selectedBusinessTypes, pathname, router, searchParams]);

  const contextValue = useMemo(() => ({
    ...state,
    setPeriod,
    setComparePeriod,
    setAnalysisMode,
    setSelectedBusinessTypes,
    reset,
  }), [state, reset]);

  return (
    <DashboardContext.Provider value={contextValue}>
      <DashboardClient />
    </DashboardContext.Provider>
  );
}
