// src/components/dashboard/dashboard-provider.tsx
"use client";

import { useState, useMemo, useEffect, useCallback, type PropsWithChildren } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
import { DashboardContext } from '@/hooks/use-dashboard';
import type { AnalysisMode, DashboardState, RawBusinessData, ActiveView, PremiumTargetState } from '@/lib/types';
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
    analysisMode: 'ytd',
    selectedBusinessTypes: [],
    processedData: null,
    trendData: null,
    activeView: 'kpi',
    premiumTargetState: { versions: [], activeVersionId: null },
  });
  
  // Effect to load data from localStorage
  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }
    try {
      const storedDataString = localStorage.getItem('insurDashData');
      const loadedTargetState = loadPremiumTargets();
      
      if (storedDataString) {
        const storedData = JSON.parse(storedDataString);
        const data: RawBusinessData[] = storedData.data;
        
        if (data && Array.isArray(data) && data.length > 0) {
          const { periods, businessTypes } = extractFilterOptions(data);
          setState(s => ({
            ...s,
            status: 'loading',
            rawData: data,
            periods,
            businessTypes,
            premiumTargetState: loadedTargetState,
          }));
        } else {
           setState(s => ({ ...s, status: 'error', error: '存储的数据格式无效或为空。' }));
           localStorage.removeItem('insurDashData');
        }
      } else {
        setState(s => ({ ...s, status: 'initial', premiumTargetState: loadedTargetState }));
      }
    } catch (e) {
      console.error("Failed to load or parse data from localStorage", e);
      setState(s => ({ ...s, status: 'error', error: '无法加载本地数据，数据可能已损坏。' }));
      localStorage.removeItem('insurDashData');
    }
  }, []); 

  const initializeFromUrl = useCallback((params: { p?: string, cp?: string, m?: AnalysisMode, bt?: string[], view?: ActiveView }) => {
    setState(s => {
      if (s.status !== 'loading' || s.periods.length === 0) return s;

      const latestPeriod = s.periods[0]?.id;
      const previousPeriod = s.periods[1]?.id || latestPeriod;

      return {
        ...s,
        currentPeriodId: params.p || latestPeriod,
        comparePeriodId: params.cp || previousPeriod,
        analysisMode: params.m || 'pop',
        selectedBusinessTypes: params.bt || [],
        activeView: params.view || 'kpi',
        error: null,
      };
    });
  }, []);


  const reset = useCallback(() => {
    localStorage.removeItem('insurDashData');
    localStorage.removeItem('insurDashPremiumTargets');
    // We can't use router.push here as it might not trigger a full reload
    // in the way that's needed to clear all state. A full page navigation is safer.
    window.location.href = '/';
    toast({
        title: "数据已清除",
        description: "所有本地存储的仪表盘数据已被移除。",
    });
  }, [toast]);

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

  const setActiveView = useCallback((view: ActiveView) => {
    setState(s => ({ ...s, activeView: view }));
  }, []);
  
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

    const { rawData, currentPeriodId, analysisMode, selectedBusinessTypes, periods, premiumTargetState } = state;
    
    // The state update from initializeFromUrl might not be reflected immediately,
    // so we need to ensure we have a valid compareId for processing.
    let compareId = state.comparePeriodId;
    if (analysisMode !== 'comparison' || !compareId) {
        const currentIdx = periods.findIndex(p => p.id === currentPeriodId);
        compareId = periods[currentIdx + 1]?.id || periods[0].id;
    }
    
    if (!compareId) {
      compareId = currentPeriodId;
    }

    const activeVersion = premiumTargetState.versions.find(v => v.id === premiumTargetState.activeVersionId);
    const premiumTargets = activeVersion ? activeVersion.targets : {};


    try {
      const trendData = processTrendData(rawData, currentPeriodId, selectedBusinessTypes, premiumTargets, TREND_DATA_WINDOW);
      const pData = processDashboardData(rawData, currentPeriodId, compareId, selectedBusinessTypes, analysisMode, premiumTargets, trendData);
      
      if (analysisMode === 'pop' && !pData.popSummary) {
         toast({
            title: "无法进行当周分析",
            description: "当前周期历史数据不足，已自动切换至“年累计”模式。",
            variant: "default"
         });
         const ytdData = processDashboardData(rawData, currentPeriodId, compareId, selectedBusinessTypes, 'ytd', premiumTargets, trendData);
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
  }, [state.status, state.rawData, state.currentPeriodId, state.comparePeriodId, state.analysisMode, state.selectedBusinessTypes, state.periods, state.premiumTargetState, toast]);


  // Effect to sync state to URL
  useEffect(() => {
    if (state.status !== 'ready' || !state.currentPeriodId || !state.processedData || (pathname !== '/' && pathname !== '/targets')) return;
    
    const newParams = new URLSearchParams();
    const { currentPeriodId, comparePeriodId, analysisMode, selectedBusinessTypes, activeView } = state;
    
    newParams.set('p', currentPeriodId);
    newParams.set('m', analysisMode);
    newParams.set('view', activeView);
    
    if (analysisMode === 'comparison' && comparePeriodId) {
      newParams.set('cp', comparePeriodId);
    }
    
    selectedBusinessTypes.forEach(bt => newParams.append('bt', bt));

    const newSearch = newParams.toString();
    const currentSearch = searchParams.toString();

    // Only push state if the URL has actually changed.
    if (newSearch !== currentSearch) {
      router.push(`${pathname}?${newSearch}`, { scroll: false });
    }
  }, [state.status, state.currentPeriodId, state.comparePeriodId, state.analysisMode, state.selectedBusinessTypes, state.activeView, state.processedData, pathname, router, searchParams]);

  const contextValue = useMemo(() => ({
    ...state,
    setPeriod,
    setComparePeriod,
    setAnalysisMode,
    setSelectedBusinessTypes,
    setActiveView,
    setPremiumTargetState,
    reset,
    initializeFromUrl,
  }), [state, reset, setPeriod, setComparePeriod, setAnalysisMode, setSelectedBusinessTypes, setActiveView, setPremiumTargetState, initializeFromUrl]);

  return (
    <DashboardContext.Provider value={contextValue}>
      {children}
    </DashboardContext.Provider>
  );
}
