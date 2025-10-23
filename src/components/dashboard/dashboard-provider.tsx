// src/components/dashboard/dashboard-provider.tsx
"use client";

import { useState, useMemo, useEffect, useCallback, type PropsWithChildren } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { DashboardContext } from '@/hooks/use-dashboard';
import type { AnalysisMode, DashboardState, RawBusinessData, ActiveView, PremiumTargetState, DashboardActions, ForecastAssumptions, ActiveSubView } from '@/lib/types';
import { extractFilterOptions, processDashboardData, processTrendData, loadPremiumTargets } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';

const TREND_DATA_WINDOW = 15;

export default function DashboardProvider({ children }: PropsWithChildren) {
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
    analysisMode: 'pop',
    selectedBusinessTypes: [],
    processedData: null,
    trendData: null,
    activeView: 'kpi',
    activeSubView: 'settings',
    premiumTargetState: { versions: [], activeVersionId: null, initialVersionId: null },
    forecastAssumptions: undefined,
  });

  const initialize = useCallback((
    rawData: RawBusinessData[] | null,
    targetState: PremiumTargetState,
    params: { p?: string, cp?: string, m?: AnalysisMode, bt?: string[], view?: ActiveView, subView?: ActiveSubView }
  ) => {
    if (!rawData || rawData.length === 0) {
        setState(s => ({ ...s, status: 'initial', premiumTargetState: targetState, activeView: params.view || 'upload' }));
        return;
    }

    const { periods, businessTypes } = extractFilterOptions(rawData);
    const latestPeriod = periods[0]?.id;
    const previousPeriod = periods[1]?.id || latestPeriod;

    setState({
        ...state,
        status: 'loading',
        rawData: rawData,
        periods,
        businessTypes,
        premiumTargetState: targetState,
        currentPeriodId: params.p || latestPeriod,
        comparePeriodId: params.cp || previousPeriod,
        analysisMode: params.m || 'pop',
        selectedBusinessTypes: params.bt || [],
        activeView: params.view || 'kpi',
        activeSubView: params.subView || 'settings',
        error: null,
    });
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const setRawData = useCallback((data: RawBusinessData[], fileName: string) => {
    try {
        const dataToStore = { data, fileName, uploadedAt: new Date().toISOString() };
        localStorage.setItem('insurDashData', JSON.stringify(dataToStore));
        toast({
            title: "数据已保存",
            description: `${fileName} 已成功保存到浏览器中。`,
        });
        const targetState = loadPremiumTargets();
        initialize(data, targetState, { view: 'kpi' });
    } catch (error) {
        console.error("Failed to save to localStorage", error);
        let description = '无法将数据保存到浏览器。';
        if (error instanceof DOMException && error.name === 'QuotaExceededError') {
            description = '存储空间已满。您的CSV文件可能太大了。';
        }
        toast({
            variant: "destructive",
            title: "保存失败",
            description,
        });
    }
  }, [toast, initialize]);


  const reset = useCallback(() => {
    localStorage.removeItem('insurDashData');
    localStorage.removeItem('insurDashPremiumTargets');
    localStorage.removeItem('forecastAssumptions');
    // Reset to a clean initial state, ready for re-initialization
    setState({
        status: 'initial',
        rawData: null,
        error: null,
        periods: [],
        businessTypes: [],
        currentPeriodId: null,
        comparePeriodId: null,
        analysisMode: 'pop',
        selectedBusinessTypes: [],
        processedData: null,
        trendData: null,
        activeView: 'upload',
        activeSubView: 'settings',
        premiumTargetState: { versions: [], activeVersionId: null, initialVersionId: null },
        forecastAssumptions: undefined
    });
    toast({
        title: "数据已清除",
        description: "所有本地存储的仪表盘数据已被移除。",
    });
     router.push('/?view=upload');
  }, [toast, router]);

  const setPeriod = useCallback((periodId: string) => {
    setState(s => ({ ...s, status: 'loading', currentPeriodId: periodId }));
  }, []);

  const setComparePeriod = useCallback((periodId: string) => {
    setState(s => ({ ...s, status: 'loading', comparePeriodId: periodId }));
  }, []);

  const setAnalysisMode = useCallback((mode: AnalysisMode) => {
    setState(s => ({ ...s, status: 'loading', analysisMode: mode }));
  }, []);

  const setSelectedBusinessTypes = useCallback((types: string[]) => {
    setState(s => ({ ...s, status: 'loading', selectedBusinessTypes: types }));
  }, []);

  const setActiveView = useCallback((view: ActiveView, options?: { subView?: ActiveSubView }) => {
      if (view === state.activeView && options?.subView === state.activeSubView) return;
      setState(s => ({ ...s, activeView: view, activeSubView: options?.subView || s.activeSubView }));
  }, [state.activeView, state.activeSubView]);

  const setActiveSubView = useCallback((subView: ActiveSubView) => {
    if (subView === state.activeSubView) return;
    setState(s => ({...s, activeSubView: subView}));
  }, [state.activeSubView]);

  const setForecastAssumptions = useCallback((assumptions: ForecastAssumptions) => {
    try {
        localStorage.setItem('forecastAssumptions', JSON.stringify({
            ...assumptions,
            targetDate: assumptions.targetDate?.toISOString(),
        }));
        setState(s => ({ ...s, forecastAssumptions: assumptions, activeView: 'forecast' }));
    } catch(e) {
        toast({
            variant: "destructive",
            title: "保存预演假设失败",
            description: "无法将预演假设保存到浏览器存储。",
        });
    }
  }, [toast]);
  
  const setPremiumTargetState = useCallback((targetState: PremiumTargetState) => {
    try {
        localStorage.setItem('insurDashPremiumTargets', JSON.stringify(targetState));
        setState(s => ({ ...s, status: 'loading', premiumTargetState: targetState }));
        toast({
            title: "保费目标已更新",
            description: "新的年度保费目标已保存并应用。",
        });
    } catch (e) {
         toast({
            variant: "destructive",
            title: "保存失败",
            description: "无法将保费目标保存到浏览器存储。",
        });
    }
  }, [toast]);


  // Effect to process data when filters change
  useEffect(() => {
    if (state.status !== 'loading' || !state.rawData || !state.currentPeriodId) {
      return;
    }
    
    // Do not process data for these views as they don't depend on period data
    if (['targets', 'forecast', 'upload'].includes(state.activeView)) {
        setState(s => ({ ...s, status: 'ready' }));
        return;
    }

    const { rawData, currentPeriodId, analysisMode, selectedBusinessTypes, periods, premiumTargetState } = state;
    
    let compareId = state.comparePeriodId;
    if (analysisMode !== 'comparison' || !compareId) {
        const currentIdx = periods.findIndex(p => p.id === currentPeriodId);
        compareId = periods[currentIdx + 1]?.id || periods[0].id;
    }
    
    if (!compareId) compareId = currentPeriodId;

    try {
      const trendData = processTrendData(rawData, currentPeriodId, selectedBusinessTypes, premiumTargetState, TREND_DATA_WINDOW);
      const pData = processDashboardData(rawData, currentPeriodId, compareId, selectedBusinessTypes, analysisMode, premiumTargetState, trendData);
      
      if (analysisMode === 'pop' && !pData.popSummary) {
         toast({
            title: "无法进行当周分析",
            description: "当前周期历史数据不足，已自动切换至“年累计”模式。",
            variant: "default"
         });
         const ytdData = processDashboardData(rawData, currentPeriodId, compareId, selectedBusinessTypes, 'ytd', premiumTargetState, trendData);
         setState(s => ({ ...s, analysisMode: 'ytd', processedData: ytdData, trendData: trendData, status: 'ready'}));
         return;
      }
      
      setState(s => ({ ...s, processedData: pData, trendData: trendData, status: 'ready' }));
    } catch (e) {
      const errorMessage = e instanceof Error ? e.message : "未知的处理错误";
      console.error("Error during data processing:", e);
      toast({
        variant: "destructive",
        title: "数据处理异常",
        description: `计算指标时发生错误: ${errorMessage}`,
      });
      setState(s => ({ ...s, error: `数据处理失败: ${errorMessage}`, status: 'error' }));
    }
  }, [state.status, state.rawData, state.currentPeriodId, state.comparePeriodId, state.analysisMode, state.selectedBusinessTypes, state.activeView, state.periods, state.premiumTargetState, toast]);


  // Effect to sync state to URL
  useEffect(() => {
    // Only sync URL if we are not in an error state
    if (state.status === 'error') return;
    
    const newParams = new URLSearchParams();
    const { currentPeriodId, comparePeriodId, analysisMode, selectedBusinessTypes, activeView, activeSubView } = state;
    
    // Only add data params if data is actually loaded and view is data-dependent
    if (state.rawData && currentPeriodId && !['targets', 'forecast', 'upload'].includes(activeView)) {
        newParams.set('p', currentPeriodId);
        newParams.set('m', analysisMode);
        if (analysisMode === 'comparison' && comparePeriodId) {
          newParams.set('cp', comparePeriodId);
        }
        selectedBusinessTypes.forEach(bt => newParams.append('bt', bt));
    }
    
    if(activeView !== 'kpi') {
      newParams.set('view', activeView);
    } else {
      newParams.delete('view');
    }

    if(activeView === 'targets' && activeSubView !== 'settings') {
        newParams.set('subView', activeSubView);
    } else {
        newParams.delete('subView');
    }
    
    const newSearch = newParams.toString();
    const currentSearch = searchParams.toString();
    
    if (newSearch !== currentSearch) {
      router.push(`${pathname}?${newSearch}`, { scroll: false });
    }
  }, [state.status, state.rawData, state.currentPeriodId, state.comparePeriodId, state.analysisMode, state.selectedBusinessTypes, state.activeView, state.activeSubView, pathname, router, searchParams]);

  const contextValue = useMemo(() => {
    const actions: DashboardActions = {
        setPeriod,
        setComparePeriod,
        setAnalysisMode,
        setSelectedBusinessTypes,
        setActiveView,
        setActiveSubView,
        setForecastAssumptions,
        setPremiumTargetState,
        setRawData,
        reset,
        initialize,
    };
    return { ...state, ...actions };
  }, [state, reset, setRawData, setPeriod, setComparePeriod, setAnalysisMode, setSelectedBusinessTypes, setActiveView, setActiveSubView, setForecastAssumptions, setPremiumTargetState, initialize]);

  return (
    <DashboardContext.Provider value={contextValue}>
      {children}
    </DashboardContext.Provider>
  );
}
