// src/components/dashboard/dashboard-page.tsx
"use client";

import { useState, useMemo, useEffect, useCallback } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { DashboardContext } from '@/hooks/use-dashboard';
import type { AnalysisMode, DashboardState, RawBusinessData } from '@/lib/types';
import { extractFilterOptions, processDashboardData, processTrendData } from '@/lib/data';
import DataUpload from './data-upload';
import DashboardClient from './dashboard-client';
import { useToast } from '@/hooks/use-toast';

const TREND_DATA_WINDOW = 15;

export default function DashboardPage() {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const { toast } = useToast();

  const [state, setState] = useState<DashboardState>({
    status: 'initial',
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

  const setRawData = useCallback((data: RawBusinessData[], fileName: string) => {
    if (data.length === 0) {
      toast({
        variant: "destructive",
        title: "文件解析失败",
        description: "无法从此文件解析出有效数据，请检查文件格式是否符合要求。",
      });
      setState(s => ({ ...s, status: 'error', error: '无效的CSV文件' }));
      return;
    }
    
    const { periods, businessTypes } = extractFilterOptions(data);
    
    if (periods.length === 0) {
        toast({
            variant: "destructive",
            title: "数据格式错误",
            description: "未在文件中找到 period_id 或 period_label 列，无法进行时序分析。",
        });
        setState(s => ({ ...s, status: 'error', error: 'CSV缺少关键列' }));
        return;
    }
    
    toast({
        title: "文件上传成功",
        description: `已成功加载 ${fileName}，包含 ${periods.length} 个周期和 ${businessTypes.length} 个业务类型。`,
    });

    const latestPeriod = periods[0].id;
    const previousPeriod = periods[1]?.id || periods[0].id;

    setState({
      ...state,
      status: 'loading',
      rawData: data,
      periods,
      businessTypes,
      currentPeriodId: searchParams.get('p') || latestPeriod,
      comparePeriodId: searchParams.get('cp') || previousPeriod,
      analysisMode: (searchParams.get('m') as AnalysisMode) || 'ytd',
      selectedBusinessTypes: searchParams.getAll('bt') || [],
      error: null,
    });
  }, [searchParams, toast]);

  const reset = useCallback(() => {
    setState({
      status: 'initial', rawData: null, error: null, periods: [], businessTypes: [],
      currentPeriodId: null, comparePeriodId: null, analysisMode: 'ytd',
      selectedBusinessTypes: [], processedData: null, trendData: null,
    });
    router.push(pathname);
  }, [pathname, router]);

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
    if (status !== 'ready') return;

    const params = new URLSearchParams();
    if (currentPeriodId) params.set('p', currentPeriodId);
    if (analysisMode === 'comparison' && comparePeriodId) params.set('cp', comparePeriodId);
    if (analysisMode) params.set('m', analysisMode);
    selectedBusinessTypes.forEach(bt => params.append('bt', bt));
    
    // prevent infinite loop by comparing strings
    if (params.toString() !== searchParams.toString()) {
        router.push(`${pathname}?${params.toString()}`, { scroll: false });
    }
  }, [state.status, state.currentPeriodId, state.comparePeriodId, state.analysisMode, state.selectedBusinessTypes, pathname, router, searchParams]);

  const contextValue = useMemo(() => ({
    ...state,
    setRawData,
    setPeriod,
    setComparePeriod,
    setAnalysisMode,
    setSelectedBusinessTypes,
    reset,
  }), [state, setRawData, reset]);

  return (
    <DashboardContext.Provider value={contextValue}>
      {state.status === 'initial' || state.status === 'error' ? <DataUpload onUpload={setRawData} /> : <DashboardClient />}
    </DashboardContext.Provider>
  );
}
