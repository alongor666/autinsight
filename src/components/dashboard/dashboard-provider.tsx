// src/components/dashboard/dashboard-provider.tsx
"use client";

import { useState, useMemo, useEffect, useCallback, type PropsWithChildren } from 'react';
import { useRouter, usePathname, useSearchParams } from 'next/navigation';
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
    premiumTargets: {},
  });

  // Effect to load data from localStorage and initialize filters from URL
  useEffect(() => {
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

          // Initialize filters from URL or use defaults
          const latestPeriod = periods[0]?.id;
          const previousPeriod = periods[1]?.id || latestPeriod;
          
          const params = {
            p: searchParams.get('p') || latestPeriod,
            cp: searchParams.get('cp') || previousPeriod,
            m: (searchParams.get('m') as AnalysisMode) || 'pop',
            bt: searchParams.getAll('bt') || [],
            view: (searchParams.get('view') as ActiveView) || 'kpi',
          };
          
          setState(s => ({
            ...s,
            status: 'loading',
            rawData: data,
            periods,
            businessTypes,
            premiumTargets: loadedTargets,
            currentPeriodId: params.p,
            comparePeriodId: params.cp,
            analysisMode: params.m,
            selectedBusinessTypes: params.bt,
            activeView: params.view,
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
  }, [searchParams]); 


  const reset = useCallback(() => {
    localStorage.removeItem('insurDashData');
    localStorage.removeItem('insurDashPremiumTargets');
    window.location.href = '/';
    toast({
        title: "数据已清除",
        description: "所有本地存储的仪表盘数据已被移除。",
    });
  }, [toast]);

  const setPeriod = useCallback((periodId: string) => setState(s => ({ ...s, status: 'loading', currentPeriodId: periodId })), []);
  const setComparePeriod = useCallback((periodId: string) => setState(s => ({ ...s, status: 'loading', comparePeriodId: periodId })), []);
  const setAnalysisMode = useCallback((mode: AnalysisMode) => setState(s => ({ ...s, status: 'loading', analysisMode: mode })), []);
  const setSelectedBusinessTypes = useCallback((types: string[]) => setState(s => ({ ...s, status: 'loading', selectedBusinessTypes: types })), []);
  const setActiveView = useCallback((view: ActiveView) => setState(s => ({ ...s, activeView: view })), []);
  
  const setPremiumTargets = useCallback((targets: PremiumTarget) => {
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
  }, [toast]);

  // This is now an empty function as initialization is handled in the main useEffect.
  const initializeFromUrl = useCallback(() => {}, []);


  // Effect to process data when filters change
  useEffect(() => {
    if (state.status !== 'loading' || !state.rawData || !state.currentPeriodId) {
        return;
    }

    const { rawData, currentPeriodId, analysisMode, selectedBusinessTypes, periods, premiumTargets } = state;
    
    const trendData = processTrendData(rawData, currentPeriodId, selectedBusinessTypes, premiumTargets, TREND_DATA_WINDOW);

    let compareId = state.comparePeriodId;
    if (analysisMode !== 'comparison') {
        const currentIdx = periods.findIndex(p => p.id === currentPeriodId);
        compareId = periods[currentIdx + 1]?.id || periods[0].id;
    }
    if (!compareId) {
      compareId = currentPeriodId;
    }

    try {
      const pData = processDashboardData(rawData, currentPeriodId, compareId, selectedBusinessTypes, analysisMode, premiumTargets, trendData);
      
      if (analysisMode === 'pop' && !pData.popSummary) {
         toast({
            title: "无法进行当周分析",
            description: "当前周期历史数据不足，已自动切换至“年累计”模式。",
            variant: "default"
         });
         setState(s => ({ ...s, analysisMode: 'ytd' }));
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
  }, [state.status, state.rawData, state.currentPeriodId, state.comparePeriodId, state.analysisMode, state.selectedBusinessTypes, state.periods, state.premiumTargets, toast]);


  // Effect to sync state to URL
  useEffect(() => {
    if (state.status !== 'ready' || !state.currentPeriodId || !state.processedData) return;
    
    const currentPath = pathname;
    // Only update URL for the main dashboard page
    if (currentPath !== '/') return;

    const params = new URLSearchParams();
    const { currentPeriodId, comparePeriodId, analysisMode, selectedBusinessTypes, activeView } = state;
    
    if (currentPeriodId) params.set('p', currentPeriodId);
    
    if (analysisMode === 'comparison' && comparePeriodId) {
      params.set('cp', comparePeriodId);
    }
    
    if (analysisMode) params.set('m', analysisMode);
    if (activeView) params.set('view', activeView);
    
    selectedBusinessTypes.forEach(bt => params.append('bt', bt));
    
    const newSearch = params.toString();
    const newUrl = `${currentPath}?${newSearch}`;

    // Only push state if the URL has actually changed.
    if (window.location.search !== `?${newSearch}`) {
      router.push(newUrl, { scroll: false });
    }
  }, [state.status, state.currentPeriodId, state.comparePeriodId, state.analysisMode, state.selectedBusinessTypes, state.activeView, state.processedData, pathname, router]);

  const contextValue = useMemo(() => ({
    ...state,
    setPeriod,
    setComparePeriod,
    setAnalysisMode,
    setSelectedBusinessTypes,
    setActiveView,
    setPremiumTargets,
    reset,
    initializeFromUrl, // Keep this for API consistency, though it does nothing now.
  }), [state, reset, setPeriod, setComparePeriod, setAnalysisMode, setSelectedBusinessTypes, setActiveView, setPremiumTargets, initializeFromUrl]);

  return (
    <DashboardContext.Provider value={contextValue}>
      {children}
    </DashboardContext.Provider>
  );
}
