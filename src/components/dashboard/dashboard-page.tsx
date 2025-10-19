
// src/components/dashboard/dashboard-page.tsx
"use client";

import { useState, useMemo, useEffect, useCallback, type PropsWithChildren } from 'react';
import { useSearchParams, useRouter, usePathname } from 'next/navigation';
import { DashboardContext } from '@/hooks/use-dashboard';
import type { AnalysisMode, DashboardState, RawBusinessData, ActiveView, PremiumTarget } from '@/lib/types';
import { extractFilterOptions, processDashboardData, processTrendData, loadPremiumTargets } from '@/lib/data';
import { useToast } from '@/hooks/use-toast';

const TREND_DATA_WINDOW = 15;

export default function DashboardProvider({ children }: PropsWithChildren) {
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
    activeView: 'kpi',
    premiumTargets: {},
  });

  // Effect to load data from localStorage on initial render
  useEffect(() => {
    // This effect should only run on the client, where localStorage is available.
    // The check `typeof window !== 'undefined'` ensures that.
    if (typeof window === 'undefined') {
      return;
    }
    try {
      const storedDataString = localStorage.getItem('insurDashData');
      const loadedTargets = loadPremiumTargets();

      if (storedDataString) {
        const storedData = JSON.parse(storedDataString);
        const data: RawBusinessData[] = storedData.data;
        
        if (data && Array.isArray(data) && data.length > 0) {
          const { periods, businessTypes } = extractFilterOptions(data);
          if (periods.length === 0) {
            setState(s => ({ ...s, status: 'error', error: 'CSV缺少关键的周期列(period_id, period_label)。' }));
            return;
          }

          const latestPeriod = periods[0].id;
          const previousPeriod = periods[1]?.id || periods[0].id;

          setState(s => ({
            ...s,
            status: 'loading', // Set to loading to trigger the data processing effect
            rawData: data,
            periods,
            businessTypes,
            premiumTargets: loadedTargets,
            currentPeriodId: searchParams.get('p') || latestPeriod,
            comparePeriodId: searchParams.get('cp') || previousPeriod,
            analysisMode: (searchParams.get('m') as AnalysisMode) || 'pop', // Default to pop
            selectedBusinessTypes: searchParams.getAll('bt') || [],
            activeView: (searchParams.get('view') as ActiveView) || 'kpi',
            error: null,
          }));
        } else {
           setState(s => ({ ...s, status: 'error', error: '存储的数据格式无效或为空。' }));
           localStorage.removeItem('insurDashData');
        }
      } else {
        setState(s => ({ ...s, status: 'initial', premiumTargets: loadedTargets }));
      }
    } catch (e) {
      console.error("Failed to load or parse data from localStorage", e);
      setState(s => ({ ...s, status: 'error', error: '无法加载本地数据，数据可能已损坏。' }));
      localStorage.removeItem('insurDashData');
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []); // Run only once on mount


  const reset = useCallback(() => {
    localStorage.removeItem('insurDashData');
    localStorage.removeItem('insurDashPremiumTargets'); // Also clear targets
    
    // Create a fresh initial state
    const initialState: DashboardState = {
      status: 'initial', rawData: null, error: null, periods: [], businessTypes: [],
      currentPeriodId: null, comparePeriodId: null, analysisMode: 'ytd',
      selectedBusinessTypes: [], processedData: null, trendData: null, activeView: 'kpi',
      premiumTargets: {}
    };

    if (pathname === '/') {
        setState(initialState);
    } else {
        // If on another page, still reset state but then redirect
        setState(initialState);
        router.push('/');
    }

    toast({
        title: "数据已清除",
        description: "所有本地存储的仪表盘数据已被移除。",
    });
  }, [pathname, router, toast]);

  const setPeriod = (periodId: string) => setState(s => ({ ...s, status: 'loading', currentPeriodId: periodId }));
  const setComparePeriod = (periodId: string) => setState(s => ({ ...s, status: 'loading', comparePeriodId: periodId }));
  const setAnalysisMode = (mode: AnalysisMode) => setState(s => ({ ...s, status: 'loading', analysisMode: mode }));
  const setSelectedBusinessTypes = (types: string[]) => setState(s => ({ ...s, status: 'loading', selectedBusinessTypes: types }));
  const setActiveView = (view: ActiveView) => setState(s => ({ ...s, activeView: view }));
  const setPremiumTargets = (targets: PremiumTarget) => {
    try {
        localStorage.setItem('insurDashPremiumTargets', JSON.stringify(targets));
        setState(s => ({ ...s, status: 'loading', premiumTargets: targets }));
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
  }

  // Memoize trendData separately because it has fewer dependencies.
  const trendData = useMemo(() => {
    const { rawData, currentPeriodId, selectedBusinessTypes, premiumTargets } = state;
    if (!rawData || !currentPeriodId) return null;
    return processTrendData(rawData, currentPeriodId, selectedBusinessTypes, premiumTargets, TREND_DATA_WINDOW);
  }, [state.rawData, state.currentPeriodId, state.selectedBusinessTypes, state.premiumTargets]);

  useEffect(() => {
    const { rawData, currentPeriodId, analysisMode, selectedBusinessTypes, periods, premiumTargets } = state;
    if (!rawData || !currentPeriodId || !trendData) return;

    // Only process data if status is 'loading' to prevent re-running on every render
    if (state.status !== 'loading') return;

    let compareId = state.comparePeriodId;
    if (analysisMode !== 'comparison') {
        const currentIdx = periods.findIndex(p => p.id === currentPeriodId);
        compareId = periods[currentIdx + 1]?.id || periods[0].id;
    }
    if (!compareId) return;

    try {
      const pData = processDashboardData(rawData, currentPeriodId, compareId, selectedBusinessTypes, analysisMode, premiumTargets, trendData);
      
      // Boundary condition check for PoP mode
      if (analysisMode === 'pop' && !pData.popSummary) {
         toast({
            title: "无法进行当周分析",
            description: "当前周期历史数据不足，已自动切换至“年累计”模式。",
            variant: "default"
         });
         setState(s => ({ ...s, analysisMode: 'ytd' })); // This will trigger a re-run of the effect
         return; // Stop processing this cycle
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
  // This effect depends on the core filter criteria.
  // We add trendData here to ensure processDashboardData runs after trendData is calculated.
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.status, trendData]);


  // Effect to sync state to URL, now in the provider to be truly global.
  useEffect(() => {
    // Only sync URL if we are on the main dashboard page and data is ready.
    if (pathname !== '/' || state.status !== 'ready' || !state.rawData) return;

    const { currentPeriodId, comparePeriodId, analysisMode, selectedBusinessTypes, activeView } = state;
    
    const params = new URLSearchParams(searchParams);
    if (currentPeriodId) params.set('p', currentPeriodId);
    
    if (analysisMode === 'comparison' && comparePeriodId) {
      params.set('cp', comparePeriodId);
    } else {
      params.delete('cp');
    }
    
    if (analysisMode) params.set('m', analysisMode);
    if (activeView) params.set('view', activeView);
    
    params.delete('bt');
    selectedBusinessTypes.forEach(bt => params.append('bt', bt));
    
    const currentSearch = searchParams.toString();
    const newSearch = params.toString();

    if (newSearch !== currentSearch) {
        router.replace(`${pathname}?${newSearch}`, { scroll: false });
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.status, state.rawData, state.currentPeriodId, state.comparePeriodId, state.analysisMode, state.selectedBusinessTypes, state.activeView, pathname]);

  const contextValue = useMemo(() => ({
    ...state,
    trendData, // Ensure the memoized trendData is in the context
    setPeriod,
    setComparePeriod,
    setAnalysisMode,
    setSelectedBusinessTypes,
    setActiveView,
    setPremiumTargets,
    reset,
  }), [state, trendData, reset]);

  return (
    <DashboardContext.Provider value={contextValue}>
      {children}
    </DashboardContext.Provider>
  );
}
